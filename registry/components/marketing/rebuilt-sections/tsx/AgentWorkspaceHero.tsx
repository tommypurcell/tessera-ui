import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type AgentWorkspaceHeroProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

/**
 * Copy-and-own Tailwind component. Add application-specific state and event handlers where needed.
 */
export function AgentWorkspaceHero({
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
}: AgentWorkspaceHeroProps) {
  const defaultContent = (
    <>
      <section id="product" className="scroll-mt-32 overflow-hidden bg-white dark:bg-gray-950">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16 lg:px-8 lg:pt-24 lg:pb-24">
          <div className="max-w-xl">
            <a
              href="#workflow"
              className="group inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pr-3 pl-1 text-sm text-gray-600 transition-colors hover:border-gray-300 hover:text-gray-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:border-gray-700 dark:hover:text-white"
            >
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                New
              </span>
              Registry search for Claude Code and Cursor
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </a>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance text-gray-950 sm:text-6xl sm:leading-[1.05] dark:text-white">
              Agents that build UI from your library, not from guesses.
            </h1>

            <p className="mt-6 text-lg leading-8 text-gray-600 dark:text-gray-400">
              Agent Workspace gives coding agents your component registry as context. They search by
              intent, compose real sections, and open a pull request your design team would have
              written.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#pricing"
                className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-400"
              >
                Start free
              </a>
              <a
                href="#workflow"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="size-4 text-gray-400"
                >
                  <path d="M6.3 2.84A1.5 1.5 0 0 0 4 4.11v11.78a1.5 1.5 0 0 0 2.3 1.27l9.34-5.89a1.5 1.5 0 0 0 0-2.54L6.3 2.84Z" />
                </svg>
                Watch the 2-minute demo
              </a>
            </div>
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Free for 3 projects. No credit card.
            </p>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl shadow-gray-950/10 dark:border-gray-800 dark:bg-gray-900 dark:shadow-black/40">
              <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                <div className="flex gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                  <span className="size-2.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                  <span className="size-2.5 rounded-full bg-gray-200 dark:bg-gray-700" />
                </div>
                <p className="min-w-0 truncate text-sm font-medium text-gray-950 dark:text-white">
                  Build the Q1 pricing page
                </p>
                <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-current" />
                  Ready for review
                </span>
              </div>

              <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                <ol className="space-y-4 border-b border-gray-200 p-4 text-sm sm:border-r sm:border-b-0 dark:border-gray-800">
                  {[
                    ['Searched the registry', '"pricing with yearly toggle" · 12 matches'],
                    ['Picked 4 components', 'pricing-3, billing-toggle-1, faq-2, cta-5'],
                    ['Composed the page', 'app/pricing/page.tsx · 186 lines'],
                    ['Checked props and contrast', '0 type errors · AA in both themes'],
                  ].map(([title, detail]) => (
                    <li key={title} className="flex gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-blue-600 text-white dark:bg-blue-500">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.25"
                          className="size-3"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-7" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-950 dark:text-white">{title}</p>
                        <p className="mt-0.5 font-mono text-xs break-words text-gray-500 dark:text-gray-400">
                          {detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="bg-gray-50 p-4 dark:bg-gray-950/60">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Preview</p>
                  <div className="mt-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-center text-sm font-semibold text-gray-950 dark:text-white">
                      Simple pricing
                    </p>
                    <div className="mx-auto mt-2 flex w-fit rounded-full border border-gray-200 bg-gray-100 p-0.5 text-[11px] dark:border-gray-700 dark:bg-gray-800">
                      <span className="rounded-full px-2 py-0.5 text-gray-500 dark:text-gray-400">
                        Monthly
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 font-medium text-gray-950 shadow-sm dark:bg-gray-700 dark:text-white">
                        Yearly
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {[
                        ['Starter', '$0'],
                        ['Team', '$24'],
                        ['Scale', '$64'],
                      ].map(([plan, price], index) => (
                        <div
                          key={plan}
                          className={`rounded-md border p-2 ${index === 1 ? 'border-blue-600 dark:border-blue-500' : 'border-gray-200 dark:border-gray-700'}`}
                        >
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">{plan}</p>
                          <p className="text-sm font-semibold text-gray-950 tabular-nums dark:text-white">
                            {price}
                          </p>
                          <div
                            className={`mt-2 h-1.5 rounded-full ${index === 1 ? 'bg-blue-600 dark:bg-blue-500' : 'bg-gray-200 dark:bg-gray-700'}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-800 dark:bg-gray-900">
                    <span className="truncate font-mono text-gray-600 dark:text-gray-300">
                      feat/q1-pricing · +186 −12
                    </span>
                    <span className="shrink-0 font-medium text-blue-600 dark:text-blue-400">
                      Open PR
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-800">
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:gap-12 lg:px-8">
            <p className="shrink-0 text-sm text-gray-500 dark:text-gray-400">
              Used by product teams at
            </p>
            <ul className="grid w-full grid-cols-2 items-center gap-x-8 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                'Northwind',
                'Kestrel Health',
                'Parcel & Pine',
                'Brightline',
                'Fernwell',
                'Basecove',
              ].map((name, index) => (
                <li
                  key={name}
                  className="flex items-center justify-center gap-2 text-gray-400 lg:justify-start dark:text-gray-500"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="size-5 shrink-0"
                    fill="currentColor"
                  >
                    {index % 3 === 0 ? (
                      <circle cx="10" cy="10" r="8" />
                    ) : index % 3 === 1 ? (
                      <path d="M10 2 18 17H2Z" />
                    ) : (
                      <rect x="3" y="3" width="14" height="14" rx="4" />
                    )}
                  </svg>
                  <span className="text-[15px] font-semibold tracking-tight whitespace-nowrap">
                    {name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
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
