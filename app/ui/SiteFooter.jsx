import Link from 'next/link'

import { getCollection, getCollectionNames } from '../../src/lib/content'
import { getIosPieces } from '../../src/lib/ios-registry'

const columns = [
  {
    title: 'Library',
    links: [
      ['Components', '/components'],
      ['SwiftUI', '/ios'],
      ['Docs', '/docs'],
      ['Example websites', '/example-sites'],
      ['Tools', '/tools'],
      ['Pricing', '/pricing'],
      ['Blog', '/blog'],
      ['FAQ', '/blog/faqs'],
    ],
  },
  {
    title: 'AI',
    links: [
      ['Agent map', '/docs/agents'],
      ['SKILL.md', '/SKILL.md'],
      ['llms.txt', '/llms.txt'],
      ['llms-full.txt', '/llms-full.txt'],
    ],
  },
  {
    title: 'Project',
    links: [
      ['GitHub', 'https://github.com/tommypurcell/tessera-ui'],
      ['npm', 'https://www.npmjs.com/package/tessera-ui'],
      ['Contact', '/contact'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Terms', '/terms'],
      ['Privacy', '/privacy'],
      ['Refunds', '/refunds'],
      ['License', '/license'],
    ],
  },
]

export default function SiteFooter() {
  const componentCount = getCollectionNames().reduce((sum, category) => sum + getCollection(category).length, 0)
  const iosCount = getIosPieces().length
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-gray-200">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-4 pt-14 pb-10 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2 font-medium text-gray-950">
            <img src="/logo-mark.svg" alt="" width="24" height="24" className="size-6" />
            Tessera UI
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-gray-500">
            Tailwind CSS components with docs your coding agents can read.
          </p>
          <p className="mt-2 text-sm text-gray-400 tabular-nums">
            {componentCount} components · {iosCount} SwiftUI
          </p>
        </div>
        {columns.map(({ title, links }) => (
          <div key={title}>
            <h2 className="text-sm text-gray-400">{title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {links.map(([label, href]) => (
                <li key={href}>
                  <a href={href} className="text-gray-600 transition-colors hover:text-gray-950">{label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <img
        src="/logo-mark.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none mx-auto -mb-10 block size-[180px] opacity-[0.07] dark:opacity-[0.11]"
      />
      <div className="relative border-t border-gray-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-gray-500">
          <p>© 2026 Tessera UI · MIT license</p>
          <p>Open-source UI components for people and coding agents.</p>
        </div>
      </div>
    </footer>
  )
}
