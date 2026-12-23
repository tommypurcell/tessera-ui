import Link from 'next/link'
import { Plus } from 'lucide-react'

import { collectionTitles, getCollection, getCollectionNames } from '../src/lib/content'
import { getIosPieces, iosTypeLabels } from '../src/lib/ios-registry'
import { featuredComponents, hiddenFromHomepage, orderForBrowsing, toCardData } from '../src/lib/featured'
import { SEO_DESCRIPTION_SITE, SEO_TITLE_SITE } from '../src/constants/seo'
import CopyCommand from './ui/CopyCommand'
import LibraryExplorer from './ui/LibraryExplorer'

export const metadata = { title: SEO_TITLE_SITE, description: SEO_DESCRIPTION_SITE }

// Light card with a soft violet glow, the same in light and dark mode.
function HeroCard({ children, compact }) {
  return (
    <div
      className={`theme-fixed relative mx-auto max-w-[96rem] overflow-hidden rounded-[2rem] bg-[#f7f8fb] px-6 text-center ${compact ? 'py-20' : 'py-24 md:py-36'}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-40 mx-auto h-72 max-w-5xl rounded-[100%] bg-[radial-gradient(closest-side,rgba(124,92,255,0.45),rgba(96,140,255,0.25),transparent)] blur-2xl"
      />
      <div className="relative">{children}</div>
    </div>
  )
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
  const featured = featuredComponents.map((path) => byPath.get(path)).filter(Boolean)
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
  const iosPieces = getIosPieces()
  if (iosPieces.length > 0) {
    tabs.push({ id: 'ios', label: 'iOS', count: iosPieces.length, href: '/ios', linkLabel: 'All iOS', ios: iosPieces })
  }

  return (
    <main id="main-content">
      <section className="px-4 pt-4">
        <HeroCard>
          <h1 className="mx-auto max-w-4xl text-[2.75rem] leading-[1.05] font-normal tracking-[-0.055em] text-balance text-[#111113] md:text-7xl">
            The UI library your coding agents can build with
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-[#5f6368]">
            {total} Tailwind CSS components with metadata agents can read. Add them with the CLI, or copy the code.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href="/components"
              className="inline-flex items-center rounded-xl bg-[#111113] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#2a2a2d]"
            >
              Explore components
            </Link>
            <Link
              href="/example-sites"
              className="inline-flex items-center rounded-xl border border-[#e3e4e8] bg-white px-5 py-2.5 text-sm font-medium text-[#111113] shadow-sm transition-colors hover:bg-[#f3f4f6]"
            >
              See example websites
            </Link>
          </div>
          <p className="mt-6 text-sm text-[#80868b]">Free and open source · MIT licensed</p>
        </HeroCard>
      </section>

      <LibraryExplorer tabs={tabs} iosTypeLabels={iosTypeLabels} />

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
          <h2 className="text-2xl font-medium tracking-tight text-gray-950">Good questions</h2>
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

      <section className="px-4 pb-8">
        <HeroCard compact>
          <h2 className="text-3xl font-normal tracking-[-0.04em] text-[#111113] md:text-5xl">Start with one component</h2>
          <p className="mx-auto mt-4 max-w-md text-base leading-7 text-[#5f6368]">
            Try it on its page, then add it to your project with one command.
          </p>
          <div className="mt-7 flex justify-center">
            <CopyCommand command="npx tessera-ui@latest init" />
          </div>
        </HeroCard>
      </section>
    </main>
  )
}
