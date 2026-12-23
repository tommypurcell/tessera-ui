import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { getExampleSites } from '../../src/data/example-sites'
import BaseHero from '../ui/BaseHero'

export const metadata = {
  title: 'Example Websites',
  description:
    'A portfolio of example websites built with the Tessera UI component library by agents.',
}

export default function ExampleSitesPage() {
  const sites = getExampleSites()

  return (
    <>
      <BaseHero
        title="Example Websites"
        description="This is a portfolio of example websites built with our UI component library by agents."
      />
      <main id="main-content" className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {sites.map((site) => (
            <Link
              key={site.slug}
              href={site.route}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:border-gray-300 hover:shadow-lg hover:shadow-gray-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {site.thumbnail ? (
                <div className="aspect-[16/10] overflow-hidden border-b border-gray-200 bg-gray-100">
                  <img
                    src={site.thumbnail.light}
                    alt=""
                    width="960"
                    height="600"
                    loading="lazy"
                    className="size-full object-cover object-top transition duration-300 group-hover:scale-[1.02] dark:hidden"
                  />
                  <img
                    src={site.thumbnail.dark}
                    alt=""
                    width="960"
                    height="600"
                    loading="lazy"
                    className="hidden size-full object-cover object-top transition duration-300 group-hover:scale-[1.02] dark:block"
                  />
                </div>
              ) : null}
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-medium text-gray-950">{site.title}</h2>
                  <ArrowRight className="size-4 shrink-0 text-gray-400 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" />
                </div>
                <p className="mt-0.5 text-sm text-gray-500">{site.category}</p>
                <p className="mt-3 text-sm leading-6 text-gray-600">{site.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  )
}
