// Pro prices for /pricing. PLACEHOLDERS: Tommy sets the real numbers.
// Change them here only; the page reads every value from this file.
// `compare` is the struck-through price shown beside the launch price.
// Leave a checkout URL empty and its button links to /components instead.
export const pricing = {
  currency: 'USD',
  yearly: { price: 59, compare: 119 },
  lifetime: { price: 100, compare: 199 },
  checkoutUrl: { yearly: '', lifetime: '' },
}

// "$59" style label. Whole dollars only, so no decimals.
export function formatPrice(amount, currency = pricing.currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}
