import { useEffect, useRef, useState } from 'react'

export type DataAnswer = {
  question: string
  kind: 'bar' | 'line'
  /** Prefix for values, e.g. "$". */
  unit: string
  scannedRows: number
  ms: number
  columns: [string, string]
  rows: [string, number][]
  sql: string
}

export type AskYourDataVariant1DarkProps = {
  database?: string
  engine?: string
  answers?: DataAnswer[]
  /** Pick an answer for free-typed questions. Defaults to a keyword match. */
  route?: (question: string) => number
  dashboardName?: string
  onPin?: (answer: DataAnswer, pinned: boolean) => void
  className?: string
}

const DEFAULT_ANSWERS: DataAnswer[] = [
  {
    question: 'Revenue by plan last quarter',
    kind: 'bar',
    unit: '$',
    scannedRows: 48210,
    ms: 164,
    columns: ['plan', 'revenue'],
    rows: [['Enterprise', 305900], ['Business', 212400], ['Team', 128600], ['Starter', 41200]],
    sql: "SELECT p.name AS plan,\n       SUM(i.amount_cents) / 100.0 AS revenue\nFROM invoices i\nJOIN plans p ON p.id = i.plan_id\nWHERE i.paid_at >= DATE '2026-07-01'\n  AND i.paid_at < DATE '2026-10-01'\nGROUP BY p.name\nORDER BY revenue DESC;",
  },
  {
    question: 'Weekly signups since September',
    kind: 'line',
    unit: '',
    scannedRows: 128904,
    ms: 212,
    columns: ['week', 'signups'],
    rows: [['Sep 7', 412], ['Sep 14', 438], ['Sep 21', 455], ['Sep 28', 431], ['Oct 5', 489], ['Oct 12', 512], ['Oct 19', 538], ['Oct 26', 521], ['Nov 2', 574], ['Nov 9', 602], ['Nov 16', 588], ['Nov 23', 641], ['Nov 30', 667], ['Dec 7', 702], ['Dec 14', 689], ['Dec 21', 731]],
    sql: "SELECT date_trunc('week', created_at) AS week,\n       COUNT(*) AS signups\nFROM users\nWHERE created_at >= DATE '2026-09-07'\nGROUP BY 1\nORDER BY 1;",
  },
  {
    question: 'Top 5 countries by active users',
    kind: 'bar',
    unit: '',
    scannedRows: 912377,
    ms: 388,
    columns: ['country', 'active_users'],
    rows: [['United States', 18420], ['Germany', 6310], ['United Kingdom', 5870], ['Brazil', 4120], ['Japan', 3560]],
    sql: "SELECT u.country,\n       COUNT(DISTINCT e.user_id) AS active_users\nFROM events e\nJOIN users u ON u.id = e.user_id\nWHERE e.occurred_at >= now() - INTERVAL '30 days'\nGROUP BY u.country\nORDER BY active_users DESC\nLIMIT 5;",
  },
]

const KW = /^(SELECT|FROM|JOIN|ON|WHERE|AND|GROUP|BY|ORDER|DESC|LIMIT|AS|DATE|INTERVAL|COUNT|SUM|DISTINCT|date_trunc|now)$/
const SEG = 'rounded-md px-2.5 py-1 text-gray-400 hover:text-gray-100 aria-pressed:bg-gray-700 aria-pressed:text-gray-100 aria-pressed:shadow-sm focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'
const CHIP = 'rounded-full border border-gray-800 px-2.5 py-1 text-xs text-gray-400 hover:bg-gray-800/60 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'

function Sql({ code }: { code: string }) {
  return (
    <>
      {code.split(/('[^']*'?|\b\w+\b)/).map((t, i) =>
        t.startsWith("'") ? (
          <span key={i} className="text-green-400">{t}</span>
        ) : KW.test(t) ? (
          <span key={i} className="text-violet-300">{t}</span>
        ) : /^\d+(\.\d+)?$/.test(t) ? (
          <span key={i} className="text-amber-400">{t}</span>
        ) : (
          t
        ),
      )}
    </>
  )
}

function defaultRoute(q: string) {
  return /week|month|day|trend|over time|since|growth/i.test(q) ? 1 : /countr|region|where/i.test(q) ? 2 : 0
}

export function AskYourDataVariant1Dark({
  database = 'analytics_prod',
  engine = 'Postgres 17',
  answers = DEFAULT_ANSWERS,
  route = defaultRoute,
  dashboardName = 'Growth overview',
  onPin,
  className = '',
}: AskYourDataVariant1DarkProps) {
  const [current, setCurrent] = useState(0)
  const [title, setTitle] = useState(answers[0].question)
  const [input, setInput] = useState(answers[0].question)
  const [phase, setPhase] = useState<'writing' | 'running' | 'done'>('done')
  const [typed, setTyped] = useState(answers[0].sql.length)
  const [scanned, setScanned] = useState(0)
  const [sqlOpen, setSqlOpen] = useState(false)
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [pinned, setPinned] = useState(false)
  const [drawn, setDrawn] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const a = answers[current]
  const busy = phase !== 'done'

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (phase !== 'done') return
    setDrawn(false)
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)))
    return () => cancelAnimationFrame(id)
  }, [phase, current, view])

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms))

  function ask(i: number, text?: string) {
    if (busy) return
    timers.current.forEach(clearTimeout)
    timers.current = []
    const next = answers[i]
    setCurrent(i)
    setTitle(text || next.question)
    setInput(text || next.question)
    setPinned(false)
    setSqlOpen(true)
    setPhase('writing')
    setTyped(0)
    const steps = Math.ceil(next.sql.length / 6)
    for (let k = 1; k <= steps; k++) later(() => setTyped(k * 6), k * 28)
    const t = steps * 28 + 150
    later(() => setPhase('running'), t)
    for (let s = 1; s <= 8; s++) later(() => setScanned(Math.round((next.scannedRows * s) / 8)), t + s * 110)
    later(() => setPhase('done'), t + 1000)
  }

  const max = Math.max(...a.rows.map((r) => r[1]))
  const fmt = (v: number) => (a.unit === '$' ? `$${(v / 1000).toFixed(1)}k` : v.toLocaleString())
  const min = Math.min(...a.rows.map((r) => r[1]))
  const lo = Math.max(0, Math.floor((min * 0.97) / 50) * 50)
  const hi = Math.ceil((max * 1.02) / 50) * 50
  const grid = [hi, Math.round(lo + ((hi - lo) * 2) / 3), Math.round(lo + (hi - lo) / 3)]
  const lastValue = a.rows[a.rows.length - 1][1]
  const change = Math.round(((lastValue - a.rows[0][1]) / a.rows[0][1]) * 100)
  const ticks = a.rows.filter((_, i) => i % 4 === 0 || i === a.rows.length - 1).map((r) => r[0])
  const points = a.rows.map((r, i) => `${(i / (a.rows.length - 1)) * 100},${(100 - ((r[1] - lo) / (hi - lo)) * 100).toFixed(1)}`).join(' ')
  const spinner = <span className="size-3 animate-spin rounded-full border-2 border-gray-800 border-t-violet-400" />

  const content = (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className}`} aria-label="Ask your data">
      <form
        className="border-b border-gray-800 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          const q = input.trim()
          if (q) ask(route(q), q)
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-gray-100">Ask your data</h2>
          <span className="text-xs text-gray-400">
            <span className="font-mono">{database}</span> · {engine}
          </span>
        </div>
        <div className="mt-3 flex gap-2">
          <label htmlFor="ayd-q" className="sr-only">
            Question
          </label>
          <input
            id="ayd-q"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your data"
            className="h-9 min-w-0 flex-1 rounded-lg border border-gray-800 bg-gray-900 px-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 shrink-0 items-center rounded-lg bg-violet-500 px-3.5 text-[13px] font-medium text-white hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none disabled:cursor-default disabled:bg-gray-800 disabled:text-gray-400"
          >
            Ask
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {answers.map((x, i) => (
            <button key={x.question} type="button" onClick={() => ask(i)} className={CHIP}>
              {x.question}
            </button>
          ))}
        </div>
      </form>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-100">{title}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-400 tabular-nums" aria-live="polite">
              {phase === 'writing' ? (
                <>{spinner}Generating SQL</>
              ) : phase === 'running' ? (
                <>
                  {spinner}Running · {scanned.toLocaleString()} rows scanned
                </>
              ) : (
                <>
                  <span className="size-1.5 rounded-full bg-green-500" />
                  {a.rows.length} rows · {a.scannedRows.toLocaleString()} scanned · {a.kind === 'line' ? 'line chart' : 'bar chart'}
                </>
              )}
            </p>
          </div>
          <div className="inline-flex shrink-0 rounded-lg bg-gray-800 p-0.5 text-xs font-medium" role="group" aria-label="Result view">
            {(['chart', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => !busy && setView(v)} className={SEG}>
                {v === 'chart' ? 'Chart' : 'Table'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-gray-800">
          <button
            type="button"
            aria-expanded={sqlOpen}
            aria-controls="ayd-sql"
            onClick={() => setSqlOpen((o) => !o)}
            className="flex w-full items-center justify-between gap-3 bg-gray-800/60 px-3 py-2 text-xs text-gray-400 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none focus-visible:ring-inset"
          >
            <span className="flex items-center gap-1.5">
              <svg className={`size-3.5 transition-transform ${sqlOpen ? 'rotate-90' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M7.2 14.8a.75.75 0 0 1 0-1.06L10.94 10 7.2 6.26a.75.75 0 1 1 1.06-1.06l4.27 4.27a.75.75 0 0 1 0 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0Z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">Generated SQL</span>
            </span>
            <span className="font-mono tabular-nums">{busy ? 'writing…' : `${a.sql.split('\n').length} lines · ${a.ms} ms`}</span>
          </button>
          {sqlOpen && (
            <pre id="ayd-sql" className="overflow-x-auto border-t border-gray-800 px-3 py-2.5 font-mono text-xs/5 text-gray-300">
              <Sql code={a.sql.slice(0, typed)} />
              {phase === 'writing' && <span className="ml-px inline-block h-3.5 w-1.5 translate-y-0.5 bg-violet-500" />}
            </pre>
          )}
        </div>

        <div className="mt-4 min-h-28">
          {busy ? (
            <div className="space-y-2.5">
              {[80, 62, 45, 28].map((w) => (
                <div key={w} className="h-5 animate-pulse rounded bg-gray-800" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : view === 'table' ? (
            <div className="overflow-hidden rounded-lg border border-gray-800">
              <table className="w-full text-left text-[13px] tabular-nums">
                <thead className="bg-gray-800/60 text-xs text-gray-400">
                  <tr>
                    <th className="px-3 py-2 font-mono font-medium">{a.columns[0]}</th>
                    <th className="px-3 py-2 text-right font-mono font-medium">{a.columns[1]}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {a.rows.slice(0, 8).map((r) => (
                    <tr key={r[0]}>
                      <td className="px-3 py-1.5 text-gray-100">{r[0]}</td>
                      <td className="px-3 py-1.5 text-right text-gray-300">{a.unit + r[1].toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {a.rows.length > 8 && <p className="border-t border-gray-800 px-3 py-1.5 text-xs text-gray-400">{a.rows.length - 8} more rows</p>}
            </div>
          ) : a.kind === 'bar' ? (
            <ul className="space-y-2.5">
              {a.rows.map((r, i) => (
                <li key={r[0]} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.75rem] items-center gap-3 text-[13px]">
                  <span className="truncate text-gray-300">{r[0]}</span>
                  <span className="h-5 rounded bg-gray-800/60">
                    <span className="block h-full rounded bg-violet-500 transition-[width] duration-700 ease-out" style={{ width: drawn ? `${(r[1] / max) * 100}%` : '0%', transitionDelay: `${i * 70}ms` }} />
                  </span>
                  <span className="text-right text-gray-100 tabular-nums">{fmt(r[1])}</span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between text-xs text-gray-400">
                <span className="font-mono">{a.columns[1]}</span>
                <span className="rounded bg-violet-400/10 px-1.5 py-0.5 font-medium text-violet-300 tabular-nums">
                  {fmt(lastValue)} last {a.columns[0]} · {change >= 0 ? '+' : '−'}
                  {Math.abs(change)}%
                </span>
              </div>
              <div className="pl-9">
                <div className="relative h-40">
                  {grid.map((v) => (
                    <div key={v} className="absolute inset-x-0 border-t border-gray-800" style={{ top: `${((hi - v) / (hi - lo)) * 100}%` }}>
                      <span className="absolute -top-2 -left-9 w-7 text-right text-[11px] text-gray-500 tabular-nums">{v}</span>
                    </div>
                  ))}
                  <svg
                    className="absolute inset-0 size-full overflow-visible"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label={`${a.columns[1]} from ${a.rows[0][1]} to ${lastValue}`}
                    style={{ clipPath: drawn ? 'inset(-4px 0 -4px 0)' : 'inset(-4px 100% -4px 0)', transition: 'clip-path 900ms ease-out' }}
                  >
                    <polygon className="fill-violet-600/10" points={`0,100 ${points} 100,100`} />
                    <polyline className="fill-none stroke-violet-400" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" points={points} />
                  </svg>
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-gray-500">
                  {ticks.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-800 pt-3">
          <p className="text-xs text-gray-400" role="status">
            {pinned ? `Pinned to “${dashboardName}” · refreshes hourly` : 'Answers use read-only credentials.'}
          </p>
          <button
            type="button"
            aria-pressed={pinned}
            disabled={busy}
            onClick={() => {
              setPinned(!pinned)
              onPin?.(a, !pinned)
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-gray-800 px-3 text-[13px] font-medium text-gray-300 hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none disabled:cursor-default disabled:opacity-50"
          >
            <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z" />
            </svg>
            {pinned ? 'Pinned' : 'Pin to dashboard'}
          </button>
        </div>
      </div>
    </section>
  )

  return content
}
