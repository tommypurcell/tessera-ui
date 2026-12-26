// Creates the Stripe products, prices and payment links for Tessera Pro.
// Prices come from src/lib/pricing.js, so a price is typed in one place only.
// Safe to run twice: it reuses anything it already made (matched by lookup key and metadata).
//
//   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs            # test mode
//   STRIPE_SECRET_KEY=sk_live_... node scripts/stripe-setup.mjs            # live
//   node scripts/stripe-setup.mjs --dry-run                                # print the plan, call nothing
//
// It prints two payment link URLs. Set them as NEXT_PUBLIC_STRIPE_LINK_YEARLY / _LIFETIME at build time.
//
// Lifetime shows its launch discount on Stripe's payment page: the price is the struck-through
// `compare` amount ($199), and the link pre-fills the LAUNCH promotion code that takes it down to
// `price` ($100). Stripe shows the $199 line, "LAUNCH -$99", and $100 due. The printed lifetime URL
// carries ?prefilled_promo_code=LAUNCH; keep it in the env var.
import { pricing } from '../src/lib/pricing.js'

const SITE_URL = process.env.SITE_URL || 'https://www.tessera-ui.com'
const KEY = process.env.STRIPE_SECRET_KEY
const DRY_RUN = process.argv.includes('--dry-run')

const plans = [
  { id: 'yearly', name: 'Tessera Pro (yearly)', amount: pricing.yearly.price, recurring: 'year' },
  {
    id: 'lifetime',
    name: 'Tessera Pro (lifetime)',
    amount: pricing.lifetime.compare,
    recurring: null,
    // Taken off at checkout by the pre-filled promotion code.
    launchDiscount: pricing.lifetime.compare - pricing.lifetime.price,
  },
]
const LAUNCH_CODE = 'LAUNCH'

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
  // A new price for a plan goes on that plan's existing product (matched by metadata).
  const products = await stripe('GET', 'products', { active: true, limit: 100 })
  const product =
    products.data.find((existingProduct) => existingProduct.metadata?.tessera_plan === plan.id) ??
    (await stripe('POST', 'products', { name: plan.name, metadata: { tessera_plan: plan.id } }))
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

// The LAUNCH promotion code: a fixed amount off, only on this plan's product.
async function ensureLaunchCode(plan, price) {
  const couponId = `tessera_${plan.id}_launch_${plan.launchDiscount}`
  const coupons = await stripe('GET', 'coupons', { limit: 100 })
  if (!coupons.data.some(({ id }) => id === couponId)) {
    await stripe('POST', 'coupons', {
      id: couponId,
      name: 'Launch price',
      amount_off: plan.launchDiscount * 100,
      currency: pricing.currency.toLowerCase(),
      duration: 'once',
      applies_to: { products: [price.product] },
    })
  }
  const codes = await stripe('GET', 'promotion_codes', { code: LAUNCH_CODE, active: true, limit: 10 })
  const existingCode = codes.data.find((promotionCode) => (promotionCode.coupon?.id ?? promotionCode.promotion?.coupon) === couponId)
  if (!existingCode) {
    for (const oldCode of codes.data) {
      await stripe('POST', `promotion_codes/${oldCode.id}`, { active: false })
    }
    await stripe('POST', 'promotion_codes', { promotion: { type: 'coupon', coupon: couponId }, code: LAUNCH_CODE })
  }
}

async function ensureLink(plan, price) {
  const links = await stripe('GET', 'payment_links', { active: true, limit: 100 })
  // Links for this plan at an older price are switched off, so only one stays live.
  for (const oldLink of links.data.filter((link) => link.metadata?.tessera_plan === plan.id && link.metadata?.tessera_price !== price.id)) {
    await stripe('POST', `payment_links/${oldLink.id}`, { active: false })
  }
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
    const discountNote = plan.launchDiscount ? `, ${LAUNCH_CODE} takes off $${plan.launchDiscount} -> $${plan.amount - plan.launchDiscount}` : ''
    console.log(`${plan.name}: $${plan.amount} ${plan.recurring ? `per ${plan.recurring}` : 'once'}${discountNote}`)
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
    if (plan.launchDiscount) {
      await ensureLaunchCode(plan, price)
    }
    const link = await ensureLink(plan, price)
    console.log(`${plan.id}: ${link.url}${plan.launchDiscount ? `?prefilled_promo_code=${LAUNCH_CODE}` : ''}`)
  }
}
