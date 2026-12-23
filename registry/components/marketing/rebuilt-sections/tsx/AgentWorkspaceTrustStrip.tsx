import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type AgentWorkspaceTrustStripProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
export function AgentWorkspaceTrustStrip({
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
}: AgentWorkspaceTrustStripProps) {
  const defaultContent = (
    <>
      <section className="bg-white dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl dark:text-white">
              Everything an agent needs to pick the right component the first time
            </h2>
            <p className="mt-4 text-lg leading-8 text-gray-600 dark:text-gray-400">
              A smaller, clearer search space: real sections, typed sources, and metadata that says
              when each pattern belongs and when it does not.
            </p>
          </div>

          <dl className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Search by intent',
                body: 'Agents query "pricing with a yearly toggle", not class names. Results rank by useWhen and avoidWhen.',
                icon: 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z',
              },
              {
                title: 'Typed, copy-and-own sources',
                body: 'Every variant ships HTML and a typed TSX file with content slots. Nothing to install, nothing to upgrade.',
                icon: 'M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5',
              },
              {
                title: 'Light and dark, checked',
                body: 'Each component has a dark variant tuned for contrast, so agents never invent a dark palette.',
                icon: 'M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z',
              },
              {
                title: 'Accessibility notes inline',
                body: 'Focus order, labels and colour-alone warnings travel with the component, not in a wiki.',
                icon: 'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
              },
              {
                title: 'Validation before review',
                body: 'Props, registry schema and typecheck run on every agent change, so reviewers see a green build.',
                icon: 'M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z',
              },
              {
                title: 'Your library, your rules',
                body: 'Point the workspace at your own registry and agents stay inside your design system.',
                icon: 'M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3',
              },
            ].map((feature) => (
              <div key={feature.title}>
                <dt>
                  <span className="grid size-9 place-items-center rounded-lg border border-gray-200 bg-white text-gray-950 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white">
                    <svg
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.6"
                      stroke="currentColor"
                      className="size-[18px]"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d={feature.icon} />
                    </svg>
                  </span>
                  <span className="mt-5 block text-base font-semibold text-gray-950 dark:text-white">
                    {feature.title}
                  </span>
                </dt>
                <dd className="mt-2 text-base leading-7 text-gray-600 dark:text-gray-400">
                  {feature.body}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-20 grid overflow-hidden rounded-xl border border-gray-200 sm:grid-cols-3 dark:border-gray-800">
            {[
              ['544', 'registry entries agents can search, each with useWhen and avoidWhen notes'],
              ['3 projects', 'free on the Starter plan, with no credit card'],
              ['HTML + TSX', 'source for every component, in light and dark variants'],
            ].map(([value, label], index) => (
              <div
                key={value}
                className={`bg-gray-50 p-6 dark:bg-gray-900 ${index > 0 ? 'border-t border-gray-200 sm:border-t-0 sm:border-l dark:border-gray-800' : ''}`}
              >
                <p className="text-3xl font-semibold tracking-tight text-gray-950 tabular-nums lg:text-4xl dark:text-white">
                  {value}
                </p>
                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">{label}</p>
              </div>
            ))}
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
