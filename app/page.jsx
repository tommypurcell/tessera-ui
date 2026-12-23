import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { collectionTitles, getCollection, getCollectionNames } from '../src/lib/content'
import { SEO_DESCRIPTION_SITE, SEO_TITLE_SITE } from '../src/constants/seo'
import CopyCommand from './ui/CopyCommand'
import LibraryExplorer from './ui/LibraryExplorer'

export const metadata = { title: SEO_TITLE_SITE, description: SEO_DESCRIPTION_SITE }

const agentFeatures = [
  {
    title: 'Search by intent',
    description: 'Agents search the registry by what they need, not by guessing class names.',
    code: 'npx tessera-ui search "pricing table"',
  },
  {
    title: 'Read the rules first',
    description: 'Every component says when to use it, when not to, and what to keep accessible.',
    code: 'npx tessera-ui info marketing-pricing --json',
  },
  {
    title: 'Install the source',
    description: 'Copy-and-own files land in your project. Nothing to keep in sync.',
    code: 'npx tessera-ui add application-buttons',
  },
  {
    title: 'Give your agent the skill',
    description: 'SKILL.md and llms.txt teach Claude, Cursor or Codex how to use the library.',
    code: 'curl https://www.tessera-ui.com/llms.txt',
  },
]

export default function HomePage() {
  const collections = getCollectionNames().map((category) => {
    const items = getCollection(category)
    return {
      category,
      title: collectionTitles[category] ?? category,
      count: items.length,
      components: items
        .filter((item) => item.thumbnails)
        .slice(0, 6)
        .map(({ slug, title, description, components, thumbnails, updated }) => ({
          slug,
          category,
          title,
          description,
          thumbnails,
          updated,
          components: components.map(({ title: variantTitle }) => ({ title: variantTitle })),
        })),
    }
  })
  const total = collections.reduce((sum, { count }) => sum + count, 0)

  return (
    <main id="main-content">
      <section className="px-4 pt-6">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-gray-200 bg-gray-50 px-6 py-20 text-center md:py-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-32 mx-auto h-64 max-w-4xl rounded-full bg-violet-400/30 blur-3xl dark:bg-violet-500/20"
          />
          <div className="relative">
            <p className="text-sm font-medium text-gray-500">Open-source component registry</p>
            <h1 className="mx-auto mt-5 max-w-4xl text-5xl font-normal tracking-tight text-balance text-gray-950 md:text-7xl">
              The UI library your coding agents can build with
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-gray-600">
              {total} Tailwind CSS components with metadata agents can read. Install one with a command, or copy the code.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/components"
                className="inline-flex items-center gap-2 rounded-xl bg-gray-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800 dark:!bg-gray-100 dark:!text-gray-950 dark:hover:!bg-white"
              >
                Explore components
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/example-sites"
                className="inline-flex items-center rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-950 transition-colors hover:bg-gray-100"
              >
                See example websites
              </Link>
            </div>
            <div className="mt-8 flex justify-center">
              <CopyCommand command="npx tessera-ui@latest init" />
            </div>
          </div>
        </div>
      </section>

      <LibraryExplorer collections={collections} />

      <section className="mx-auto max-w-7xl px-4 pb-24">
        <h2 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">Built for coding agents</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600">
          The same registry that powers this site gives agents enough context to pick the right component the first time.
        </p>
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {agentFeatures.map(({ title, description, code }) => (
            <li key={title} className="rounded-2xl border border-gray-200 bg-white p-6">
              <h3 className="font-medium text-gray-950">{title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-gray-600">{description}</p>
              <pre className="mt-5 overflow-x-auto rounded-xl bg-gray-950 px-4 py-3 font-mono text-[13px] text-gray-100 dark:!bg-black/40">
                <code>
                  <span className="text-gray-500 select-none">$ </span>
                  {code}
                </code>
              </pre>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
