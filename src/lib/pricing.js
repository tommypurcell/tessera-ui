// Pro prices for /pricing. PLACEHOLDERS: Tommy sets the real numbers.
// Change them here only; the page reads every value from this file.
// `compare` is the struck-through price shown beside the launch price.
// Checkout URLs are Stripe payment links, set at build time (see README, "Pro checkout").
// Leave one unset and its button links to /components instead.
export const pricing = {
  currency: 'USD',
  yearly: { price: 59, compare: 119 },
  lifetime: { price: 100, compare: 199 },
  checkoutUrl: {
    yearly: process.env.NEXT_PUBLIC_STRIPE_LINK_YEARLY || '',
    lifetime: process.env.NEXT_PUBLIC_STRIPE_LINK_LIFETIME || '',
  },
}

// True once either plan can be bought. Until then Pro is free in preview.
export const checkoutReady = Boolean(pricing.checkoutUrl.yearly || pricing.checkoutUrl.lifetime)

// Pro source leaves the public site once Pro can be bought: the component and
// SwiftUI pages, markdown.md, /swift and the agent registry stop shipping it,
// and buyers get it from the private tessera-ui-pro repo. While Pro is in
// preview it stays free, as the site promises.
export const proSourceLocked = checkoutReady

// The private repo buyers are invited to (docs/stripe-go-live.md on feature/stripe-fulfillment:
// the same value as the webhook's PRO_REPO). Pro files keep the same paths there.
export const PRO_REPOSITORY_URL = `https://github.com/${process.env.NEXT_PUBLIC_PRO_REPO || 'tommypurcell-mobile-apps/tessera-ui-pro'}`

// The Pro server (the `fulfillment/` Vercel project): trades a checkout for a Pro token and
// serves Pro source to `npx tessera-ui add` for a token holder.
export const PRO_API_URL = (process.env.NEXT_PUBLIC_PRO_API || 'https://tessera-ui-fulfillment.vercel.app').replace(/\/$/, '')

// "$59" style label. Whole dollars only, so no decimals.
export function formatPrice(amount, currency = pricing.currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}
