import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type SheetwiseWorkflowProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
export function SheetwiseWorkflow({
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
}: SheetwiseWorkflowProps) {
  const steps = [
    {
      number: '01',
      title: 'Import',
      body: 'Connect your bank, card and payroll accounts once. Transactions land in a sheet every morning, already categorized.',
    },
    {
      number: '02',
      title: 'Model',
      body: 'Build forecasts with the formulas you already know. Every cell stays live as new actuals arrive, so nothing goes stale.',
    },
    {
      number: '03',
      title: 'Share',
      body: 'Invite the team to one model with cell-level permissions. Comment on a number, and roll back any change from history.',
    },
  ]

  const defaultContent = (
    <>
      <section
        id="how-it-works"
        className="border-b border-slate-800 bg-slate-950 text-white dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.18em] text-slate-400 uppercase">
              How it works
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              From bank feed to board deck in one sheet.
            </h2>
            <p className="mt-4 text-lg leading-8 text-slate-300">
              No exports, no emailed attachments, no wondering which version is final.
            </p>
          </div>

          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {steps.map((step) => (
              <article
                key={step.number}
                className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-lg shadow-black/10 dark:border-gray-700 dark:bg-gray-950"
              >
                <div className="inline-flex size-10 items-center justify-center rounded-2xl bg-violet-400/10 text-sm font-semibold text-violet-300 ring-1 ring-violet-400/20 ring-inset">
                  {step.number}
                </div>
                <h3 className="mt-5 text-xl font-semibold text-white">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-300">{step.body}</p>
              </article>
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
