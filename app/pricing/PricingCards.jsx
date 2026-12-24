'use client'

import Link from 'next/link'
import { useState } from 'react'

import { formatPrice, pricing } from '../../src/lib/pricing'

// 16px monochrome icons, drawn on a 16 grid with a 1.5 stroke.
const icons = {
  grid: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </>
  ),
  sparkles: (
    <>
      <path d="M6.5 2.5 7.6 5.4 10.5 6.5 7.6 7.6 6.5 10.5 5.4 7.6 2.5 6.5 5.4 5.4Z" />
      <path d="M12 9.5v4M10 11.5h4" />
    </>
  ),
  code: <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" />,
  terminal: (
    <>
      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" />
      <path d="m4.5 6.5 2 1.75-2 1.75M8.5 10.5h3" />
    </>
  ),
  palette: (
    <>
      <path d="M8 1.75a6.25 6.25 0 1 0 0 12.5c1 0 1.5-.6 1.5-1.3 0-.9-.8-1.3-.8-2.1 0-.8.6-1.35 1.45-1.35h1.6c1.4 0 2.5-1.1 2.5-2.5C14.25 4.2 11.4 1.75 8 1.75Z" />
      <circle cx="5" cy="7" r=".6" fill="currentColor" />
      <circle cx="7.5" cy="4.6" r=".6" fill="currentColor" />
      <circle cx="10.5" cy="5.2" r=".6" fill="currentColor" />
    </>
  ),
  briefcase: (
    <>
      <rect x="1.75" y="4.75" width="12.5" height="8.5" rx="1.5" />
      <path d="M5.75 4.75v-1.5c0-.55.45-1 1-1h2.5c.55 0 1 .45 1 1v1.5M1.75 8.5h12.5" />
    </>
  ),
  check: <path d="m3 8.5 3 3 7-7" />,
}

function Icon({ name }) {
  return (
    <svg className="pr-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

// A checkout link when one is set, otherwise a muted "opens soon" button.
function Checkout({ url, label, primary, noteId }) {
  if (url) {
    return (
      <a href={url} className={`pr-cta ${primary ? 'pr-cta--primary' : ''}`}>
        {label}
      </a>
    )
  }
  return (
    <button type="button" className="pr-cta pr-cta--soon" aria-describedby={noteId}>
      Checkout opens soon
    </button>
  )
}

function Price({ amount, compare, unit }) {
  return (
    <p className="pr-price">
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
  const checkoutReady = Boolean(pricing.checkoutUrl.yearly || pricing.checkoutUrl.lifetime)

  const proFeatures = [
    ['grid', `${counts.pro} Pro components`],
    ['sparkles', 'Every new Pro piece as it ships'],
    ['code', 'React + Tailwind source you keep'],
    ['terminal', 'Works with your coding agent'],
    ['palette', 'Theme to your tokens with one command'],
    ['briefcase', 'Commercial use'],
  ]
  const freeFeatures = [
    ['grid', `${counts.free} components`],
    ['sparkles', `${counts.ios} SwiftUI pieces`],
    ['code', 'Every example site'],
    ['briefcase', 'MIT licence'],
    ['terminal', 'CLI and SKILL.md'],
  ]

  return (
    <>
      <div className="pr-shell">
        <article className="pr-card" aria-label={plan === 'yearly' ? 'Pro yearly' : 'Free'}>
          <div className="pr-card-head">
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
          </div>
          {plan === 'yearly' ? (
            <>
              <p className="pr-lede">Pro while your plan is active.</p>
              <Price amount={formatPrice(pricing.yearly.price)} compare={formatPrice(pricing.yearly.compare)} unit="per year" />
              <p className="pr-note">Launch price, locked in while your plan is active. Cancel any time.</p>
              <Checkout url={pricing.checkoutUrl.yearly} label="Get Pro" primary noteId={checkoutReady ? undefined : 'pr-preview-note'} />
              <hr className="pr-rule" />
              <Features items={proFeatures} />
            </>
          ) : (
            <>
              <p className="pr-lede">The core library, free for good.</p>
              <Price amount="$0" unit="forever" />
              <p className="pr-note">Open source under MIT. Use it anywhere, no account needed.</p>
              <Link href="/components" className="pr-cta">
                Browse components
              </Link>
              <hr className="pr-rule" />
              <Features items={freeFeatures} />
            </>
          )}
        </article>

        <article className="pr-card pr-card--lifetime" aria-label="Lifetime">
          <div className="pr-card-head">
            <h2 className="pr-card-title">Lifetime</h2>
            <span className="pr-pill">Launch price</span>
          </div>
          <p className="pr-lede">Pro for good, paid once.</p>
          <Price amount={formatPrice(pricing.lifetime.price)} compare={formatPrice(pricing.lifetime.compare)} unit="once" />
          <p className="pr-note">One payment. Every future Pro piece included.</p>
          <Checkout url={pricing.checkoutUrl.lifetime} label="Get lifetime" primary noteId={checkoutReady ? undefined : 'pr-preview-note'} />
          <hr className="pr-rule" />
          <Features items={proFeatures} />
        </article>
      </div>
      {!checkoutReady && (
        <p id="pr-preview-note" className="pr-preview-note">
          Pro is free while in preview. <Link href="/components">Add any Pro component today with the CLI.</Link>
        </p>
      )}
    </>
  )
}
