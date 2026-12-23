'use client'

import { Fragment, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'
import { Callout, type CalloutTone } from '../../../building-blocks/callouts/tsx/Callout'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type DocsSiteWorkspaceProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Replaces the component's default content while preserving its outer container. */
  children?: ReactNode
  /** Transforms the default content without copying the component's internal markup. */
  renderContent?: (defaultContent: ReactNode) => ReactNode
  /** Renders immediately before the main content. */
  before?: ReactNode
  /** Renders immediately after the main content. */
  after?: ReactNode
  /** Selects an application state. The default state preserves the original component UI. */
  state?: TesseraComponentState
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  errorContent?: ReactNode
}

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('`') && part.endsWith('`') ? (
          <code
            key={index}
            className="rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[0.85em] text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}

type DocPage =
  | 'introduction'
  | 'installation'
  | 'configuration'
  | 'components'
  | 'theming'
  | 'cli'
  | 'api-reference'
  | 'faq'

const navGroups: Array<{
  label: string
  icon: 'rocket' | 'book' | 'code'
  pages: Array<{ id: DocPage; label: string }>
}> = [
  {
    label: 'Getting started',
    icon: 'rocket',
    pages: [
      { id: 'introduction', label: 'Introduction' },
      { id: 'installation', label: 'Installation' },
      { id: 'configuration', label: 'Configuration' },
    ],
  },
  {
    label: 'Guides',
    icon: 'book',
    pages: [
      { id: 'components', label: 'Using components' },
      { id: 'theming', label: 'Theming' },
      { id: 'cli', label: 'CLI reference' },
    ],
  },
  {
    label: 'Reference',
    icon: 'code',
    pages: [
      { id: 'api-reference', label: 'API reference' },
      { id: 'faq', label: 'FAQ' },
    ],
  },
]

function NavGroupIcon({ icon }: { icon: 'rocket' | 'book' | 'code' }) {
  if (icon === 'rocket') {
    return (
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="1.75"
        stroke="currentColor"
        className="size-3.5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.63 8.72m5.96 5.65a14.98 14.98 0 01-5.96-5.65m0 0a14.98 14.98 0 00-5.85 2.58M9.63 8.72L5.7 4.79m4.83 15.16A6 6 0 015.7 12.87v4.79"
        />
      </svg>
    )
  }
  if (icon === 'book') {
    return (
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="1.75"
        stroke="currentColor"
        className="size-3.5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
        />
      </svg>
    )
  }
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.75"
      stroke="currentColor"
      className="size-3.5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"
      />
    </svg>
  )
}

type DocSection = {
  id: string
  heading: string
  body: string[]
  command?: { prompt: string; output?: string[] }
  callout?: { tone: CalloutTone; title: string; body: string }
  steps?: Array<{ title: string; body: string }>
  table?: { columns: string[]; rows: string[][] }
}

const pageContent: Record<
  DocPage,
  {
    eyebrow: string
    title: string
    summary: string
    sections: DocSection[]
  }
> = {
  introduction: {
    eyebrow: 'Getting started',
    title: 'Introduction',
    summary:
      'A searchable component registry with structured metadata for humans and coding agents.',
    sections: [
      {
        id: 'what-you-get',
        heading: 'What you get',
        body: [
          'Every component ships as plain HTML and Tailwind classes, with a matching `.tsx` file you copy directly into your project. There is no runtime package to install and no dependency to keep in sync.',
        ],
        table: {
          columns: ['File', 'What it is'],
          rows: [
            [
              '1.html',
              'A standalone preview: plain HTML and Tailwind classes, works anywhere Tailwind runs',
            ],
            [
              'PricingVariant1.tsx',
              'The same markup as a typed React component with content slots and states',
            ],
            [
              'registry.json',
              'Metadata: when to use it, when to avoid it, accessibility notes, related components',
            ],
          ],
        },
      },
      {
        id: 'structured-metadata',
        heading: 'Structured metadata',
        body: [
          'Each component also carries structured metadata — when to use it, when to avoid it, accessibility notes, and related components — so an agent reading the registry can make the same decisions a designer would.',
        ],
        callout: {
          tone: 'note',
          title: 'Built for agents and humans.',
          body: 'The same registry.json that documents a component for a person also gives a coding agent enough context to use it correctly on the first try.',
        },
      },
      {
        id: 'quickstart',
        heading: 'Quickstart',
        body: ['Most people are copying their first component in under a minute.'],
        steps: [
          {
            title: 'Install the CLI',
            body: 'Run it once with your package manager — nothing to configure first.',
          },
          {
            title: 'Find a component',
            body: 'Browse by category or search by name, then open the variant you want.',
          },
          {
            title: 'Copy it in',
            body: 'Add it with the CLI, or copy the HTML or TSX straight from the code panel.',
          },
        ],
        command: {
          prompt: 'pnpm dlx tessera-ui add pricing',
          output: [
            'Fetching marketing/pricing...',
            'Added 4 variants to src/components/pricing/',
            'Done in 0.7s',
          ],
        },
      },
    ],
  },
  installation: {
    eyebrow: 'Getting started',
    title: 'Installation',
    summary: 'Add the CLI once, then pull individual components as you need them.',
    sections: [
      {
        id: 'install-the-cli',
        heading: 'Install the CLI',
        body: [
          'Install the CLI globally or run it directly with your package manager. It fetches a component’s HTML and TSX source and drops both files into your project unmodified.',
        ],
        command: {
          prompt: 'pnpm dlx tessera-ui add badges',
          output: [
            'Fetching application/badges...',
            'Added 5 variants to src/components/badges/',
            'Done in 0.6s',
          ],
        },
      },
      {
        id: 'no-lockfile-entry',
        heading: 'No lockfile entry',
        body: [
          'Because nothing is bundled or published as a runtime dependency, there is no version to upgrade later — you own the code the moment it lands in your repo.',
        ],
        callout: {
          tone: 'tip',
          title: 'No lockfile entry.',
          body: 'Components are copied, not installed, so they never show up in your dependency tree or need a major-version migration.',
        },
      },
      {
        id: 'verify-the-install',
        heading: 'Verify the install',
        body: ['Confirm the CLI can see your project before pulling in more components.'],
        command: {
          prompt: 'pnpm dlx tessera-ui list',
          output: [
            '6 categories, 148 components',
            'application, marketing, building-blocks, templates, neobrutalism',
          ],
        },
      },
    ],
  },
  configuration: {
    eyebrow: 'Getting started',
    title: 'Configuration',
    summary: 'Point the CLI at the right source folder and it takes care of the rest.',
    sections: [
      {
        id: 'project-detection',
        heading: 'Project detection',
        body: [
          'The CLI looks for a `src` directory and a `tailwind.config` or Tailwind v4 CSS entry point. If it finds both, it starts working immediately with no separate init command.',
        ],
      },
      {
        id: 'options',
        heading: 'Options',
        body: ['Every command accepts the same three flags.'],
        table: {
          columns: ['Flag', 'Default', 'Description'],
          rows: [
            ['--dir', 'src/components', 'Where copied components are written'],
            ['--category', 'all', 'Limit list or add to one category'],
            ['--dry-run', 'false', 'Print what would change without writing files'],
          ],
        },
        callout: {
          tone: 'note',
          title: 'No config file.',
          body: 'These are command flags, not a persisted config — pass --dir once per command if your components live somewhere other than src/components.',
        },
      },
    ],
  },
  components: {
    eyebrow: 'Guides',
    title: 'Using components',
    summary: 'Browse by category, then copy the variant that matches your layout.',
    sections: [
      {
        id: 'browse-by-category',
        heading: 'Browse by category',
        body: [
          'Components are grouped into Product UI, Marketing, Building Blocks, Templates, and Neobrutalism. Each collection page lists every variant with a live preview, a dark-mode toggle, and a code view.',
        ],
      },
      {
        id: 'copy-a-variant',
        heading: 'Copy a variant',
        body: [
          'Once you find a variant, use the CLI to pull it in, or copy the HTML or TSX directly from the code panel. Both are always kept in sync with the live preview.',
        ],
        callout: {
          tone: 'note',
          title: 'Variants, not options.',
          body: 'Instead of one component with a dozen props, each visual style is its own variant — so the code you copy is exactly what you saw in the preview.',
        },
      },
      {
        id: 'dark-mode-toggle',
        heading: 'Dark mode toggle',
        body: [
          'Every preview has a dark-mode toggle in its top-right corner. If a variant has a matching dark file, the toggle swaps between them instantly so you can check both before copying.',
        ],
      },
    ],
  },
  theming: {
    eyebrow: 'Guides',
    title: 'Theming',
    summary:
      'Every component is plain Tailwind utility classes, so theming is just editing class names.',
    sections: [
      {
        id: 'no-token-layer',
        heading: 'No token layer',
        body: [
          'There is no design-token layer to configure before a component looks right. Colors, spacing, and radii are written directly as Tailwind classes, which means find-and-replace across a copied component is often all a rebrand needs.',
        ],
      },
      {
        id: 'dark-mode',
        heading: 'Dark mode',
        body: [
          'Dark mode uses a single dark: variant convention throughout the registry, so toggling a project into dark mode means wiring up the same class your Tailwind config already understands.',
        ],
        callout: {
          tone: 'warning',
          title: 'One place to change.',
          body: 'If a color needs to change, it changes in the component file you already have open — not in a separate theme object three files away.',
        },
      },
      {
        id: 'brand-colors',
        heading: 'Common brand colors',
        body: [
          'Swap the accent and the gray scale first — most rebrands only need these three colors changed.',
        ],
        table: {
          columns: ['Utility', 'Default', 'Typical replacement'],
          rows: [
            ['bg-blue-600', '#2563eb', 'Your primary brand color'],
            ['text-gray-600', '#525254', 'A neutral body-text gray'],
            ['border-gray-200', '#e5e5e6', 'A soft border matching your palette'],
          ],
        },
      },
    ],
  },
  cli: {
    eyebrow: 'Guides',
    title: 'CLI reference',
    summary: 'A small surface: list, add, and diff.',
    sections: [
      {
        id: 'commands',
        heading: 'Commands',
        body: [
          'The CLI has three commands. list shows every component and category. add copies a component’s HTML and TSX into your project. diff compares a component already in your project against the current registry version, in case an update landed upstream.',
        ],
        command: {
          prompt: 'pnpm dlx tessera-ui list --category marketing',
          output: [
            '22 components in marketing',
            'buttons, cards, ctas, pricing, product-cards, ...',
          ],
        },
      },
      {
        id: 'no-setup-step',
        heading: 'No setup step',
        body: [
          'There is no init step and no config file — the CLI works the moment it is run inside a project with a src directory.',
        ],
        callout: {
          tone: 'tip',
          title: 'Nothing to configure.',
          body: 'There is no init step and no config file — the CLI works the moment it is run inside a project with a src directory.',
        },
      },
      {
        id: 'exit-codes',
        heading: 'Exit codes',
        body: ['Scripts and CI can check the exit code directly instead of parsing output.'],
        table: {
          columns: ['Code', 'Meaning'],
          rows: [
            ['0', 'Command completed with no changes needed'],
            ['1', 'Command failed — bad flag or component not found'],
            ['2', 'Partial success — some components copied, some skipped'],
          ],
        },
      },
    ],
  },
  'api-reference': {
    eyebrow: 'Reference',
    title: 'API reference',
    summary: 'Every registry.json field, in one place.',
    sections: [
      {
        id: 'registry-fields',
        heading: 'registry.json fields',
        body: [
          'Each component ships one `registry.json` describing it. The fields below are the ones an agent or a script is most likely to read.',
        ],
        table: {
          columns: ['Field', 'Type', 'Description'],
          rows: [
            ['name', 'string', 'Unique id, e.g. application-badges'],
            ['useWhen', 'string[]', 'Situations this component fits'],
            ['avoidWhen', 'string[]', 'Situations to reach for something else instead'],
            ['variants', 'Variant[]', 'Each visual style, with its own source paths'],
          ],
        },
      },
      {
        id: 'variant-shape',
        heading: 'Variant shape',
        body: ['Every entry in variants points at the exact HTML and TSX files that back it.'],
        command: {
          prompt: 'cat registry/components/application/badges/registry.json',
          output: [
            '"id": "badges-1"',
            '"appearance": "light"',
            '"source": { "html": "...", "tsx": "..." }',
          ],
        },
      },
    ],
  },
  faq: {
    eyebrow: 'Reference',
    title: 'FAQ',
    summary: 'Short answers to the questions that come up most.',
    sections: [
      {
        id: 'framework-support',
        heading: 'Does this work outside React?',
        body: [
          'Yes. Every component has a plain HTML and Tailwind source file alongside its TSX file, so it works anywhere Tailwind runs — not just in a React or Next.js project.',
        ],
      },
      {
        id: 'updates',
        heading: 'What happens when a component updates upstream?',
        body: [
          'Nothing changes in your project automatically — components are copied, not linked. Run the CLI’s diff command against a component you already copied to see what changed upstream before deciding whether to pull it in.',
        ],
        callout: {
          tone: 'note',
          title: 'You are always on the version you copied.',
          body: 'That is the tradeoff for owning the code outright: no silent updates, but also no surprise breaking changes.',
        },
      },
      {
        id: 'licensing',
        heading: 'Can I use this in a commercial project?',
        body: ['Yes — the registry and every component in it are MIT licensed.'],
      },
    ],
  },
}

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-500'

function TerminalBlock({ prompt, output }: { prompt: string; output?: string[] }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    void navigator.clipboard?.writeText(prompt).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-950 dark:border-gray-800">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 py-1.5 pr-1.5 pl-4">
        <span className="font-mono text-xs text-gray-400">Terminal</span>
        <button
          type="button"
          onClick={copy}
          className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-gray-400 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
        >
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.75"
            stroke="currentColor"
            className="size-3.5"
          >
            {copied ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75"
              />
            )}
          </svg>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="space-y-1 overflow-x-auto p-4 font-mono text-[13px] leading-6">
        <p className="flex gap-3 whitespace-nowrap text-gray-100">
          <span aria-hidden="true" className="text-gray-500 select-none">
            $
          </span>
          <span>{prompt}</span>
        </p>
        {output?.map((line) => (
          <p key={line} className="pl-6 whitespace-nowrap text-gray-400">
            {line}
          </p>
        ))}
      </div>
    </div>
  )
}

function BrandMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
      <rect x="2" y="2" width="9" height="9" rx="2.5" className="fill-gray-950 dark:fill-white" />
      <rect
        x="13"
        y="2"
        width="9"
        height="9"
        rx="2.5"
        className="fill-blue-600 dark:fill-blue-500"
      />
      <rect
        x="2"
        y="13"
        width="9"
        height="9"
        rx="2.5"
        className="fill-gray-300 dark:fill-gray-600"
      />
      <rect x="13" y="13" width="9" height="9" rx="2.5" className="fill-gray-950 dark:fill-white" />
    </svg>
  )
}

export function DocsSiteWorkspace({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  ...props
}: DocsSiteWorkspaceProps) {
  const [activePage, setActivePage] = useState<DocPage>('introduction')
  const [activeSection, setActiveSection] = useState<string | null>(
    pageContent.introduction.sections[0]?.id ?? null,
  )
  const [isNavOpen, setIsNavOpen] = useState(false)
  const [isOutlineOpen, setIsOutlineOpen] = useState(false)
  const [feedback, setFeedback] = useState<'yes' | 'no' | null>(null)
  const allPages = useMemo(() => navGroups.flatMap((group) => group.pages), [])
  const active = pageContent[activePage]
  const pageIndex = allPages.findIndex((page) => page.id === activePage)
  const previous = allPages[pageIndex - 1]
  const next = allPages[pageIndex + 1]

  function goToPage(pageId: DocPage) {
    setActivePage(pageId)
    setActiveSection(pageContent[pageId].sections[0]?.id ?? null)
    setIsNavOpen(false)
    setFeedback(null)
  }

  function scrollToSection(sectionId: string) {
    setActiveSection(sectionId)
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setIsOutlineOpen(false)
  }

  function renderNavList() {
    return (
      <nav aria-label="Documentation navigation" className="space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="flex items-center gap-2 px-2 text-sm font-medium text-gray-950 dark:text-white">
              <span className="text-gray-400 dark:text-gray-500">
                <NavGroupIcon icon={group.icon} />
              </span>
              {group.label}
            </p>
            <ul className="mt-2 ml-[0.9rem] space-y-0.5 border-l border-gray-200 dark:border-gray-800">
              {group.pages.map((page) => {
                const isActive = activePage === page.id
                return (
                  <li key={page.id}>
                    <button
                      type="button"
                      onClick={() => goToPage(page.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`-ml-px block w-full cursor-pointer border-l py-1.5 pr-2 pl-4 text-left text-sm transition-colors ${focusRing} ${
                        isActive
                          ? 'border-blue-600 font-medium text-blue-600 dark:border-blue-400 dark:text-blue-400'
                          : 'border-transparent text-gray-600 hover:border-gray-400 hover:text-gray-950 dark:text-gray-400 dark:hover:border-gray-500 dark:hover:text-white'
                      }`}
                    >
                      {page.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    )
  }

  function renderOutlineList() {
    return (
      <ul className="space-y-0.5 border-l border-gray-200 dark:border-gray-800">
        {active.sections.map((section) => {
          const isActive = activeSection === section.id
          return (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => scrollToSection(section.id)}
                className={`-ml-px block w-full cursor-pointer border-l py-1 pl-3 text-left text-sm transition-colors ${focusRing} ${
                  isActive
                    ? 'border-blue-600 text-gray-950 dark:border-blue-400 dark:text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-950 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                {section.heading}
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  const defaultContent = (
    <>
      <header className="sticky top-16 z-30 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setIsNavOpen(true)}
            aria-label="Open navigation"
            className={`-ml-1.5 grid size-9 cursor-pointer place-items-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-950 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white ${focusRing}`}
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.75"
              stroke="currentColor"
              className="size-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5"
              />
            </svg>
          </button>
          <a
            href="#introduction"
            onClick={() => goToPage('introduction')}
            className={`flex items-center gap-2 rounded-md ${focusRing}`}
          >
            <BrandMark />
            <span className="text-[15px] font-semibold tracking-tight text-gray-950 dark:text-white">
              Tessera
            </span>
            <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              Docs
            </span>
          </a>
          <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 text-sm md:flex">
            <a
              href="#introduction"
              onClick={() => goToPage('introduction')}
              aria-current="page"
              className={`rounded-md px-2.5 py-1.5 font-medium text-gray-950 dark:text-white ${focusRing}`}
            >
              Guides
            </a>
            <a
              href="/components/"
              className={`rounded-md px-2.5 py-1.5 text-gray-600 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-white ${focusRing}`}
            >
              Components
            </a>
            <a
              href="/blog/"
              className={`rounded-md px-2.5 py-1.5 text-gray-600 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-white ${focusRing}`}
            >
              Changelog
            </a>
          </nav>
          <button
            type="button"
            className={`ml-auto flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-500 transition-colors hover:border-gray-300 hover:text-gray-700 sm:w-64 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-gray-700 dark:hover:text-gray-200 ${focusRing}`}
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.75"
              stroke="currentColor"
              className="size-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
            <span className="hidden sm:inline">Search docs</span>
            <kbd className="ml-auto hidden rounded border border-gray-200 px-1.5 font-sans text-[11px] text-gray-400 sm:inline dark:border-gray-700">
              ⌘K
            </kbd>
          </button>
          <a
            href="https://github.com/tommypurcell/tessera-ui"
            className={`hidden h-9 items-center rounded-lg px-2.5 text-sm text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950 sm:inline-flex dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white ${focusRing}`}
          >
            GitHub
          </a>
        </div>
      </header>

      {isNavOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setIsNavOpen(false)}
            className="absolute inset-0 cursor-pointer bg-gray-950/40 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-gray-200 bg-white p-4 shadow-xl dark:border-gray-800 dark:bg-gray-950">
            <div className="mb-6 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <BrandMark />
                <span className="text-[15px] font-semibold tracking-tight text-gray-950 dark:text-white">
                  Tessera
                </span>
              </span>
              <button
                type="button"
                onClick={() => setIsNavOpen(false)}
                aria-label="Close menu"
                className={`grid size-9 cursor-pointer place-items-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white ${focusRing}`}
              >
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.75"
                  stroke="currentColor"
                  className="size-5"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {renderNavList()}
          </div>
        </div>
      )}

      <section className="bg-white dark:bg-gray-950">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-4 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8 xl:grid-cols-[220px_minmax(0,1fr)_200px]">
          <aside className="hidden lg:sticky lg:top-[7.5rem] lg:block lg:max-h-[calc(100dvh-7.5rem)] lg:self-start lg:overflow-y-auto lg:py-10">
            {renderNavList()}
          </aside>

          <article className="min-w-0 py-8 lg:py-10">
            <div className="mx-auto max-w-[720px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                  <span>{active.eyebrow}</span>
                  <svg
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                    className="size-3 text-gray-300 dark:text-gray-600"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    />
                  </svg>
                  <span className="text-gray-950 dark:text-white">{active.title}</span>
                </p>
                <div className="flex items-center gap-2">
                  <div className="relative xl:hidden">
                    <button
                      type="button"
                      onClick={() => setIsOutlineOpen((open) => !open)}
                      aria-expanded={isOutlineOpen}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900 ${focusRing}`}
                    >
                      On this page
                      <svg
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                        stroke="currentColor"
                        className="size-3.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m19.5 8.25-7.5 7.5-7.5-7.5"
                        />
                      </svg>
                    </button>
                    {isOutlineOpen && (
                      <div className="absolute top-full right-0 z-20 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-3 shadow-lg dark:border-gray-800 dark:bg-gray-900">
                        {renderOutlineList()}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900 ${focusRing}`}
                  >
                    Copy page
                  </button>
                </div>
              </div>

              <h1 className="mt-6 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl dark:text-white">
                {active.title}
              </h1>
              <p className="mt-3 text-lg leading-8 text-gray-600 dark:text-gray-400">
                {active.summary}
              </p>

              <div className="mt-10 space-y-12">
                {active.sections.map((section) => (
                  <div key={section.id} id={section.id} className="scroll-mt-36">
                    <h2 className="text-xl font-semibold tracking-tight text-gray-950 dark:text-white">
                      <a
                        href={`#${section.id}`}
                        onClick={() => setActiveSection(section.id)}
                        className={`group inline-flex items-center gap-2 rounded-sm ${focusRing}`}
                      >
                        {section.heading}
                        <span
                          aria-hidden="true"
                          className="text-gray-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-gray-600"
                        >
                          #
                        </span>
                      </a>
                    </h2>
                    <div className="mt-3 space-y-4">
                      {section.body.map((paragraph) => (
                        <p
                          key={paragraph}
                          className="text-base leading-7 text-gray-700 dark:text-gray-300"
                        >
                          <InlineText text={paragraph} />
                        </p>
                      ))}
                    </div>

                    {section.steps && (
                      <ol className="mt-6 space-y-5 border-l border-gray-200 pl-6 dark:border-gray-800">
                        {section.steps.map((step, index) => (
                          <li key={step.title} className="relative">
                            <span className="absolute top-0 -left-[2.3rem] grid size-6 place-items-center rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-700 tabular-nums dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300">
                              {index + 1}
                            </span>
                            <p className="text-base font-medium text-gray-950 dark:text-white">
                              {step.title}
                            </p>
                            <p className="mt-1 text-base leading-7 text-gray-600 dark:text-gray-400">
                              {step.body}
                            </p>
                          </li>
                        ))}
                      </ol>
                    )}

                    {section.table && (
                      <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 dark:bg-gray-900">
                            <tr>
                              {section.table.columns.map((column) => (
                                <th
                                  key={column}
                                  scope="col"
                                  className="h-10 px-4 text-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                                >
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {section.table.rows.map((row, rowIndex) => (
                              <tr
                                key={rowIndex}
                                className="border-t border-gray-200 dark:border-gray-800"
                              >
                                {row.map((cell, cellIndex) => (
                                  <td
                                    key={cellIndex}
                                    className={
                                      cellIndex === 0
                                        ? 'px-4 py-3 align-top font-mono text-[13px] whitespace-nowrap text-gray-950 dark:text-white'
                                        : 'px-4 py-3 align-top leading-6 text-gray-600 dark:text-gray-400'
                                    }
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {section.command && (
                      <div className="mt-6">
                        <TerminalBlock
                          prompt={section.command.prompt}
                          output={section.command.output}
                        />
                      </div>
                    )}

                    {section.callout && (
                      <Callout
                        tone={section.callout.tone}
                        title={section.callout.title}
                        className="mt-6"
                      >
                        {section.callout.body}
                      </Callout>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6 text-sm dark:border-gray-800">
                <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
                  {feedback ? (
                    <span role="status">Thanks for the feedback.</span>
                  ) : (
                    <>
                      <span>Was this page helpful?</span>
                      {(['yes', 'no'] as const).map((answer) => (
                        <button
                          key={answer}
                          type="button"
                          onClick={() => setFeedback(answer)}
                          className={`h-8 cursor-pointer rounded-lg border border-gray-200 px-3 font-medium text-gray-700 capitalize transition-colors hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900 ${focusRing}`}
                        >
                          {answer}
                        </button>
                      ))}
                    </>
                  )}
                </div>
                <a
                  href="https://github.com/tommypurcell/tessera-ui"
                  className={`rounded-md text-gray-500 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-white ${focusRing}`}
                >
                  Edit this page on GitHub
                </a>
              </div>

              <nav aria-label="Pagination" className="mt-8 grid gap-3 sm:grid-cols-2">
                {previous ? (
                  <button
                    type="button"
                    onClick={() => goToPage(previous.id)}
                    className={`group cursor-pointer rounded-xl border border-gray-200 p-4 text-left transition-colors hover:border-blue-600 dark:border-gray-800 dark:hover:border-blue-500 ${focusRing}`}
                  >
                    <span className="block text-sm text-gray-500 dark:text-gray-400">Previous</span>
                    <span className="mt-1 block font-medium text-gray-950 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                      ← {previous.label}
                    </span>
                  </button>
                ) : (
                  <span className="hidden sm:block" />
                )}
                {next ? (
                  <button
                    type="button"
                    onClick={() => goToPage(next.id)}
                    className={`group cursor-pointer rounded-xl border border-gray-200 p-4 text-right transition-colors hover:border-blue-600 dark:border-gray-800 dark:hover:border-blue-500 ${focusRing}`}
                  >
                    <span className="block text-sm text-gray-500 dark:text-gray-400">Next</span>
                    <span className="mt-1 block font-medium text-gray-950 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                      {next.label} →
                    </span>
                  </button>
                ) : null}
              </nav>
            </div>
          </article>

          <aside className="hidden xl:sticky xl:top-[7.5rem] xl:block xl:self-start xl:py-10">
            <p className="text-sm font-medium text-gray-950 dark:text-white">On this page</p>
            <div className="mt-3">{renderOutlineList()}</div>
            <p className="mt-6 border-t border-gray-200 pt-4 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
              Updated Dec 18, 2026
            </p>
          </aside>
        </div>
      </section>
    </>
  )
  const content =
    children ??
    (state === 'loading'
      ? (loadingContent ?? <span role="status">Loading…</span>)
      : state === 'empty'
        ? (emptyContent ?? <span>No content available.</span>)
        : state === 'error'
          ? (errorContent ?? <span role="alert">Something went wrong.</span>)
          : renderContent
            ? renderContent(defaultContent)
            : defaultContent)

  return (
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}
