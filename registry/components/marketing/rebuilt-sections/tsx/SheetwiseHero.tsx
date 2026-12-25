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
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#f6f6f7] dark:bg-[#1e1e1f] shadow-xl shadow-slate-900/10 dark:border-white/10 dark:shadow-black/40">
              <div className="relative flex h-10 items-center px-4">
                <div aria-hidden="true" className="flex gap-2">
                  <span className="size-3 rounded-full bg-[#ff5f57]/80 dark:bg-[#ff5f57]/60"></span>
                  <span className="size-3 rounded-full bg-[#febc2e]/80 dark:bg-[#febc2e]/60"></span>
                  <span className="size-3 rounded-full bg-[#28c840]/80 dark:bg-[#28c840]/60"></span>
                </div>
                <p className="pointer-events-none absolute inset-x-0 text-center text-xs font-medium text-slate-600 dark:text-gray-400">
                  Q4 cash model.xlsx
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#e5e5e6] dark:border-white/[.08] px-3 py-1.5">
                <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-gray-400">
                  <span className="rounded-md bg-white px-2.5 py-1 font-medium text-slate-900 shadow-xs ring-1 ring-black/5 dark:bg-white/10 dark:text-gray-100 dark:ring-white/10">Home</span>
                  <span className="rounded-md px-2.5 py-1">Insert</span>
                  <span className="hidden rounded-md px-2.5 py-1 sm:inline">Formulas</span>
                  <span className="hidden rounded-md px-2.5 py-1 sm:inline">Data</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-1" aria-label="4 editors" role="img">
                    <span className="grid size-5 place-items-center rounded-full bg-violet-500 text-[10px] font-semibold text-white ring-2 ring-[#f6f6f7] dark:ring-[#1e1e1f]">M</span>
                    <span className="grid size-5 place-items-center rounded-full bg-sky-500 text-[10px] font-semibold text-white ring-2 ring-[#f6f6f7] dark:ring-[#1e1e1f]">J</span>
                    <span className="grid size-5 place-items-center rounded-full bg-amber-500 text-[10px] font-semibold text-white ring-2 ring-[#f6f6f7] dark:ring-[#1e1e1f]">A</span>
                    <span className="grid size-5 place-items-center rounded-full bg-emerald-600 text-[10px] font-semibold text-white ring-2 ring-[#f6f6f7] dark:ring-[#1e1e1f]">R</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-gray-400">
                    <span className="size-1.5 rounded-full bg-emerald-500"></span>
                    Synced 2 min ago
                  </span>
                </div>
              </div>
              <div className="flex items-stretch border-t border-[#e5e5e6] dark:border-white/[.08] bg-white dark:bg-[#141416] font-mono text-xs">
                <span className="flex w-14 shrink-0 items-center justify-center border-r border-[#e5e5e6] dark:border-white/[.08] py-1.5 font-semibold text-slate-700 dark:text-gray-300">D5</span>
                <span className="flex items-center px-2.5 font-semibold text-violet-600 italic dark:text-violet-400">fx</span>
                <span className="flex min-w-0 items-center truncate py-1.5 text-slate-700 dark:text-gray-300">=D2-SUM(D3:D4)</span>
              </div>
              <div className="overflow-x-auto border-t border-[#e5e5e6] dark:border-white/[.08] bg-white dark:bg-[#141416]">
                <table className="w-full min-w-[22rem] table-fixed border-collapse text-xs tabular-nums sm:text-sm">
                  <caption className="sr-only">Quarterly cash model with a live net cash flow formula in D5</caption>
                  <colgroup>
                    <col className="w-7 sm:w-10" />
                    <col />
                    <col className="w-[21%] sm:w-[22%]" />
                    <col className="w-[21%] sm:w-[22%]" />
                    <col className="w-[21%] sm:w-[22%]" />
                    <col className="w-2 sm:w-5" />
                  </colgroup>
                  <thead aria-hidden="true">
                    <tr>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500"></td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">A</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">B</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">C</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-violet-50 px-1 py-1 text-center text-[11px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">D</td>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f]"></td>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td aria-hidden="true" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">1</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3"><span className="sr-only">Line item</span></td>
                      <th scope="col" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right text-xs font-semibold text-slate-500 dark:text-gray-400">Oct</th>
                      <th scope="col" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right text-xs font-semibold text-slate-500 dark:text-gray-400">Nov</th>
                      <th scope="col" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right text-xs font-semibold text-slate-500 dark:text-gray-400">Dec</th>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08]"></td>
                    </tr>
                    <tr>
                      <td aria-hidden="true" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">2</td>
                      <th scope="row" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-left font-medium whitespace-nowrap text-slate-900 dark:text-gray-100">Revenue</th>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$412,800</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$436,150</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$458,900</td>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08]"></td>
                    </tr>
                    <tr>
                      <td aria-hidden="true" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">3</td>
                      <th scope="row" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-left font-medium whitespace-nowrap text-slate-900 dark:text-gray-100">Payroll</th>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$211,400</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$214,900</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$219,300</td>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08]"></td>
                    </tr>
                    <tr>
                      <td aria-hidden="true" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">4</td>
                      <th scope="row" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-left font-medium whitespace-nowrap text-slate-900 dark:text-gray-100">Software</th>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$18,240</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$19,100</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap text-slate-700 dark:text-gray-300">$19,560</td>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08]"></td>
                    </tr>
                    <tr>
                      <td aria-hidden="true" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-violet-50 px-1 py-1 text-center text-[11px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">5</td>
                      <th scope="row" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-left font-semibold whitespace-nowrap text-slate-900 dark:text-gray-100">Net cash flow</th>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap font-semibold text-slate-900 dark:text-gray-100">$183,160</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3 text-right whitespace-nowrap font-semibold text-slate-900 dark:text-gray-100">$202,150</td>
                      <td className="relative border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-violet-50 px-1.5 py-1.5 text-right font-semibold whitespace-nowrap text-violet-700 outline-2 -outline-offset-1 outline-violet-500 sm:px-3 dark:bg-violet-500/15 dark:text-violet-200 dark:outline-violet-400">
                        $220,040
                        <span aria-hidden="true" className="absolute -right-[4px] -bottom-[4px] z-10 size-[7px] bg-violet-500 ring-1 ring-white dark:bg-violet-400 dark:ring-[#141416]"></span>
                      </td>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08]"></td>
                    </tr>
                    <tr aria-hidden="true">
                      <td aria-hidden="true" className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] bg-[#f6f6f7] dark:bg-[#1e1e1f] px-1 py-1 text-center text-[11px] font-medium text-slate-500 dark:text-gray-500">6</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3">&nbsp;</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3">&nbsp;</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3">&nbsp;</td>
                      <td className="border-r border-b border-[#e5e5e6] dark:border-white/[.08] px-1.5 py-1.5 sm:px-3">&nbsp;</td>
                      <td className="border-b border-[#e5e5e6] dark:border-white/[.08]"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="flex items-stretch gap-px border-t border-[#e5e5e6] dark:border-white/[.08] px-2 text-xs text-slate-500 dark:text-gray-400">
                <span className="bg-white dark:bg-[#141416] -mt-px border-x border-b border-[#e5e5e6] dark:border-white/[.08] border-t-2 border-t-violet-500 px-3 py-1.5 font-medium text-slate-900 dark:text-gray-100">Model</span>
                <span className="px-3 py-1.5">Actuals</span>
                <span className="px-3 py-1.5">Assumptions</span>
                <span aria-hidden="true" className="px-2.5 py-1.5 text-slate-400 dark:text-gray-500">+</span>
              </div>
              <div className="border-t border-[#e5e5e6] dark:border-white/[.08] px-3 py-1 text-right text-[11px] text-slate-500 tabular-nums dark:text-gray-500">
                Sum: $605,350 · Count: 3 · 100%
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/[.08] dark:bg-[#141416]">
                <p className="text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">Bank feed</p>
                <p className="mt-2 text-sm font-medium text-slate-900 dark:text-gray-100">Actuals imported</p>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-400">214 transactions matched this morning.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/[.08] dark:bg-[#141416]">
                <p className="text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase dark:text-gray-500">History</p>
                <p className="mt-2 text-sm font-medium text-slate-900 dark:text-gray-100">Maya edited D4</p>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-400">Software budget $19,100 → $19,560.</p>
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
