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
