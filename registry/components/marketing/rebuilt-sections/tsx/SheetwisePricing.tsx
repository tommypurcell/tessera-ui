import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type SheetwisePricingProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
export function SheetwisePricing({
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
}: SheetwisePricingProps) {
  const defaultContent = (
    <>
      <section
        id="pricing"
        className="border-b border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-950"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">
              Pricing
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              Start free. Upgrade when the team does.
            </h2>
            <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-gray-400">
              Every plan includes live formulas and unlimited sheets. Pay per editor; viewers are
              always free.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            <article className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <p className="text-lg font-semibold text-slate-950 dark:text-white">Free</p>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-gray-400">
                For founders running the numbers themselves.
              </p>
              <p className="mt-6 text-5xl font-semibold tracking-tight text-slate-950 dark:text-white">
                $0
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-gray-500">forever, 1 editor</p>
              <ul className="mt-8 space-y-3 text-sm text-slate-700 dark:text-gray-300">
                <li>Unlimited sheets</li>
                <li>1 bank connection</li>
                <li>30 days of version history</li>
                <li>CSV and Excel import</li>
              </ul>
              <a
                href="#"
                className="mt-8 inline-flex w-full items-center justify-center rounded-md border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:border-gray-600"
              >
                Start free
              </a>
            </article>

            <article className="rounded-3xl border border-violet-600 bg-violet-600 p-8 text-white shadow-lg shadow-violet-600/20 dark:border-violet-400 dark:bg-violet-500/10 dark:shadow-none">
              <div className="flex items-center justify-between gap-4">
                <p className="text-lg font-semibold">Team</p>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30 ring-inset dark:bg-violet-400/15 dark:text-violet-200 dark:ring-violet-400/30">
                  Most popular
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-violet-100 dark:text-gray-300">
                For finance teams sharing one model.
              </p>
              <p className="mt-6 text-5xl font-semibold tracking-tight">$24</p>
              <p className="mt-1 text-sm text-violet-200 dark:text-gray-400">per editor / month</p>
              <ul className="mt-8 space-y-3 text-sm text-white dark:text-gray-200">
                <li>Unlimited bank connections</li>
                <li>Shared models and comments</li>
                <li>Full version history</li>
                <li>Priority support</li>
              </ul>
              <a
                href="#"
                className="mt-8 inline-flex w-full items-center justify-center rounded-md bg-white px-5 py-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 dark:bg-violet-500 dark:text-white dark:hover:bg-violet-400"
              >
                Start 14-day trial
              </a>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-slate-50 p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <p className="text-lg font-semibold text-slate-950 dark:text-white">Business</p>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-gray-400">
                For multi-entity finance orgs with audit needs.
              </p>
              <p className="mt-6 text-5xl font-semibold tracking-tight text-slate-950 dark:text-white">
                $59
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-gray-500">
                per editor / month, billed yearly
              </p>
              <ul className="mt-8 space-y-3 text-sm text-slate-700 dark:text-gray-300">
                <li>Multi-entity consolidation</li>
                <li>Cell-level permissions</li>
                <li>SSO and audit log export</li>
                <li>Dedicated onboarding</li>
              </ul>
              <a
                href="#"
                className="mt-8 inline-flex w-full items-center justify-center rounded-md border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-300 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:border-gray-600"
              >
                Talk to sales
              </a>
            </article>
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
