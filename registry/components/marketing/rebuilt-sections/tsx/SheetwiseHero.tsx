import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type SheetwiseHeroProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
export function SheetwiseHero({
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
}: SheetwiseHeroProps) {
  const rows: Array<{ label: string; values: string[]; total?: boolean }> = [
    { label: 'Revenue', values: ['$412,800', '$436,150', '$458,900'] },
    { label: 'Payroll', values: ['$211,400', '$214,900', '$219,300'] },
    { label: 'Software', values: ['$18,240', '$19,100', '$19,560'] },
    { label: 'Net cash flow', values: ['$183,160', '$202,150', '$220,040'], total: true },
  ]

  const defaultContent = (
    <>
      <section className="border-b border-slate-200 bg-white dark:border-gray-800 dark:bg-gray-950">
        <div className="mx-auto grid max-w-7xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300">
              <span className="size-2 rounded-full bg-violet-500" />
              New: live bank feeds in every sheet
            </span>

            <h1 className="mt-6 max-w-3xl text-5xl font-semibold tracking-tight text-balance text-slate-950 sm:text-7xl dark:text-white">
              Spreadsheets your finance team can trust.
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 dark:text-gray-400">
              Sheetwise pulls actuals straight from your bank, keeps every formula live, and lets
              the whole team work in one shared model, with a full history of who changed what.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#pricing"
                className="inline-flex items-center justify-center rounded-md bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400"
              >
                Start free
              </a>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950 dark:border-gray-700 dark:bg-transparent dark:text-gray-300 dark:hover:border-gray-600 dark:hover:text-white"
              >
                See how it works
              </a>
            </div>

            <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-3 dark:border-gray-800">
              <div>
                <dt className="text-sm font-medium text-slate-500 dark:text-gray-500">
                  Month-end close
                </dt>
                <dd className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  3 days faster
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-slate-500 dark:text-gray-500">
                  Bank connections
                </dt>
                <dd className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  11,000+
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-slate-500 dark:text-gray-500">
                  Version history
                </dt>
                <dd className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  Every edit
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 lg:justify-self-end">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200 px-5 py-4 dark:border-gray-800">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">
                      Q4 cash model
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-900 dark:text-gray-100">
                      Shared with Finance · 4 editors
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 dark:ring-emerald-900">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Synced 2 min ago
                  </span>
                </div>

                <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 font-mono text-xs dark:border-gray-800 dark:bg-gray-900">
                  <span className="rounded-md bg-white px-2 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-gray-950 dark:text-gray-300 dark:ring-gray-800">
                    D5
                  </span>
                  <span className="font-semibold text-violet-600 italic dark:text-violet-400">
                    fx
                  </span>
                  <span className="min-w-0 truncate text-slate-700 dark:text-gray-300">
                    =D2-SUM(D3:D4)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm tabular-nums">
                    <caption className="sr-only">
                      Quarterly cash model with a live net cash flow formula
                    </caption>
                    <thead>
                      <tr className="bg-slate-50 text-xs font-medium text-slate-500 dark:bg-gray-900 dark:text-gray-500">
                        <th
                          scope="col"
                          className="w-8 border-r border-b border-slate-200 px-2 py-1.5 text-center dark:border-gray-800"
                        >
                          <span className="sr-only">Row</span>
                        </th>
                        <th
                          scope="col"
                          className="border-r border-b border-slate-200 px-3 py-1.5 dark:border-gray-800"
                        >
                          A
                        </th>
                        <th
                          scope="col"
                          className="hidden border-r border-b border-slate-200 px-3 py-1.5 text-right sm:table-cell dark:border-gray-800"
                        >
                          Oct
                        </th>
                        <th
                          scope="col"
                          className="border-r border-b border-slate-200 px-3 py-1.5 text-right dark:border-gray-800"
                        >
                          Nov
                        </th>
                        <th
                          scope="col"
                          className="border-b border-slate-200 px-3 py-1.5 text-right dark:border-gray-800"
                        >
                          Dec
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rowIndex) => (
                        <tr key={row.label} className={row.total ? 'font-semibold' : ''}>
                          <td className="border-r border-b border-slate-200 bg-slate-50 px-2 py-2 text-center text-xs text-slate-400 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-600">
                            {rowIndex + 2}
                          </td>
                          <th
                            scope="row"
                            className="border-r border-b border-slate-200 px-3 py-2 font-medium whitespace-nowrap text-slate-900 dark:border-gray-800 dark:text-gray-100"
                          >
                            {row.label}
                          </th>
                          {row.values.map((value, columnIndex) => {
                            const selected = row.total && columnIndex === row.values.length - 1
                            return (
                              <td
                                key={value}
                                className={`border-b px-3 py-2 text-right whitespace-nowrap ${columnIndex === 0 ? 'hidden sm:table-cell' : ''} ${columnIndex < row.values.length - 1 ? 'border-r' : ''} ${
                                  selected
                                    ? 'bg-violet-50 text-violet-700 outline-2 -outline-offset-2 outline-violet-500 dark:bg-violet-500/15 dark:text-violet-200 dark:outline-violet-400'
                                    : 'text-slate-700 dark:text-gray-300'
                                } border-slate-200 dark:border-gray-800`}
                              >
                                {value}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid gap-3 p-5 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                    <p className="text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">
                      Bank feed
                    </p>
                    <p className="mt-2 text-sm font-medium text-slate-900 dark:text-gray-100">
                      Actuals imported
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-400">
                      214 transactions matched this morning.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                    <p className="text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">
                      History
                    </p>
                    <p className="mt-2 text-sm font-medium text-slate-900 dark:text-gray-100">
                      Maya edited D4
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-400">
                      Software budget $19,100 → $19,560.
                    </p>
                  </div>
                </div>
              </div>
            </div>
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
