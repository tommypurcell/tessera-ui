import Link from 'next/link'

import '../ui/home/home.css'

import BrowseGrid from '../components/BrowseGrid'
import IosGrid from '../ui/IosGrid'
import { orderForBrowsing, toCardData } from '../../src/lib/featured'
import { collectionTitles, getCollection, getCollectionNames } from '../../src/lib/content'
import { getIosPieces, iosTypeLabels } from '../../src/lib/ios-registry'
import { checkoutReady } from '../../src/lib/pricing'

export const metadata = {
  title: 'Premium library',
  description: 'Every Pro component and SwiftUI piece in Tessera UI, with source you keep.',
}

// The premium library: every Pro web component and Pro SwiftUI piece in one
// place, with the pricing link. Counts come from the registry at build time.
export default function ProPage() {
  const collections = getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    components: getCollection(category),
  }))
  const components = orderForBrowsing(collections.flatMap(({ components: items }) => items))
    .map(toCardData)
    .filter((card) => card.pro)
  const tabs = collections
    .map(({ category, title }) => ({ id: category, label: title, count: components.filter((card) => card.category === category).length }))
    .filter((tab) => tab.count > 0)
  const pieces = getIosPieces().filter((piece) => piece.tier === 'pro')

  return (
    <main id="main-content" className="mx-auto max-w-7xl px-4 py-12">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">The premium library</h1>
          <p className="mt-3 text-base leading-7 text-gray-600">
            {components.length} Pro components and {pieces.length} SwiftUI pieces. Each one installs with the same CLI as the free library and the source is yours to edit.
            {!checkoutReady && ' Free while Pro is in preview.'}
          </p>
        </div>
        <Link href="/pricing" className="premium-cta self-start md:self-auto">
          Get Pro
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4">
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
      <section className="mt-10" aria-labelledby="pro-web">
        <h2 id="pro-web" className="text-xl font-medium tracking-tight text-gray-950">Pro components</h2>
        <div className="mt-4">
          <BrowseGrid components={components} tabs={tabs} tint="brand" />
        </div>
      </section>
      <section className="mt-16" aria-labelledby="pro-swift">
        <h2 id="pro-swift" className="text-xl font-medium tracking-tight text-gray-950">Pro SwiftUI pieces</h2>
        <div className="mt-4">
          <IosGrid pieces={pieces} typeLabels={iosTypeLabels} />
        </div>
      </section>
    </main>
  )
}
