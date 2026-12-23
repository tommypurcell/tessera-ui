import Link from 'next/link'
import { Plus } from 'lucide-react'

import { collectionTitles, getCollection, getCollectionNames } from '../src/lib/content'
import { featuredComponents, heroMosaic, hiddenFromHomepage, orderForBrowsing, toCardData } from '../src/lib/featured'
import { SEO_DESCRIPTION_SITE, SEO_TITLE_SITE } from '../src/constants/seo'
import CopyCommand from './ui/CopyCommand'
import LibraryExplorer from './ui/LibraryExplorer'
import MosaicHero from './ui/MosaicHero'

export const metadata = {
  title: { absolute: `${SEO_TITLE_SITE} | Tessera UI` },
  description: SEO_DESCRIPTION_SITE,
  openGraph: { title: `${SEO_TITLE_SITE} | Tessera UI`, description: SEO_DESCRIPTION_SITE },
}

const questions = [
  {
    question: 'How do I add a component?',
    answer: 'Run the add command shown on its page, or copy the HTML, JSX or TSX from the Code tab. The files land in components/ui and are yours to edit.',
  },
  {
    question: 'Can my AI tool use Tessera?',
    answer: 'Yes. Every component page has a Markdown version, there is an llms.txt index and a SKILL.md, and the CLI can search and describe components as JSON.',
  },
  {
    question: 'Does it work in dark mode?',
    answer: 'Most components ship a matching dark variant. The page shows the light or dark version to match your theme.',
  },
  {
    question: 'Do I need React?',
    answer: 'No. Every component is plain HTML with Tailwind classes. React JSX and TSX versions with typed props are there when you want them.',
  },
  {
    question: 'Is it free?',
    answer: 'Yes. Tessera UI is open source under the MIT license, built from HyperUI as a starting point.',
  },
]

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
  const collections = getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    items: getCollection(category),
  }))
  const total = collections.reduce((sum, { items }) => sum + items.length, 0)
  const byPath = new Map(collections.flatMap(({ items }) => items.map((item) => [`${item.category}/${item.slug}`, item])))
  // The hero already shows the mosaic picks, so the Featured tab leads with the rest.
  const inMosaic = new Set(heroMosaic.flat().map(({ path }) => path))
  const featured = [...featuredComponents]
    .sort((a, b) => Number(inMosaic.has(a)) - Number(inMosaic.has(b)))
    .map((path) => byPath.get(path))
    .filter(Boolean)
  const mosaic = heroMosaic.map((column) =>
    column
      .map(({ path, width, height, mobile }) => {
        const item = byPath.get(path)
        if (!item) {
          return null
        }
        const card = toCardData(item)
        // Tile height / width: content scaled to 92% of the width, plus the
        // 4% inset above and below.
        const ratio = 0.92 * (height / width) + 0.08
        const mobileRatio = mobile ? 0.92 * (mobile / 330) + 0.08 : ratio
        return { ...card, ratio, mobileRatio, mobile: Boolean(mobile), example: card.example && { ...card.example, width } }
      })
      .filter((tile) => tile?.example),
  )
  const tabs = [
    { id: 'featured', label: 'Featured', count: featured.length, href: '/components', linkLabel: 'All components', live: true, components: featured.map(toCardData) },
    ...collections.map(({ category, title, items }) => ({
      id: category,
      label: title,
      count: items.length,
      href: `/components/${category}`,
      linkLabel: `All ${title}`,
      components: orderForBrowsing(items)
        .filter((item) => item.thumbnails && !hiddenFromHomepage.test(item.slug))
        .slice(0, 9)
        .map(toCardData),
    })),
  ]

  return (
    <main id="main-content">
      <MosaicHero total={total} columns={mosaic} />

      <LibraryExplorer tabs={tabs} />

      <section className="mx-auto max-w-7xl px-4 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">Give your agents Tessera</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600">
              The same registry that powers this site gives agents enough context to pick the right component the first time.
            </p>
          </div>
          <a
            href="/SKILL.md"
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950"
          >
            Read SKILL.md
          </a>
        </div>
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
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 border-t border-gray-200 px-4 py-20 md:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-gray-950">Common questions</h2>
          <p className="mt-2 text-sm text-gray-500">Installing, AI tools, dark mode and licensing</p>
          <Link
            href="/blog/faqs"
            className="mt-6 inline-flex rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950"
          >
            Read the FAQ
          </Link>
        </div>
        <div className="divide-y divide-gray-200 border-y border-gray-200">
          {questions.map(({ question, answer }, index) => (
            <details key={question} open={index === 0} className="group py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-gray-950">
                {question}
                <Plus className="size-4 shrink-0 text-gray-400 transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-600">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[20px] border border-gray-200 bg-gray-50 px-6 py-10 md:flex-row md:items-center md:px-10">
          <div>
            <h2 className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">Add your first component</h2>
            <p className="mt-2 max-w-md text-base leading-7 text-gray-600">
              Try it on its page, then add it to your project with one command.
            </p>
          </div>
          <CopyCommand command="npx tessera-ui@latest init" className="max-sm:w-full" />
        </div>
      </section>
    </main>
  )
}
