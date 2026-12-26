import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import '../ui/home/home.css'

import { getExampleSites } from '../../src/data/example-sites'
import { getTierCounts } from '../../src/lib/content'
import { formatPrice, pricing } from '../../src/lib/pricing'
import BaseHero from '../ui/BaseHero'

export const metadata = {
  title: 'Example Websites',
  description: 'Whole websites built from Tessera UI components: landing pages and app workspaces you can open, use and take the code from.',
}

// Each card: a 16:10 screenshot of the live example (light or dark to match
// the theme), its name, a Pro tag where it is a Pro template, what it is, and
// what it was built with. Under the grid, the way to Pro.
export default function ExampleSitesPage() {
  const sites = getExampleSites()
  const { pro } = getTierCounts()

  return (
    <>
      <BaseHero
        title="Example Websites"
        description={`${sites.length} whole websites built from Tessera UI components, with nothing written from scratch. Open one, click around, take the code.`}
      />
      <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-12">
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {sites.map((site) => (
            <li key={site.slug} className="min-w-0">
              <Link
                href={site.route}
                className="group block overflow-hidden rounded-2xl border border-gray-300 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-gray-400 hover:shadow-[0_12px_32px_-16px_rgb(0_0_0/0.25)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:hover:border-[#5a5a60]"
              >
                <div className="relative aspect-[16/10] overflow-hidden border-b border-gray-200 bg-gray-100">
                  <img
                    src={site.thumbnail.light}
                    alt={`${site.title} example website`}
                    loading="lazy"
                    className="size-full object-cover object-top dark:hidden"
                  />
                  <img
                    src={site.thumbnail.dark}
                    alt={`${site.title} example website`}
                    loading="lazy"
                    className="hidden size-full object-cover object-top dark:block"
                  />
                </div>
                <div className="flex items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <h2 className="flex items-center gap-2 text-base font-medium text-gray-950">
                      {site.title}
                      {site.pro && (
                        <span className="rounded-full border border-violet-600/60 px-1.5 text-[10.5px] leading-4 font-medium text-violet-600 dark:border-violet-400/60 dark:text-violet-400">
                          Pro
                        </span>
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">{site.category}</p>
                    <p className="mt-3 text-xs text-gray-500">{site.stack}</p>
                  </div>
                  <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-sm font-medium text-gray-700 group-hover:text-gray-950">
                    View live
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <section className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-gray-300 bg-white p-6 md:flex-row md:items-center md:p-8" aria-labelledby="sites-pro">
          <div className="max-w-2xl">
            <h2 id="sites-pro" className="text-xl font-medium tracking-tight text-gray-950 md:text-2xl">
              Build yours from the same pieces
            </h2>
            <p className="mt-2 text-base leading-7 text-gray-600">
              The sites tagged Pro are templates you get with Tessera UI Pro, along with all {pro} Pro components. One payment, and the source is yours.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link href="/pro" className="premium-cta">
              Get Pro · {formatPrice(pricing.lifetime.price)} once
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/components" className="premium-cta-secondary">
              Browse the free library
            </Link>
          </div>
        </section>
      </main>
    </>
  )
}
