'use client'

import Link from 'next/link'
import { useState } from 'react'

import { checkoutReady, formatPrice, pricing } from '../../src/lib/pricing'
import { trackCheckoutClick } from '../../src/lib/track'

// 20px icons on a 20 grid, 1.5 stroke, drawn in the brand violet.
const icons = {
  grid: (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1.25" />
      <rect x="11" y="3" width="6" height="6" rx="1.25" />
      <rect x="3" y="11" width="6" height="6" rx="1.25" />
      <rect x="11" y="11" width="6" height="6" rx="1.25" />
    </>
  ),
  code: <path d="M7 5.5 2.5 10 7 14.5M13 5.5l4.5 4.5-4.5 4.5" />,
  terminal: (
    <>
      <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
      <path d="m6 8 2.5 2L6 12M10.5 13H14" />
    </>
  ),
  calendarRefresh: (
    <>
      <path d="M17 9V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h4M3 8h14M7 2.5v3M13 2.5v3" />
      <path d="M18 14.5a3.5 3.5 0 0 1-6.2 2.2M12 12.5a3.5 3.5 0 0 1 6-.7M18.2 10.5v1.6h-1.6M11.8 18.5v-1.6h1.6" />
    </>
  ),
  infinity: (
    <path d="M10 10c-1.6-2-2.9-3-4.5-3a3 3 0 0 0 0 6c1.6 0 2.9-1 4.5-3Zm0 0c1.6 2 2.9 3 4.5 3a3 3 0 0 0 0-6c-1.6 0-2.9 1-4.5 3Z" />
  ),
  phone: (
    <>
      <rect x="5.5" y="2.5" width="9" height="15" rx="2" />
      <path d="M9 14.5h2" />
    </>
  ),
  window: (
    <>
      <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
      <path d="M2.5 7.5h15M5.5 5.5h.01M7.5 5.5h.01" />
    </>
  ),
  scale: (
    <path d="M10 3v14M6 17h8M4 6h12M4 6l-2 5a2 2 0 0 0 4 0L4 6Zm12 0-2 5a2 2 0 0 0 4 0l-2-5Z" />
  ),
}

function Icon({ name }) {
  return (
    <svg className="pr-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}

function Features({ items }) {
  return (
    <ul className="pr-features">
      {items.map(([icon, label]) => (
        <li key={label}>
          <Icon name={icon} />
          {label}
        </li>
      ))}
    </ul>
  )
}

// Links to checkout when a URL is set; until then, to the library (Pro is free in preview).
function Cta({ url, plan, children, solid }) {
  const className = `pr-cta ${solid ? 'pr-cta--solid' : ''}`
  return url ? (
    <a href={url} className={className} onClick={() => trackCheckoutClick(plan)}>
      {children}
    </a>
  ) : (
    <Link href="/components" className={className}>
      {children}
    </Link>
  )
}

function Price({ amount, compare, unit, size }) {
  return (
    <p className={`pr-price pr-price--${size}`}>
      <span className="pr-price-amount">{amount}</span>
      {compare && (
        <s className="pr-price-compare">
          <span className="sr-only">was </span>
          {compare}
        </s>
      )}
      <span className="pr-price-unit">{unit}</span>
    </p>
  )
}

export default function PricingCards({ counts }) {
  const [plan, setPlan] = useState('yearly')
  const yearly = formatPrice(pricing.yearly.price)
  const lifetime = formatPrice(pricing.lifetime.price)

  const proFeatures = [
    ['grid', `${counts.pro} Pro components`],
    ['phone', `${counts.iosPro} Pro SwiftUI pieces`],
    ['terminal', 'CLI and SKILL.md installs'],
  ]
  const freeFeatures = [
    ['grid', `${counts.free} components`],
    ['phone', `${counts.iosFree} SwiftUI pieces`],
    ['window', 'Every example site'],
    ['scale', 'MIT licence'],
  ]

  return (
    <>
      <div className="pr-shell">
        <article className="pr-card" aria-label={plan === 'yearly' ? 'Pro yearly' : 'Free'}>
          <div className="pr-toggle" role="group" aria-label="Plan">
            {[
              ['yearly', 'Pro yearly'],
              ['free', 'Free'],
            ].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={plan === value} onClick={() => setPlan(value)}>
                {label}
              </button>
            ))}
          </div>
          {plan === 'yearly' ? (
            <>
              <p className="pr-lede">Pro while your plan is active.</p>
              <Price size="md" amount={yearly} compare={formatPrice(pricing.yearly.compare)} unit="per year" />
              <p className="pr-note">Launch price, kept on every renewal. Cancel any time.</p>
              <hr className="pr-rule" />
              <Features items={[...proFeatures, ['calendarRefresh', 'New releases while subscribed']]} />
              <Cta url={pricing.checkoutUrl.yearly} plan="yearly">Choose yearly for {yearly}</Cta>
            </>
          ) : (
            <>
              <p className="pr-lede">The core library, free for good.</p>
              <Price size="md" amount="$0" unit="forever" />
              <p className="pr-note">Open source under MIT. Use it anywhere, no account needed.</p>
              <hr className="pr-rule" />
              <Features items={freeFeatures} />
              <Link href="/components" className="pr-cta">
                Browse components
              </Link>
            </>
          )}
        </article>

        <article className="pr-card pr-card--lifetime" aria-labelledby="pr-lifetime">
          <span className="pr-pill">Launch price</span>
          <h2 id="pr-lifetime" className="pr-card-title">
            Lifetime
          </h2>
          <Price size="lg" amount={lifetime} compare={formatPrice(pricing.lifetime.compare)} unit="once" />
          <p className="pr-note">One payment. Every future Pro piece included.</p>
          <hr className="pr-rule" />
          <Features items={[...proFeatures, ['infinity', 'All future Pro releases']]} />
          <Cta url={pricing.checkoutUrl.lifetime} plan="lifetime" solid>
            Get lifetime · {lifetime} once
          </Cta>
        </article>
      </div>
      <p className="pr-preview-note">
        By buying you agree to the <Link href="/terms">Terms</Link> and the <Link href="/license">Pro License</Link>. Refunds within 14
        days, see <Link href="/refunds">Refund Policy</Link>.
      </p>
      {!checkoutReady && (
        <p className="pr-preview-note">
          Pro is free while in preview. <Link href="/components">Add any Pro component today with the CLI.</Link>
        </p>
      )}
    </>
  )
}
