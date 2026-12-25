import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { getExampleSites } from '../../src/data/example-sites'
import BaseHero from '../ui/BaseHero'

export const metadata = {
  title: 'Example Websites',
  description:
    'A portfolio of example websites built with the Tessera UI component library by agents.',
}

// Each card: a 16:10 screenshot of the live example (light or dark to match
// the theme), its name, what it is, and the stack it was built with.
export default function ExampleSitesPage() {
  const sites = getExampleSites()

  return (
    <>
      <BaseHero
        title="Example Websites"
        description="Whole sites an agent assembled from Tessera UI components, with nothing written from scratch. Open one to see it live."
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
                    <h2 className="text-base font-medium text-gray-950">{site.title}</h2>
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
      </main>
    </>
  )
}
