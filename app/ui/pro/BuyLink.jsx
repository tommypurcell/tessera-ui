'use client'

import { formatPrice, pricing } from '../../../src/lib/pricing'
import { trackCheckoutClick, trackProClick } from '../../../src/lib/track'

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4">
    <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

// The buy button on /pro. With a lifetime checkout link set it goes straight
// to checkout; until then it jumps to the plans further down the page. The
// label always carries the price, so nobody has to click to learn it.
// The buy bar's copy sits on the price already, so it passes `short`.
export default function BuyLink({ className = 'premium-cta', from = 'hero', short = false }) {
  const url = pricing.checkoutUrl.lifetime
  const label = `Get Pro · ${formatPrice(pricing.lifetime.price)}${short ? '' : ' once'}`
  return url ? (
    <a href={url} className={className} onClick={() => trackCheckoutClick('lifetime')}>
      {label}
      <Arrow />
    </a>
  ) : (
    <a href="#plans" className={className} onClick={() => trackProClick(`/pro#plans (${from})`)}>
      {label}
      <Arrow />
    </a>
  )
}
