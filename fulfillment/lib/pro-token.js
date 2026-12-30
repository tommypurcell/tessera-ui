// Tessera Pro tokens: what a buyer pastes into `npx tessera-ui login`.
//
// A token is the buyer's Stripe Checkout Session id, signed with PRO_TOKEN_SECRET:
//   tessera_pro_<base64url(session id)>.<base64url(first 16 bytes of HMAC-SHA256)>
// There is no token database. The signature proves we issued it; Stripe says whether that
// purchase still counts (not refunded, subscription not ended).
import crypto from 'node:crypto'

import { readPurchase } from './fulfill.js'

const TOKEN_PREFIX = 'tessera_pro_'
const SIGNATURE_BYTES = 16
const ENTITLED_CACHE_SECONDS = 600
const REFUSED_CACHE_SECONDS = 60
// Pro source only: TSX of a web component, or the Swift and Metal files of a SwiftUI piece.
const PRO_FILE_PATH =
  /^registry\/(?:components\/[a-z0-9-]+\/[a-z0-9-]+\/tsx|ios\/[a-z0-9-]+\/swift)\/[A-Za-z0-9][A-Za-z0-9._+-]*\.(?:tsx|swift|metal)$/

export function readProConfig(env = process.env) {
  return {
    tokenSecret: env.PRO_TOKEN_SECRET,
    stripeKey: env.STRIPE_SECRET_KEY,
    githubToken: env.GITHUB_TOKEN,
    repo: env.PRO_REPO || 'OWNER/tessera-ui-pro',
  }
}

function sign(sessionId, secret) {
  return crypto.createHmac('sha256', secret).update(sessionId).digest().subarray(0, SIGNATURE_BYTES)
}

export function createToken(sessionId, secret) {
  if (!secret) {
    throw new Error('PRO_TOKEN_SECRET is not set')
  }
  const encodedSessionId = Buffer.from(sessionId, 'utf8').toString('base64url')
  return `${TOKEN_PREFIX}${encodedSessionId}.${sign(sessionId, secret).toString('base64url')}`
}

// Returns the session id inside a token we signed, or null.
export function readToken(token, secret) {
  if (!secret || typeof token !== 'string' || !token.startsWith(TOKEN_PREFIX)) {
    return null
  }
  const [encodedSessionId, encodedSignature, ...extraParts] = token.slice(TOKEN_PREFIX.length).split('.')
  if (!encodedSessionId || !encodedSignature || extraParts.length > 0) {
    return null
  }
  const sessionId = Buffer.from(encodedSessionId, 'base64url').toString('utf8')
  const given = Buffer.from(encodedSignature, 'base64url')
  const expected = sign(sessionId, secret)
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? sessionId : null
}

export function isProFilePath(filePath) {
  return typeof filePath === 'string' && PRO_FILE_PATH.test(filePath) && !filePath.includes('..')
}

async function stripeSession(config, sessionId, fetchImplementation) {
  const query = 'expand[]=payment_intent.latest_charge&expand[]=subscription'
  const response = await fetchImplementation(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?${query}`,
    { headers: { Authorization: `Bearer ${config.stripeKey}` } },
  )
  if (response.status === 404) {
    return null
  }
  const json = await response.json()
  if (!response.ok) {
    throw new Error(`Stripe: ${json.error?.message ?? response.status}`)
  }
  return json
}

// What a Checkout Session entitles its buyer to, right now.
export function readEntitlement(session) {
  if (!session) {
    return { entitled: false, reason: 'unknown purchase' }
  }
  const purchase = readPurchase(session)
  if (!purchase.isTessera) {
    return { entitled: false, reason: 'not a Tessera purchase' }
  }
  if (!purchase.paid) {
    return { entitled: false, reason: 'payment has not completed yet' }
  }
  if (session.payment_intent?.latest_charge?.refunded) {
    return { entitled: false, reason: 'this purchase was refunded' }
  }
  const subscriptionStatus = session.subscription?.status
  if (subscriptionStatus && !['active', 'trialing', 'past_due'].includes(subscriptionStatus)) {
    return { entitled: false, reason: 'this subscription has ended' }
  }
  return { entitled: true, plan: purchase.plan }
}

// Best effort per server instance, so a run of `add` calls asks Stripe once.
const entitlementCache = new Map()

export async function checkSession(config, sessionId, fetchImplementation = fetch, now = Date.now()) {
  const cached = entitlementCache.get(sessionId)
  if (cached && cached.expiresAt > now) {
    return cached.entitlement
  }
  const entitlement = readEntitlement(await stripeSession(config, sessionId, fetchImplementation))
  const cacheSeconds = entitlement.entitled ? ENTITLED_CACHE_SECONDS : REFUSED_CACHE_SECONDS
  entitlementCache.set(sessionId, { entitlement, expiresAt: now + cacheSeconds * 1000 })
  return entitlement
}

function json(status, body) {
  return {
    status,
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  }
}

function bearerToken(authorizationHeader) {
  return /^Bearer\s+(\S+)$/i.exec(authorizationHeader || '')?.[1] ?? null
}

async function entitlementForToken(config, authorizationHeader, fetchImplementation) {
  if (!config.tokenSecret || !config.stripeKey) {
    return { failure: json(503, { error: 'Pro tokens are not set up on this server yet.' }) }
  }
  const sessionId = readToken(bearerToken(authorizationHeader), config.tokenSecret)
  if (!sessionId) {
    return { failure: json(401, { error: 'That Pro token is not valid. Copy it again from your thanks page.' }) }
  }
  const entitlement = await checkSession(config, sessionId, fetchImplementation)
  if (!entitlement.entitled) {
    return { failure: json(403, { error: `This Pro token no longer works: ${entitlement.reason}.` }) }
  }
  return { entitlement }
}

// GET /api/pro/token?session_id=cs_...  The thanks page calls this with the id Stripe put in
// the redirect URL, which only the buyer has.
export async function handleTokenRequest(sessionId, config = readProConfig(), fetchImplementation = fetch) {
  if (!config.tokenSecret || !config.stripeKey) {
    return json(503, { error: 'Pro tokens are not set up on this server yet.' })
  }
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId || '')) {
    return json(400, { error: 'Missing or malformed session_id.' })
  }
  const entitlement = await checkSession(config, sessionId, fetchImplementation)
  if (!entitlement.entitled) {
    return json(403, { error: `No Pro token for this checkout: ${entitlement.reason}.` })
  }
  return json(200, { token: createToken(sessionId, config.tokenSecret), plan: entitlement.plan })
}

// GET /api/pro/verify  (Authorization: Bearer <token>)  `tessera-ui login` and `whoami`.
export async function handleVerifyRequest(authorizationHeader, config = readProConfig(), fetchImplementation = fetch) {
  const { failure, entitlement } = await entitlementForToken(config, authorizationHeader, fetchImplementation)
  return failure ?? json(200, { pro: true, plan: entitlement.plan })
}

// GET /api/pro/file?path=registry/ios/<slug>/swift/<File>.swift  (Authorization: Bearer <token>)
// Streams one Pro source file from the private repo.
export async function handleFileRequest(
  filePath,
  authorizationHeader,
  config = readProConfig(),
  fetchImplementation = fetch,
) {
  if (!isProFilePath(filePath)) {
    return json(400, { error: 'path must be a Pro source file under registry/.' })
  }
  const { failure } = await entitlementForToken(config, authorizationHeader, fetchImplementation)
  if (failure) {
    return failure
  }
  if (!config.githubToken) {
    return json(503, { error: 'Pro source is not reachable from this server yet.' })
  }
  const response = await fetchImplementation(`https://api.github.com/repos/${config.repo}/contents/${filePath}`, {
    headers: {
      Accept: 'application/vnd.github.raw+json',
      Authorization: `Bearer ${config.githubToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'tessera-fulfillment',
    },
  })
  if (response.status === 404) {
    return json(404, { error: `No Pro file at ${filePath}.` })
  }
  if (!response.ok) {
    return json(502, { error: 'Could not read the Pro source. Try again in a minute.' })
  }
  return {
    status: 200,
    body: Buffer.from(await response.arrayBuffer()),
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store' },
  }
}
