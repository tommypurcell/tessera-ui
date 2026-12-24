import Link from 'next/link'
import { Plus } from 'lucide-react'

import CopyCommand from './CopyCommand'
import LibraryExplorer from './LibraryExplorer'

const questions = [
  {
    question: 'How do I add a component?',
    answer:
      'Run the add command shown on its page, or copy the HTML, JSX or TSX from the Code tab. The files land in components/ui and are yours to edit.',
  },
  {
    question: 'Can my AI tool use Tessera?',
    answer:
      'Yes. Every component page has a Markdown version, there is an llms.txt index and a SKILL.md, and the CLI can search and describe components as JSON.',
  },
  {
    question: 'Does it work in dark mode?',
    answer:
      'Most components ship a matching dark variant. The page shows the light or dark version to match your theme.',
  },
  {
    question: 'Do I need React?',
    answer:
      'No. Every component is plain HTML with Tailwind classes. React JSX and TSX versions with typed props are there when you want them.',
  },
  {
    question: 'Is it free?',
    answer:
      'Yes. Tessera UI is open source under the MIT license, built from HyperUI as a starting point.',
  },
]

// Everything on the homepage below the hero. `agentSection` (the coding-agent
// cards, built in app/page.jsx) sits between the library and the FAQ.
export default function HomeSections({ tabs, iosTypeLabels, agentSection = null }) {
  return (
    <>
      <LibraryExplorer tabs={tabs} iosTypeLabels={iosTypeLabels} />

      {agentSection}

      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 border-t border-gray-200 px-4 py-20 md:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-2xl font-medium tracking-tight text-gray-950">Common questions</h2>
          <p className="mt-2 text-sm text-gray-500">
            Installing, AI tools, dark mode and licensing
          </p>
          <Link
            href="/blog/faqs"
            className="mt-6 inline-flex rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950"
          >
            Read the FAQ
          </Link>
        </div>
        <div className="divide-y divide-gray-200 border-y border-gray-200">
          {questions.map(({ question, answer }, index) => (
            <details
              key={question}
              open={index === 0}
              className="group py-4 [&_summary::-webkit-details-marker]:hidden"
            >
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
            <h2 className="text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
              Add your first component
            </h2>
            <p className="mt-2 max-w-md text-base leading-7 text-gray-600">
              Try it on its page, then add it to your project with one command.
            </p>
          </div>
          <CopyCommand command="npx tessera-ui@latest init" className="max-sm:w-full" />
        </div>
      </section>
    </>
  )
}
