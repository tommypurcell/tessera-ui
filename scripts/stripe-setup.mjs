// Creates the Stripe products, prices and payment links for Tessera Pro.
// Prices come from src/lib/pricing.js, so a price is typed in one place only.
// Safe to run twice: it reuses anything it already made (matched by lookup key and metadata).
//
//   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs            # test mode
//   STRIPE_SECRET_KEY=sk_live_... node scripts/stripe-setup.mjs            # live
//   node scripts/stripe-setup.mjs --dry-run                                # print the plan, call nothing
//
// It prints two payment link URLs. Set them as NEXT_PUBLIC_STRIPE_LINK_YEARLY / _LIFETIME at build time.
import { pricing } from '../src/lib/pricing.js'

const SITE_URL = process.env.SITE_URL || 'https://www.tessera-ui.com'
const KEY = process.env.STRIPE_SECRET_KEY
const DRY_RUN = process.argv.includes('--dry-run')

const plans = [
  { id: 'yearly', name: 'Tessera Pro (yearly)', amount: pricing.yearly.price, recurring: 'year' },
  {
    id: 'lifetime',
    name: 'Tessera Pro (lifetime)',
    amount: pricing.lifetime.price,
    recurring: null,
  },
]

// Stripe takes form-encoded bodies with bracket keys: { a: { b: 1 } } -> a[b]=1
function encode(value, prefix, out = new URLSearchParams()) {
  for (const [key, item] of Object.entries(value)) {
    const name = prefix ? `${prefix}[${key}]` : key
    if (item !== null && typeof item === 'object') {
      encode(item, name, out)
    } else {
      out.append(name, String(item))
    }
  }
  return out
}

async function stripe(method, path, body) {
  const query = method === 'GET' && body ? `?${encode(body)}` : ''
  const response = await fetch(`https://api.stripe.com/v1/${path}${query}`, {
    method,
    headers: { Authorization: `Bearer ${KEY}` },
    body: method === 'POST' ? encode(body) : undefined,
  })
  const json = await response.json()
  if (!response.ok) {
    throw new Error(`${method} ${path}: ${json.error?.message}`)
  }
  return json
}

async function ensurePrice(plan) {
  const lookupKey = `tessera_pro_${plan.id}_${plan.amount}`
  const found = await stripe('GET', 'prices', { lookup_keys: [lookupKey], active: true })
  if (found.data.length) {
    return found.data[0]
  }
  const product = await stripe('POST', 'products', {
    name: plan.name,
    metadata: { tessera_plan: plan.id },
  })
  return stripe('POST', 'prices', {
    product: product.id,
    currency: pricing.currency.toLowerCase(),
    unit_amount: plan.amount * 100,
    lookup_key: lookupKey,
    ...(plan.recurring ? { recurring: { interval: plan.recurring } } : {}),
  })
}

// Where Stripe sends a buyer after paying. /pro/thanks reads `plan` and
// `session_id` for the Purchase event (Stripe fills in {CHECKOUT_SESSION_ID}).
const thanksUrl = (plan) => `${SITE_URL}/pro/thanks/?plan=${plan.id}&session_id={CHECKOUT_SESSION_ID}`

async function ensureLink(plan, price) {
  const links = await stripe('GET', 'payment_links', { active: true, limit: 100 })
  const found = links.data.find((link) => link.metadata?.tessera_price === price.id)
  const afterCompletion = { type: 'redirect', redirect: { url: thanksUrl(plan) } }
  if (found) {
    // Links made before the redirect changed get the current one.
    if (found.after_completion?.redirect?.url !== thanksUrl(plan)) {
      return stripe('POST', `payment_links/${found.id}`, { after_completion: afterCompletion })
    }
    return found
  }
  return stripe('POST', 'payment_links', {
    line_items: [{ price: price.id, quantity: 1 }],
    metadata: { tessera_plan: plan.id, tessera_price: price.id },
    allow_promotion_codes: true,
    after_completion: afterCompletion,
    // Pro access is tied to a GitHub account, so ask for it at checkout.
    custom_fields: [
      { key: 'github', type: 'text', label: { type: 'custom', custom: 'GitHub username' } },
    ],
  })
}

if (DRY_RUN) {
  for (const plan of plans) {
    console.log(
      `${plan.name}: $${plan.amount} ${plan.recurring ? `per ${plan.recurring}` : 'once'}`,
    )
  }
  for (const plan of plans) {
    console.log(`${plan.id} buyers return to ${thanksUrl(plan)}`)
  }
} else {
  if (!KEY) {
    throw new Error('Set STRIPE_SECRET_KEY first.')
  }
  console.log(KEY.startsWith('sk_live') ? 'LIVE mode' : 'Test mode')
  for (const plan of plans) {
    const price = await ensurePrice(plan)
    const link = await ensureLink(plan, price)
    console.log(`${plan.id}: ${link.url}`)
  }
}
