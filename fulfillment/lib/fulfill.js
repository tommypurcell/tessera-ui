// Tessera Pro fulfillment: turns Stripe webhook events into GitHub repo access.
// No packages: Stripe signatures use node:crypto, Stripe and GitHub calls use fetch.
import crypto from 'node:crypto'

const SIGNATURE_TOLERANCE_SECONDS = 300
// GitHub usernames: letters, digits and single hyphens, no leading/trailing hyphen, 39 max.
const GITHUB_USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export function readConfig(env = process.env) {
  const live = Boolean(env.GITHUB_TOKEN && env.PRO_REPO) && env.FULFILLMENT_DRY_RUN !== '1'
  return {
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
    stripeKey: env.STRIPE_SECRET_KEY,
    githubToken: env.GITHUB_TOKEN,
    repo: env.PRO_REPO || 'OWNER/tessera-ui-pro',
    dryRun: !live,
  }
}

// Stripe-Signature header: "t=1700000000,v1=<hex>,v1=<hex>". Signed text is `${t}.${rawBody}`.
export function verifyStripeSignature(rawBody, header, secret, now = Date.now() / 1000) {
  if (!secret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not set')
  }
  const parts = String(header || '')
    .split(',')
    .map((part) => part.split('='))
  const timestamp = Number(parts.find(([key]) => key === 't')?.[1])
  const signatures = parts.filter(([key]) => key === 'v1').map(([, value]) => value)
  if (!timestamp || signatures.length === 0) {
    return false
  }
  if (Math.abs(now - timestamp) > SIGNATURE_TOLERANCE_SECONDS) {
    return false
  }
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest()
  return signatures.some((signature) => {
    const given = Buffer.from(signature, 'hex')
    return given.length === expected.length && crypto.timingSafeEqual(given, expected)
  })
}

// Buyers type all sorts of things: "@name", "github.com/name", " Name ". Returns null if unusable.
export function parseGithubUsername(raw) {
  if (typeof raw !== 'string') {
    return null
  }
  const name = raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.)?github\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/+$/, '')
  return GITHUB_USERNAME.test(name) ? name : null
}

// Reads what we need from a Checkout Session. The payment link copies its metadata
// (tessera_plan, tessera_price) onto every session it creates.
export function readPurchase(session) {
  const field = (session.custom_fields || []).find((item) => item.key === 'github')
  const raw = field?.text?.value ?? null
  return {
    sessionId: session.id,
    email: session.customer_details?.email ?? null,
    rawUsername: raw,
    username: parseGithubUsername(raw),
    plan:
      session.metadata?.tessera_plan || (session.mode === 'subscription' ? 'yearly' : 'lifetime'),
    paid: session.payment_status === 'paid' || session.payment_status === 'no_payment_required',
    isTessera: Boolean(field || session.metadata?.tessera_plan),
  }
}

async function github(config, method, path, body) {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.githubToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'tessera-fulfillment',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = response.status === 204 ? null : await response.json().catch(() => null)
  return { status: response.status, json }
}

async function stripeGet(config, path) {
  if (!config.stripeKey) {
    throw new Error('STRIPE_SECRET_KEY is not set, so the buyer cannot be looked up')
  }
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${config.stripeKey}` },
  })
  const json = await response.json()
  if (!response.ok) {
    throw new Error(`Stripe GET ${path.split('?')[0]}: ${json.error?.message}`)
  }
  return json
}

// PUT on a collaborator is idempotent: a repeat sends no second email and keeps one invite.
export async function grantAccess(config, username, log) {
  if (config.dryRun) {
    log(`[dry-run] would invite ${username} to ${config.repo} with read (pull) access`)
    return { ok: true, dryRun: true }
  }
  const { status, json } = await github(
    config,
    'PUT',
    `/repos/${config.repo}/collaborators/${encodeURIComponent(username)}`,
    { permission: 'pull' },
  )
  if (status === 201 || status === 204) {
    log(
      `invited ${username} to ${config.repo} (${status === 201 ? 'new invite' : 'already had access'})`,
    )
    return { ok: true }
  }
  // 404 = no such GitHub user, 422 = invite limit or bad name. Neither gets better on retry.
  log(`could not invite ${username}: GitHub ${status} ${json?.message ?? ''}`.trim())
  return { ok: false, retry: status >= 500 || status === 429 || status === 403 }
}

// Removes a collaborator and cancels a pending invite they never accepted.
export async function revokeAccess(config, username, log) {
  if (config.dryRun) {
    log(`[dry-run] would remove ${username} from ${config.repo} and cancel any pending invite`)
    return { ok: true, dryRun: true }
  }
  const removed = await github(
    config,
    'DELETE',
    `/repos/${config.repo}/collaborators/${encodeURIComponent(username)}`,
  )
  const invites = await github(config, 'GET', `/repos/${config.repo}/invitations?per_page=100`)
  for (const invite of invites.json || []) {
    if (invite.invitee?.login?.toLowerCase() === username.toLowerCase()) {
      await github(config, 'DELETE', `/repos/${config.repo}/invitations/${invite.id}`)
    }
  }
  log(`removed ${username} from ${config.repo} (GitHub ${removed.status})`)
  return { ok: removed.status === 204 || removed.status === 404 }
}

// For refunds and ended subscriptions: find the Checkout Session that sold it.
async function findSession(config, query) {
  const list = await stripeGet(config, `checkout/sessions?limit=1&${query}`)
  return list.data[0] ?? null
}

async function revokeFromSession(config, session, reason, log) {
  if (!session) {
    log(`${reason}: no matching checkout session, nothing to revoke`)
    return { status: 200, body: 'no session' }
  }
  const purchase = readPurchase(session)
  if (!purchase.username) {
    log(`${reason}: session ${session.id} has no usable GitHub username, nothing to revoke`)
    return { status: 200, body: 'no username' }
  }
  log(`${reason}: revoking ${purchase.username} (session ${session.id})`)
  const result = await revokeAccess(config, purchase.username, log)
  return { status: result.ok ? 200 : 500, body: result.ok ? 'revoked' : 'revoke failed' }
}

// Best effort only: each server instance remembers what it saw. Real safety comes from
// GitHub calls being idempotent, so a duplicate event just repeats a harmless no-op.
const seenEvents = new Set()

export async function handleEvent(event, config, log = console.log) {
  if (seenEvents.has(event.id)) {
    log(`skip duplicate event ${event.id}`)
    return { status: 200, body: 'duplicate' }
  }
  const result = await routeEvent(event, config, log)
  if (result.status < 500) {
    seenEvents.add(event.id)
  }
  return result
}

async function routeEvent(event, config, log) {
  const object = event.data?.object ?? {}

  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    const purchase = readPurchase(object)
    if (!purchase.isTessera) {
      return { status: 200, body: 'not a Tessera purchase' }
    }
    if (!purchase.paid) {
      // Bank debits etc. settle later; async_payment_succeeded fires then.
      log(`session ${purchase.sessionId} not paid yet (${object.payment_status}), waiting`)
      return { status: 200, body: 'waiting for payment' }
    }
    if (!purchase.username) {
      // 200 so Stripe stops retrying: a bad username will never fix itself.
      log(
        `NEEDS MANUAL FIX: session ${purchase.sessionId} (${purchase.plan}) has no valid GitHub username, got ${JSON.stringify(purchase.rawUsername)}`,
      )
      return { status: 200, body: 'invalid username' }
    }
    log(
      `paid ${purchase.plan} purchase, session ${purchase.sessionId}, GitHub ${purchase.username}`,
    )
    const result = await grantAccess(config, purchase.username, log)
    if (!result.ok && !result.retry) {
      log(`NEEDS MANUAL FIX: session ${purchase.sessionId}, GitHub user ${purchase.username}`)
    }
    return result.ok || !result.retry
      ? { status: 200, body: result.ok ? 'granted' : 'not granted' }
      : { status: 500, body: 'retry' }
  }

  if (event.type === 'charge.refunded') {
    if (!object.refunded) {
      log(`charge ${object.id} partly refunded, access kept`)
      return { status: 200, body: 'partial refund' }
    }
    if (config.dryRun && !config.stripeKey) {
      log(`[dry-run] full refund on ${object.id}: would look up the session and revoke access`)
      return { status: 200, body: 'dry-run' }
    }
    const session = object.payment_intent
      ? await findSession(config, `payment_intent=${object.payment_intent}`)
      : null
    const fallback =
      session ?? (object.customer ? await findSession(config, `customer=${object.customer}`) : null)
    return revokeFromSession(config, fallback, `refund ${object.id}`, log)
  }

  // Fires when a yearly plan really ends (cancelled at period end, or payment failed for good).
  if (event.type === 'customer.subscription.deleted') {
    if (config.dryRun && !config.stripeKey) {
      log(`[dry-run] subscription ${object.id} ended: would look up the session and revoke access`)
      return { status: 200, body: 'dry-run' }
    }
    const session = await findSession(config, `subscription=${object.id}`)
    return revokeFromSession(config, session, `subscription ${object.id} ended`, log)
  }

  return { status: 200, body: `ignored ${event.type}` }
}

// The whole webhook: raw body + signature header in, HTTP status + text out.
export async function handleWebhook(
  rawBody,
  signatureHeader,
  config = readConfig(),
  log = console.log,
) {
  if (!verifyStripeSignature(rawBody, signatureHeader, config.webhookSecret)) {
    log('rejected: bad or missing Stripe signature')
    return { status: 400, body: 'bad signature' }
  }
  let event
  try {
    event = JSON.parse(rawBody)
  } catch {
    return { status: 400, body: 'bad JSON' }
  }
  try {
    return await handleEvent(event, config, log)
  } catch (error) {
    log(`error on ${event.type} ${event.id}: ${error.message}`)
    return { status: 500, body: 'error' }
  }
}
