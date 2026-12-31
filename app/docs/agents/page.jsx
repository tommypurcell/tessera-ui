import { ArrowUpRight } from 'lucide-react'

import { getSectionsWithCounts } from '../../../src/lib/content'
import { getIosPieces } from '../../../src/lib/ios-registry'
import BaseHero from '../../ui/BaseHero'

export const metadata = {
  title: 'Agent map',
  description: 'How a coding agent finds the right Tessera UI component: a three-layer map from /llms.txt down to one component contract.',
  alternates: { canonical: '/docs/agents' },
}

// The three layers of the agent map (scripts/agent-context.mjs writes the files).
const LAYERS = [
  {
    label: 'Layer 0',
    path: '/llms.txt',
    title: 'The map',
    body: 'What Tessera is, every section with a "go here when" line, and the install commands. An agent reads this first.',
  },
  {
    label: 'Layer 1',
    path: '/context/charts.md',
    title: 'A section',
    body: 'One line per component in that section: its id, what it is, Free or Pro, and when to use it.',
  },
  {
    label: 'Layer 2',
    path: '/context/ai-and-agents/application-agent-swarm.md',
    title: 'A component contract',
    body: 'Everything needed to install one component: the command, variants, use and avoid when, props, dependencies, accessibility.',
  },
]

export default function AgentMapPage() {
  const sections = getSectionsWithCounts()
  const iosPieceCount = getIosPieces().length

  return (
    <>
      <BaseHero
        title="Agent map"
        description="A coding agent should not read 600 components to pick one. Tessera gives it a map in three layers, so it reads only as deep as the task needs."
      />
      <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-10">
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {LAYERS.map(({ label, path, title, body }) => (
            <li key={label} className="flex flex-col rounded-xl border border-gray-200 bg-white p-6">
              <span className="text-xs font-medium text-gray-500">{label}</span>
              <h2 className="mt-2 text-xl font-medium tracking-tight text-gray-950">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-gray-600">{body}</p>
              <a
                href={path}
                className="mt-5 inline-flex items-center gap-1.5 self-start font-mono text-sm text-gray-950 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-950"
              >
                {path}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>

        <section className="mt-14" aria-labelledby="agent-map-sections">
          <h2 id="agent-map-sections" className="text-2xl font-medium tracking-tight text-gray-950">
            Sections
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
            Every component belongs to exactly one section. Each card opens that section&apos;s map.
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map(({ id, title, goHereWhen, componentCount }) => (
              <li key={id}>
                <a
                  href={`/context/${id}.md`}
                  className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-gray-300"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-medium text-gray-950">{title}</span>
                    <span className="text-sm tabular-nums text-gray-500">{componentCount}</span>
                  </span>
                  <span className="mt-2 text-sm leading-6 text-gray-600">{goHereWhen}</span>
                </a>
              </li>
            ))}
            <li>
              <a
                href="/llms-ios.txt"
                className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-gray-300"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-medium text-gray-950">SwiftUI (iOS)</span>
                  <span className="text-sm tabular-nums text-gray-500">{iosPieceCount}</span>
                </span>
                <span className="mt-2 text-sm leading-6 text-gray-600">
                  You are building an iPhone app in SwiftUI: animations, components and screens with Swift source.
                </span>
              </a>
            </li>
          </ul>
        </section>

        <section className="mt-14 max-w-3xl" aria-labelledby="agent-map-cli">
          <h2 id="agent-map-cli" className="text-2xl font-medium tracking-tight text-gray-950">
            From the terminal
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">The CLI reads the same sections.</p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-sm leading-6 text-gray-800">
            {[
              'npx tessera-ui@latest list --section charts',
              'npx tessera-ui@latest search "date range" --section form-inputs',
              'npx tessera-ui@latest add application-date-range-picker --yes',
            ].join('\n')}
          </pre>
          <p className="mt-4 text-sm leading-6 text-gray-600">
            Projects that use the shadcn CLI can add the free components from the shadcn registry at{' '}
            <a href="/r/registry.json" className="font-medium text-gray-950 underline">
              /r/registry.json
            </a>
            :
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-sm leading-6 text-gray-800">
            {'npx shadcn@latest add https://www.tessera-ui.com/r/accordions.json'}
          </pre>
        </section>
      </main>
    </>
  )
}
