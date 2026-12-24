import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { getTools } from '../../src/lib/content'
import { SEO_DESCRIPTION_TOOLS, SEO_TITLE_TOOLS } from '../../src/constants/seo'
import BaseHero from '../ui/BaseHero'

export const metadata = { title: SEO_TITLE_TOOLS, description: SEO_DESCRIPTION_TOOLS, alternates: { canonical: '/tools' } }

// Real tools get a card; planned ones are one muted line under them.
export default function ToolsPage() {
  const tools = getTools()
  const ready = tools.filter((tool) => tool.href && tool.status !== 'coming-soon')
  const coming = tools
    .filter((tool) => !ready.includes(tool))
    .map((tool) => tool.title)
    .sort((a, b) => a.localeCompare(b))

  return (
    <>
      <BaseHero title="Tools" description="Browser-based tools for generating, checking, and adapting reusable Tailwind CSS components." />
      <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-10">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ready.map((tool) => (
            <li key={tool.id}>
              <Link
                href={tool.href}
                className="group flex h-full flex-col rounded-xl border border-gray-200 bg-white p-6 transition-colors hover:border-gray-300"
              >
                <span className="inline-flex self-start rounded-full border border-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">
                  Beta
                </span>
                <h2 className="mt-4 text-xl font-medium tracking-tight text-gray-950">{tool.title}</h2>
                <p className="mt-2 max-w-prose text-sm leading-6 text-gray-600">{tool.description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-gray-950">
                  Open tool
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {coming.length > 0 && <p className="mt-6 text-sm text-gray-500">Coming soon: {coming.join(', ')}</p>}
      </main>
    </>
  )
}
