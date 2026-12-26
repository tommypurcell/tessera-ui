import Link from 'next/link'

import { formatPrice, pricing } from '../../../src/lib/pricing'

// A short call to action between homepage sections: the premium library and
// the pricing page. Rendered twice on the home page (after the library grid
// and at the bottom), so copy and counts come in as props.
export default function PremiumBand({ pro, iosPro, bottom = false }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 md:pb-20" aria-label="Premium library">
      <div className="flex flex-col items-start justify-between gap-6 rounded-[20px] border border-gray-200 bg-gray-50 px-6 py-10 md:flex-row md:items-center md:px-10">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
            {bottom ? 'Ready for the good stuff?' : 'Own every Pro piece.'}
          </h2>
          <p className="mt-2 max-w-lg text-base leading-7 text-gray-600">
            {pro} Pro components and {iosPro} SwiftUI pieces, with source you keep. {formatPrice(pricing.lifetime.price)} once at the launch price.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/pro" className="premium-cta">
            See Pro running live
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4">
              <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link href="/pricing" className="premium-cta-secondary">
            Pricing
          </Link>
        </div>
      </div>
    </section>
  )
}
