import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type SheetwiseTrustStripProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
 * Copy-and-own Tailwind component. Sheetwise, a fictional spreadsheet product for finance teams.
 */
export function SheetwiseTrustStrip({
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
}: SheetwiseTrustStripProps) {
  const customers = ['Northlane', 'Copperleaf', 'Halden & Co', 'Brightwater', 'Quarry', 'Mossgate']

  const defaultContent = (
    <>
      <section className="border-b border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:items-center">
            <div className="max-w-lg">
              <p className="text-sm font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">
                Trusted by finance teams
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
                2,400 companies close their books in Sheetwise.
              </h2>
              <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-gray-400">
                From five-person startups to finance orgs with forty analysts, teams keep one model
                instead of a folder of copies.
              </p>
            </div>

            <ul
              aria-label="Customers"
              className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-3 dark:border-gray-800 dark:bg-gray-800"
            >
              {customers.map((name) => (
                <li
                  key={name}
                  className="flex h-24 items-center justify-center bg-slate-50 px-4 text-center text-lg font-bold tracking-tight text-slate-400 transition hover:text-slate-950 dark:bg-gray-900 dark:text-gray-500 dark:hover:text-white"
                >
                  {name}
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
