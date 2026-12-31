import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import test from 'node:test'
import {
  handleEvent,
  handleWebhook,
  parseGithubUsername,
  readPurchase,
  verifyStripeSignature,
} from '../fulfillment/lib/fulfill.js'

const SECRET = 'whsec_test_only_not_a_real_secret'
const now = Math.floor(Date.now() / 1000)

function sign(body, secret = SECRET, timestamp = now) {
  const hex = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')
  return `t=${timestamp},v1=${hex}`
}

function session(overrides = {}) {
  return {
    id: 'cs_test_1',
    object: 'checkout.session',
    mode: 'payment',
    payment_status: 'paid',
    metadata: { tessera_plan: 'lifetime', tessera_price: 'price_1' },
    customer_details: { email: 'buyer@example.com' },
    custom_fields: [{ key: 'github', type: 'text', text: { value: 'octocat' } }],
    ...overrides,
  }
}

let eventCounter = 0
function event(type, object) {
  eventCounter += 1
  return { id: `evt_test_${eventCounter}`, type, data: { object } }
}

function collect() {
  const lines = []
  const log = (line) => lines.push(line)
  return { lines, log }
}

const dryConfig = { webhookSecret: SECRET, repo: 'acme/tessera-ui-pro', dryRun: true }

test('signature: accepts a valid header and rejects tampering, wrong secret and old timestamps', () => {
  const body = JSON.stringify({ id: 'evt_1' })
  assert.equal(verifyStripeSignature(body, sign(body), SECRET), true)
  assert.equal(verifyStripeSignature(`${body} `, sign(body), SECRET), false)
  assert.equal(verifyStripeSignature(body, sign(body, 'whsec_other'), SECRET), false)
  assert.equal(verifyStripeSignature(body, sign(body, SECRET, now - 600), SECRET), false)
  assert.equal(verifyStripeSignature(body, '', SECRET), false)
  assert.equal(verifyStripeSignature(body, 't=abc,v1=zz', SECRET), false)
  // Stripe sends several v1 values while a secret is being rolled.
  const rolled = `${sign(body, 'whsec_old')},v1=${sign(body).split('v1=')[1]}`
  assert.equal(verifyStripeSignature(body, rolled, SECRET), true)
  assert.throws(() => verifyStripeSignature(body, sign(body), undefined))
})

test('username: cleans common inputs and rejects bad ones', () => {
  assert.equal(parseGithubUsername('octocat'), 'octocat')
  assert.equal(parseGithubUsername('  @Octo-Cat '), 'Octo-Cat')
  assert.equal(parseGithubUsername('https://github.com/octocat/'), 'octocat')
  assert.equal(parseGithubUsername('github.com/octocat'), 'octocat')
  for (const bad of [
    '',
    '   ',
    null,
    undefined,
    '-octo',
    'octo-',
    'oc--to',
    'octo cat',
    'a'.repeat(40),
    'me@x.com',
  ]) {
    assert.equal(parseGithubUsername(bad), null, `should reject ${JSON.stringify(bad)}`)
  }
})

test('readPurchase: reads plan, username and paid state', () => {
  assert.deepEqual(readPurchase(session()), {
    sessionId: 'cs_test_1',
    email: 'buyer@example.com',
    rawUsername: 'octocat',
    username: 'octocat',
    plan: 'lifetime',
    paid: true,
    isTessera: true,
  })
  const yearly = readPurchase(session({ mode: 'subscription', metadata: {} }))
  assert.equal(yearly.plan, 'yearly')
  assert.equal(readPurchase(session({ payment_status: 'unpaid' })).paid, false)
  assert.equal(readPurchase(session({ custom_fields: [], metadata: {} })).isTessera, false)
})

test('checkout completed: dry run logs the invite, and a repeat event is skipped', async () => {
  const { lines, log } = collect()
  const completed = event('checkout.session.completed', session())
  assert.deepEqual(await handleEvent(completed, dryConfig, log), { status: 200, body: 'granted' })
  assert.match(lines.join('\n'), /\[dry-run\] would invite octocat to acme\/tessera-ui-pro/)
  assert.deepEqual(await handleEvent(completed, dryConfig, log), { status: 200, body: 'duplicate' })
})

test('checkout completed: invalid username and unpaid sessions do not grant', async () => {
  const { lines, log } = collect()
  const bad = session({ custom_fields: [{ key: 'github', text: { value: 'not a name!' } }] })
  const result = await handleEvent(event('checkout.session.completed', bad), dryConfig, log)
  assert.deepEqual(result, { status: 200, body: 'invalid username' })
  assert.match(lines.join('\n'), /NEEDS MANUAL FIX/)
  const unpaid = await handleEvent(
    event('checkout.session.completed', session({ payment_status: 'unpaid' })),
    dryConfig,
    log,
  )
  assert.equal(unpaid.body, 'waiting for payment')
  const other = await handleEvent(
    event('checkout.session.completed', session({ custom_fields: [], metadata: {} })),
    dryConfig,
    log,
  )
  assert.equal(other.body, 'not a Tessera purchase')
})

test('live mode calls GitHub with read access (fetch is stubbed, nothing leaves the machine)', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method ?? 'GET', body: options.body })
    if (String(url).includes('api.stripe.com')) {
      return Response.json({ data: [session()] })
    }
    if (String(url).endsWith('/invitations?per_page=100')) {
      return Response.json([{ id: 7, invitee: { login: 'OctoCat' } }])
    }
    if (options.method === 'PUT') {
      return Response.json({ id: 1 }, { status: 201 })
    }
    return new Response(null, { status: 204 })
  })
  const config = { ...dryConfig, dryRun: false, githubToken: 'ghp_fake', stripeKey: 'sk_test_fake' }
  const { log } = collect()

  await handleEvent(event('checkout.session.completed', session()), config, log)
  assert.deepEqual(calls[0], {
    url: 'https://api.github.com/repos/acme/tessera-ui-pro/collaborators/octocat',
    method: 'PUT',
    body: JSON.stringify({ permission: 'pull' }),
  })

  calls.length = 0
  const refund = event('charge.refunded', { id: 'ch_1', refunded: true, payment_intent: 'pi_1' })
  assert.deepEqual(await handleEvent(refund, config, log), { status: 200, body: 'revoked' })
  assert.match(calls[0].url, /checkout\/sessions\?limit=1&payment_intent=pi_1$/)
  assert.deepEqual(
    calls
      .slice(1)
      .map((call) => `${call.method} ${call.url.replace('https://api.github.com', '')}`),
    [
      'DELETE /repos/acme/tessera-ui-pro/collaborators/octocat',
      'GET /repos/acme/tessera-ui-pro/invitations?per_page=100',
      'DELETE /repos/acme/tessera-ui-pro/invitations/7',
    ],
  )

  calls.length = 0
  const ended = event('customer.subscription.deleted', { id: 'sub_1' })
  assert.equal((await handleEvent(ended, config, log)).body, 'revoked')
  assert.match(calls[0].url, /subscription=sub_1$/)
})

test('GitHub 404 (no such user) is logged and not retried; 5xx asks Stripe to retry', async (t) => {
  let status = 404
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ message: 'Not Found' }, { status }),
  )
  const config = { ...dryConfig, dryRun: false, githubToken: 'ghp_fake' }
  const { lines, log } = collect()
  assert.equal(
    (await handleEvent(event('checkout.session.completed', session()), config, log)).status,
    200,
  )
  assert.match(lines.join('\n'), /NEEDS MANUAL FIX/)
  status = 502
  assert.equal(
    (await handleEvent(event('checkout.session.completed', session()), config, log)).status,
    500,
  )
})

test('partial refunds keep access', async () => {
  const { log } = collect()
  const partial = event('charge.refunded', { id: 'ch_2', refunded: false, amount_refunded: 100 })
  assert.equal((await handleEvent(partial, dryConfig, log)).body, 'partial refund')
})

test('handleWebhook: rejects unsigned requests, accepts signed ones', async () => {
  const { log } = collect()
  const body = JSON.stringify(event('checkout.session.completed', session()))
  assert.equal((await handleWebhook(body, 't=1,v1=00', dryConfig, log)).status, 400)
  assert.equal((await handleWebhook(body, sign(body), dryConfig, log)).status, 200)
})

// --- Pro tokens (fulfillment/lib/pro-token.js) -------------------------------------------------

const {
  checkSession,
  createToken,
  handleFileRequest,
  handleTokenRequest,
  handleVerifyRequest,
  isProFilePath,
  readEntitlement,
  readToken,
} = await import('../fulfillment/lib/pro-token.js')

const TOKEN_SECRET = 'test_only_token_secret'
const proConfig = {
  tokenSecret: TOKEN_SECRET,
  stripeKey: 'sk_test_fake',
  githubToken: 'ghp_fake',
  repo: 'owner/tessera-ui-pro',
}

// Stands in for Stripe (one Checkout Session per id) and for the GitHub contents API.
function fakeFetch(sessions, repositoryFiles = {}) {
  const calls = []
  const fetchImplementation = async (url) => {
    calls.push(url)
    if (url.startsWith('https://api.stripe.com/v1/checkout/sessions/')) {
      const sessionId = decodeURIComponent(url.split('/sessions/')[1].split('?')[0])
      const found = sessions[sessionId]
      return new Response(JSON.stringify(found ?? { error: { message: 'No such session' } }), {
        status: found ? 200 : 404,
      })
    }
    const repositoryPath = url.split('/contents/')[1]
    return repositoryPath in repositoryFiles
      ? new Response(repositoryFiles[repositoryPath], { status: 200 })
      : new Response('{}', { status: 404 })
  }
  return { fetchImplementation, calls }
}

test('a Pro token round-trips and a forged or edited one is refused', () => {
  const token = createToken('cs_test_abc123', TOKEN_SECRET)
  assert.match(token, /^tessera_pro_[\w-]+\.[\w-]+$/)
  assert.equal(readToken(token, TOKEN_SECRET), 'cs_test_abc123')
  assert.equal(readToken(token, 'another secret'), null)
  assert.equal(readToken(`${token}x`, TOKEN_SECRET), null)
  assert.equal(readToken(createToken('cs_test_other', 'another secret'), TOKEN_SECRET), null)
  assert.equal(readToken('tessera_pro_nonsense', TOKEN_SECRET), null)
  assert.equal(readToken(undefined, TOKEN_SECRET), null)
})

test('entitlement follows the purchase: paid yes; unpaid, refunded or ended no', () => {
  assert.deepEqual(readEntitlement(session()), { entitled: true, plan: 'lifetime' })
  assert.equal(readEntitlement(null).entitled, false)
  assert.equal(readEntitlement(session({ payment_status: 'unpaid' })).entitled, false)
  assert.equal(readEntitlement(session({ metadata: {}, custom_fields: [] })).entitled, false)
  assert.equal(
    readEntitlement(session({ payment_intent: { latest_charge: { refunded: true } } })).entitled,
    false,
  )
  assert.equal(readEntitlement(session({ mode: 'subscription', subscription: { status: 'active' } })).entitled, true)
  assert.equal(readEntitlement(session({ mode: 'subscription', subscription: { status: 'canceled' } })).entitled, false)
})

test('only Pro source paths can be requested', () => {
  assert.equal(isProFilePath('registry/ios/liquid-tab-bar/swift/LiquidTabBarApp.swift'), true)
  assert.equal(isProFilePath('registry/ios/glass-card/swift/Glass.metal'), true)
  assert.equal(isProFilePath('registry/components/application/agent-swarm/tsx/AgentSwarmVariant1.tsx'), true)
  assert.equal(isProFilePath('registry/ios/liquid-tab-bar/registry.json'), false)
  assert.equal(isProFilePath('registry/ios/../../README.md'), false)
  assert.equal(isProFilePath('README.md'), false)
  assert.equal(isProFilePath('registry/ios/liquid-tab-bar/swift/../../x/swift/A.swift'), false)
  assert.equal(isProFilePath(null), false)
})

test('the thanks page gets a token for a paid checkout and nothing for an unpaid one', async () => {
  const { fetchImplementation } = fakeFetch({
    cs_test_paid_token: session({ id: 'cs_test_paid_token' }),
    cs_test_unpaid_token: session({ id: 'cs_test_unpaid_token', payment_status: 'unpaid' }),
  })
  const paid = await handleTokenRequest('cs_test_paid_token', proConfig, fetchImplementation)
  assert.equal(paid.status, 200)
  assert.equal(readToken(JSON.parse(paid.body).token, TOKEN_SECRET), 'cs_test_paid_token')
  assert.equal((await handleTokenRequest('cs_test_unpaid_token', proConfig, fetchImplementation)).status, 403)
  assert.equal((await handleTokenRequest('cs_test_never_existed', proConfig, fetchImplementation)).status, 403)
  assert.equal((await handleTokenRequest('not a session id', proConfig, fetchImplementation)).status, 400)
  assert.equal((await handleTokenRequest('cs_test_paid_token', { ...proConfig, tokenSecret: undefined }, fetchImplementation)).status, 503)
})

test('a valid token reads Pro files; a bad, refunded or missing one does not', async () => {
  const swiftPath = 'registry/ios/liquid-tab-bar/swift/LiquidTabBarApp.swift'
  const { fetchImplementation, calls } = fakeFetch(
    {
      cs_test_file_buyer: session({ id: 'cs_test_file_buyer' }),
      cs_test_file_refunded: session({
        id: 'cs_test_file_refunded',
        payment_intent: { latest_charge: { refunded: true } },
      }),
    },
    { [swiftPath]: 'import SwiftUI\n' },
  )
  const buyer = `Bearer ${createToken('cs_test_file_buyer', TOKEN_SECRET)}`
  const refunded = `Bearer ${createToken('cs_test_file_refunded', TOKEN_SECRET)}`

  assert.deepEqual(JSON.parse((await handleVerifyRequest(buyer, proConfig, fetchImplementation)).body), {
    pro: true,
    plan: 'lifetime',
  })
  const file = await handleFileRequest(swiftPath, buyer, proConfig, fetchImplementation)
  assert.equal(file.status, 200)
  assert.equal(file.body.toString('utf8'), 'import SwiftUI\n')
  // Stripe was asked once for this buyer: the second call used the cache.
  assert.equal(calls.filter((url) => url.includes('cs_test_file_buyer')).length, 1)

  assert.equal((await handleFileRequest(swiftPath, refunded, proConfig, fetchImplementation)).status, 403)
  assert.equal((await handleFileRequest(swiftPath, 'Bearer tessera_pro_forged.signature', proConfig, fetchImplementation)).status, 401)
  assert.equal((await handleFileRequest(swiftPath, undefined, proConfig, fetchImplementation)).status, 401)
  assert.equal((await handleFileRequest('README.md', buyer, proConfig, fetchImplementation)).status, 400)
  assert.equal(
    (await handleFileRequest('registry/ios/no-such-piece/swift/Missing.swift', buyer, proConfig, fetchImplementation)).status,
    404,
  )
  // Nothing was fetched from GitHub for the refused requests.
  assert.equal(calls.filter((url) => url.includes('api.github.com')).length, 2)
})

test('a refused checkout is re-checked after a minute, an entitled one after ten', async () => {
  const sessions = { cs_test_cache_window: session({ id: 'cs_test_cache_window', payment_status: 'unpaid' }) }
  const { fetchImplementation, calls } = fakeFetch(sessions)
  const start = Date.now()
  assert.equal((await checkSession(proConfig, 'cs_test_cache_window', fetchImplementation, start)).entitled, false)
  sessions.cs_test_cache_window = session({ id: 'cs_test_cache_window' })
  assert.equal((await checkSession(proConfig, 'cs_test_cache_window', fetchImplementation, start + 30_000)).entitled, false)
  assert.equal((await checkSession(proConfig, 'cs_test_cache_window', fetchImplementation, start + 61_000)).entitled, true)
  assert.equal(calls.length, 2)
})

// --- Waitlist (fulfillment/lib/waitlist.js) ---------------------------------------------------

const { handleWaitlistRequest } = await import('../fulfillment/lib/waitlist.js')

test('the waitlist adds a valid address to the Resend audience and refuses anything else', async () => {
  const calls = []
  const fetchImplementation = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), authorization: init.headers.Authorization })
    return new Response('{}', { status: 201 })
  }
  const env = { RESEND_API_KEY: 're_test', RESEND_AUDIENCE_ID: 'aud_1' }

  assert.equal((await handleWaitlistRequest({ email: ' Buyer@Example.com ' }, env, fetchImplementation)).status, 200)
  assert.deepEqual(calls, [
    {
      url: 'https://api.resend.com/audiences/aud_1/contacts',
      body: { email: 'buyer@example.com', unsubscribed: false },
      authorization: 'Bearer re_test',
    },
  ])
  assert.equal((await handleWaitlistRequest({ email: 'not an email' }, env, fetchImplementation)).status, 400)
  assert.equal((await handleWaitlistRequest(null, env, fetchImplementation)).status, 400)
  assert.equal((await handleWaitlistRequest({ email: 'buyer@example.com' }, {}, fetchImplementation)).status, 503)
  assert.equal(calls.length, 1)
  const failing = async () => new Response('{}', { status: 500 })
  assert.equal((await handleWaitlistRequest({ email: 'buyer@example.com' }, env, failing)).status, 502)
})
