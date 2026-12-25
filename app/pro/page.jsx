import Link from 'next/link'

import '../ui/home/home.css'
import '../pricing/pricing.css'
import './pro.css'

import BrowseGrid from '../components/BrowseGrid'
import PricingCards from '../pricing/PricingCards'
import ComponentCard from '../ui/ComponentCard'
import IosCard from '../ui/IosCard'
import IosGrid from '../ui/IosGrid'
import BuyLink from '../ui/pro/BuyLink'
import ExplodeButton from '../ui/pro/ExplodeButton'
import ProBuyBar from '../ui/pro/ProBuyBar'
import ProShowpieces from '../ui/pro/ProShowpieces'
import ShowpieceFrame from '../ui/pro/ShowpieceFrame'
import { showpieceHref, showpieces } from '../ui/pro/showpieces'
import { orderForBrowsing, toCardData } from '../../src/lib/featured'
import { collectionTitles, getCollection, getCollectionNames, getTierCounts } from '../../src/lib/content'
import { getIosPieces, iosTypeLabels } from '../../src/lib/ios-registry'
import { formatPrice, pricing } from '../../src/lib/pricing'

export const metadata = {
  title: 'Tessera UI Pro',
  description: 'Every Pro component and SwiftUI piece in Tessera UI, running live, with source you keep.',
}

// Shown first under the showpieces: the Pro components that rated highest in
// the quality pass (2026-12-25), then the SwiftUI pieces that lead the
// homepage. Edit these lists to change what a buyer sees before the catalog.
const kitPicks = ['agent-timeline', 'pipeline-flow', 'usage-forecast', 'onboarding-tour', 'team-invite-roster', 'support-inbox']
const iosPicks = ['now-playing-expand', 'share-fan', 'koi', 'parallax-carousel']

// Pro pieces that rated 3 in the same pass: they go last in the catalog.
const catalogLast = [
  'ai-side-panel',
  'auth-split-page',
  'cancel-flow',
  'eval-run-board',
  'knowledge-base-ingest',
  'prompt-studio',
  'response-feedback',
  'undo-toast',
  'course-landing',
  'studio-landing',
  'waitlist-landing',
]

const pick = (items, slugs) => slugs.map((slug) => items.find((item) => item.slug === slug)).filter(Boolean)

// The Pro sales page. Top to bottom: the offer with one showpiece running
// under it, the rest of the showpieces, the best working components and
// SwiftUI pieces, how installing works, the plans, then the whole catalog.
// Counts come from the registry at build time, prices from src/lib/pricing.
export default function ProPage() {
  const collections = getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    components: getCollection(category),
  }))
  const components = orderForBrowsing(collections.flatMap(({ components: items }) => items))
    .map(toCardData)
    .filter((card) => card.pro)
    // Stable sort: the weakest-rated pieces move to the end, the rest keep their order.
    .sort((a, b) => catalogLast.includes(a.slug) - catalogLast.includes(b.slug))
  const tabs = collections
    .map(({ category, title }) => ({ id: category, label: title, count: components.filter((card) => card.category === category).length }))
    .filter((tab) => tab.count > 0)
  const allPieces = getIosPieces()
  const pieces = allPieces.filter((piece) => piece.tier === 'pro')
  const tiers = getTierCounts()
  const counts = { ...tiers, ios: allPieces.length, iosPro: pieces.length, iosFree: allPieces.length - pieces.length }

  const lead = showpieces.find((piece) => piece.lead)
  const kit = pick(components, kitPicks)
  const phones = pick(pieces, iosPicks)
  const lifetime = formatPrice(pricing.lifetime.price)
  const yearly = formatPrice(pricing.yearly.price)

  const steps = [
    ['Pick a piece', 'Every Pro piece has a page with the live example, its props and the code.'],
    ['Run one command', <code key="command">npx tessera-ui@latest add agent-timeline</code>],
    ['Make it yours', 'The React and Tailwind source lands in your project. Edit it, theme it, ship it.'],
  ]

  return (
    <main id="main-content" className="pro-page mx-auto max-w-7xl px-4 pt-6 pb-24 lg:pt-10">
      <header className="pro-hero">
        <div className="pro-hero-copy">
          <p className="pro-hero-chip">Tessera UI Pro · launch price</p>
          <h1>The pieces people stop and play with.</h1>
          <p className="pro-hero-sub">
            {components.length} Pro components and {pieces.length} SwiftUI pieces. One command copies the source into your project, and it stays yours.
          </p>
          <div id="pro-hero-actions" className="pro-hero-actions">
            <BuyLink />
            <a href="#showpieces" className="premium-cta-secondary">
              Try them live
            </a>
          </div>
          <p className="pro-hero-terms">One payment. Every future Pro piece included.</p>
        </div>
        {lead && (
          <figure className="pro-hero-stage">
            <ShowpieceFrame piece={lead} crop />
            <figcaption>
              <span className="pro-hero-live" aria-hidden="true" />
              Live, not a video.
              <ExplodeButton stage=".pro-hero-stage">Explode it</ExplodeButton>
              <Link href={showpieceHref(lead)}>{lead.name}</Link>
            </figcaption>
          </figure>
        )}
      </header>

      <ProShowpieces />

      <section className="mt-16 md:mt-24" aria-labelledby="pro-kit">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 id="pro-kit" className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
              And the screens your product needs
            </h2>
            <p className="mt-2 text-base leading-7 text-gray-600">
              Agent runs, billing, onboarding, team settings. Finished down to the empty states, so you drop them in and move on.
            </p>
          </div>
          <a href="#catalog" className="premium-cta-secondary self-start md:self-auto">
            See all {components.length}
          </a>
        </div>
        <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {kit.map((component) => (
            <ComponentCard key={component.slug} component={component} live tint="brand" />
          ))}
        </ul>
      </section>

      {phones.length > 0 && (
        <section className="mt-16 md:mt-24" aria-labelledby="pro-phones">
          <div className="max-w-2xl">
            <h2 id="pro-phones" className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
              {pieces.length} SwiftUI pieces for the iPhone app
            </h2>
            <p className="mt-2 text-base leading-7 text-gray-600">
              Native animations and screens as single Swift files. Recorded on a real device, not mocked up.
            </p>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {phones.map((piece) => (
              <IosCard key={piece.slug} piece={piece} typeLabel={iosTypeLabels[piece.type]} />
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16 md:mt-24" aria-labelledby="pro-how">
        <h2 id="pro-how" className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
          In your project in a minute
        </h2>
        <ol className="pro-steps">
          {steps.map(([title, body], index) => (
            <li key={title}>
              <span className="pro-step-number">{index + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="plans" className="pricing pro-plans" aria-labelledby="pro-plans-title">
        <div className="pro-plans-head">
          <h2 id="pro-plans-title">Own every Pro piece.</h2>
          <p>
            {lifetime} once, or {yearly} a year. Both include all {components.length} components and {pieces.length} SwiftUI pieces.
          </p>
        </div>
        <PricingCards counts={counts} />
        <div className="pr-faq pro-faq">
          <details>
            <summary>Do I keep the source?</summary>
            <p>Yes. The CLI copies the React and Tailwind source into your project. It is your code to edit and ship, and it stays yours if you cancel.</p>
          </details>
          <details>
            <summary>Does the CLI work with Pro?</summary>
            <p>
              Yes. <code>npx tessera-ui@latest add &lt;id&gt;</code> installs Pro components the same way as free ones, and <code>tessera-ui theme</code> maps them
              to your tokens.
            </p>
          </details>
          <details>
            <summary>What do I get later?</summary>
            <p>Lifetime includes every Pro piece we release from now on. Yearly includes new pieces while your plan is active.</p>
          </details>
          <p className="pro-faq-more">
            <Link href="/pricing">Compare Free and Pro</Link>
          </p>
        </div>
      </section>

      <section id="catalog" className="mt-16 scroll-mt-24 md:mt-24" aria-labelledby="pro-web">
        <h2 id="pro-web" className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
          Everything in Pro
        </h2>
        <p className="mt-2 text-base leading-7 text-gray-600">All {components.length} Pro components. Open any one to see it live.</p>
        <div className="mt-6">
          <BrowseGrid components={components} tabs={tabs} tint="brand" initial={12} />
        </div>
      </section>
      <section className="mt-16" aria-labelledby="pro-swift">
        <h2 id="pro-swift" className="text-xl font-medium tracking-tight text-gray-950">
          All {pieces.length} Pro SwiftUI pieces
        </h2>
        <div className="mt-4">
          <IosGrid pieces={pieces} typeLabels={iosTypeLabels} initial={8} />
        </div>
      </section>

      <ProBuyBar summary={`${components.length} components, ${pieces.length} SwiftUI pieces`} />
    </main>
  )
}
