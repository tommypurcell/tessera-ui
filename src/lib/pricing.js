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

// "$59" style label. Whole dollars only, so no decimals.
export function formatPrice(amount, currency = pricing.currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}
