import { useEffect, useState, type FormEvent } from 'react'

export type RoutineRun = { when: string; status: 'ok' | 'fail'; seconds: number; summary: string }
export type Routine = {
  id: string
  /** Schedule phrase that opens the sentence, e.g. "Every weekday at 9:00". */
  schedule: string
  /** Task phrase, ending before the destination. */
  task: string
  destination: string
  connectors: string[]
  /** Seconds until the next run. */
  nextIn: number
  /** Seconds between runs. */
  period: number
  active: boolean
  runs: RoutineRun[]
}

export type AgentRoutinesVariant1DarkProps = {
  routines?: Routine[]
  timezone?: string
  runsThisWeek?: number
  /** How long a demo run takes, in seconds. */
  runSeconds?: number
  onToggle?: (routine: Routine) => void
  onCreate?: (routine: Routine) => void
  className?: string
}

const DEFAULT_ROUTINES: Routine[] = [
  { id: 'support-digest', schedule: 'Every weekday at 9:00', task: 'summarise new support tickets and post to', destination: '#support', connectors: ['Zendesk', 'Slack'], nextIn: 8, period: 86400, active: true,
    runs: [{ when: 'Yesterday 9:00', status: 'ok', seconds: 52, summary: 'Posted a summary of 14 tickets' }, { when: 'Dec 23, 9:00', status: 'ok', seconds: 47, summary: 'Posted a summary of 11 tickets' }, { when: 'Dec 22, 9:00', status: 'ok', seconds: 61, summary: 'Posted a summary of 19 tickets' }, { when: 'Dec 19, 9:00', status: 'fail', seconds: 12, summary: 'Slack rate limit, retried at 9:05' }] },
  { id: 'failed-payments', schedule: 'Every hour', task: 'check failed Stripe payments and email', destination: 'the account owner', connectors: ['Stripe', 'Gmail'], nextIn: 2472, period: 3600, active: true,
    runs: [{ when: 'Today 13:00', status: 'ok', seconds: 64, summary: '2 owners emailed · $318 at risk' }, { when: 'Today 12:00', status: 'ok', seconds: 38, summary: 'No failed payments' }, { when: 'Today 11:00', status: 'ok', seconds: 71, summary: '1 owner emailed · $49 at risk' }] },
  { id: 'weekly-metrics', schedule: 'Every Monday at 8:00', task: 'draft the weekly metrics report and post to', destination: '#leadership', connectors: ['Postgres', 'Notion', 'Slack'], nextIn: 154800, period: 604800, active: true,
    runs: [{ when: 'Dec 21, 8:00', status: 'fail', seconds: 300, summary: 'Postgres query timed out after 5 min' }, { when: 'Dec 14, 8:00', status: 'ok', seconds: 142, summary: 'Report posted · 6 charts' }, { when: 'Dec 7, 8:00', status: 'ok', seconds: 156, summary: 'Report posted · 6 charts' }] },
  { id: 'issue-triage', schedule: 'Every night at 2:00', task: 'triage new GitHub issues and label', destination: 'tessera-ui', connectors: ['GitHub'], nextIn: 46800, period: 86400, active: false,
    runs: [{ when: 'Dec 18, 2:00', status: 'ok', seconds: 88, summary: 'Labelled 7 issues, closed 2 duplicates' }] },
]

const WHEN: Record<string, [string, number, string]> = {
  weekday: ['Every weekday at 9:00', 86400, 'weekday at 9:00'],
  hourly: ['Every hour', 3600, 'hour'],
  monday: ['Every Monday at 8:00', 604800, 'Monday at 8:00'],
  nightly: ['Every night at 2:00', 86400, 'night at 2:00'],
}
const WHAT: Record<string, [string, string]> = {
  digest: ['send a digest of new signups', 'Postgres'],
  tickets: ['summarise new support tickets', 'Zendesk'],
  issues: ['triage new GitHub issues', 'GitHub'],
  churn: ['flag accounts at risk of churn', 'Stripe'],
}
const WHERE: Record<string, [string, string, string, string]> = {
  growth: ['and post to', '#growth', 'Slack', 'post to #growth'],
  email: ['and email', 'me', 'Gmail', 'email me'],
  linear: ['and open tickets in', 'Linear', 'Linear', 'open Linear tickets'],
}
const SELECT = 'rounded-md border-gray-800 bg-gray-900 py-1 pr-7 pl-2 text-[13px] text-gray-100 focus:border-violet-500 focus:ring-violet-500/30'

function duration(s: number) {
  return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s} s`
}
function countdown(s: number) {
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
function Dot({ status }: { status: 'ok' | 'fail' | 'run' | 'none' }) {
  const color = status === 'ok' ? 'bg-green-500' : status === 'fail' ? 'bg-red-600' : status === 'run' ? 'animate-pulse bg-violet-500' : 'bg-gray-600'
  return <span className={`size-1.5 shrink-0 rounded-full ${color}`} />
}

type Live = Routine & { running: number }

export function AgentRoutinesVariant1Dark({
  routines = DEFAULT_ROUTINES,
  timezone = 'Asia/Bangkok',
  runsThisWeek = 37,
  runSeconds = 4,
  onToggle,
  onCreate,
  className = '',
}: AgentRoutinesVariant1DarkProps) {
  const [list, setList] = useState<Live[]>(() => routines.map((r) => ({ ...r, running: 0 })))
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [when, setWhen] = useState('weekday')
  const [what, setWhat] = useState('digest')
  const [where, setWhere] = useState('growth')
  const [toast, setToast] = useState('Routines run as you, with the connectors you have granted.')

  // One clock drives every countdown; a routine that reaches zero runs for `runSeconds`.
  useEffect(() => {
    const id = setInterval(() => {
      setList((rows) =>
        rows.map((r) => {
          if (r.running) {
            if (r.running < runSeconds) return { ...r, running: r.running + 1 }
            const run: RoutineRun = { when: 'Just now', status: 'ok', seconds: 41, summary: r.destination === '#support' ? 'Posted a summary of 9 tickets' : 'Completed · output delivered' }
            return { ...r, running: 0, nextIn: r.period, runs: [run, ...r.runs] }
          }
          if (!r.active) return r
          return r.nextIn <= 1 ? { ...r, nextIn: 0, running: 1 } : { ...r, nextIn: r.nextIn - 1 }
        }),
      )
    }, 1000)
    return () => clearInterval(id)
  }, [runSeconds])

  function toggle(id: string) {
    const current = list.find((r) => r.id === id)
    if (!current) return
    const next = { ...current, active: !current.active }
    setList((rows) => rows.map((r) => (r.id === id ? { ...r, active: next.active } : r)))
    onToggle?.(next)
  }

  function create(e: FormEvent) {
    e.preventDefault()
    const w = WHEN[when]
    const t = WHAT[what]
    const d = WHERE[where]
    const routine: Routine = {
      id: `${when}-${what}-${where}-${list.length}`,
      schedule: w[0],
      task: `${t[0]} ${d[0]}`,
      destination: d[1],
      connectors: t[1] === d[2] ? [t[1]] : [t[1], d[2]],
      nextIn: Math.min(w[1], 1980),
      period: w[1],
      active: true,
      runs: [],
    }
    setList((rows) => [...rows, { ...routine, running: 0 }])
    setToast(`Routine created · ${w[0].toLowerCase()}, ${t[0]} ${d[0]} ${d[1]}`)
    onCreate?.(routine)
  }

  const active = list.filter((r) => r.active).length
  // Runs that finished while this card was open count toward the week.
  const week = runsThisWeek + list.reduce((n, r) => n + r.runs.filter((x) => x.when === 'Just now').length, 0)

  const content = (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className}`} aria-label="Agent routines">
      <header className="flex items-start justify-between gap-3 border-b border-gray-800 px-4 py-3.5">
        <div>
          <h2 className="text-sm font-medium text-gray-100">Routines</h2>
          <p className="mt-0.5 text-xs text-gray-400">
            {active} active · {list.length - active} paused · times in {timezone}
          </p>
        </div>
        <p className="shrink-0 text-right text-xs whitespace-nowrap text-gray-400">
          This week<span className="block text-sm font-medium text-gray-100 tabular-nums">{week} runs</span>
        </p>
      </header>

      <ul className="divide-y divide-gray-800">
        {list.map((r) => {
          const last = r.runs[0]
          const ex = !!open[r.id]
          const tone = r.active ? 'text-gray-100' : 'text-gray-400'
          return (
            <li key={r.id} className="px-4 py-3.5">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={r.active}
                  aria-label={`${r.active ? 'Pause' : 'Resume'} routine`}
                  onClick={() => toggle(r.id)}
                  className={`group mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${r.active ? 'bg-violet-500' : 'bg-gray-700'} focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none`}
                >
                  <span className={`size-4 rounded-full bg-white shadow-sm transition-transform ${r.active ? 'translate-x-4' : ''}`} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] ${r.active ? 'text-gray-300' : 'text-gray-400'}`}>
                    <span className={`font-medium ${tone}`}>{r.schedule}</span>, {r.task}{' '}
                    <span className={`${/^#|-/.test(r.destination) ? 'font-mono text-xs ' : ''}${tone}`}>{r.destination}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {r.connectors.map((c) => (
                      <span key={c} className="rounded border border-gray-800 px-1.5 text-[11px]/5 text-gray-400">
                        {c}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400 tabular-nums">
                    {r.running ? (
                      <span className="flex items-center gap-1.5 text-violet-300">
                        <Dot status="run" />
                        Running · {r.running} s
                      </span>
                    ) : last ? (
                      <span className="flex items-center gap-1.5">
                        <Dot status={last.status} />
                        {last.status === 'ok' ? 'Succeeded' : 'Failed'} {last.when.replace(/^(Today|Yesterday|Just now)/, (m) => m.toLowerCase())} · {duration(last.seconds)}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Dot status="none" />
                        No runs yet
                      </span>
                    )}
                    <span>
                      {!r.active ? (
                        'Paused'
                      ) : r.running ? (
                        'Next run queued'
                      ) : (
                        <>
                          Next in <span className="text-gray-100">{countdown(r.nextIn)}</span>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      aria-expanded={ex}
                      onClick={() => setOpen((o) => ({ ...o, [r.id]: !o[r.id] }))}
                      className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                    >
                      History
                      <svg className={`size-3.5 transition-transform ${ex ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                  {ex &&
                    (r.runs.length === 0 ? (
                      <p className="mt-3 rounded-lg border border-dashed border-gray-800 px-3 py-2 text-xs text-gray-400">History appears after the first run.</p>
                    ) : (
                      <ol className="mt-3 divide-y divide-gray-800 rounded-lg border border-gray-800 text-xs">
                        {r.runs.map((x, i) => (
                          <li key={`${x.when}-${i}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 px-3 py-2">
                            <Dot status={x.status} />
                            <span className="min-w-0">
                              <span className="text-gray-100">{x.when}</span>
                              <span className="block truncate text-gray-400">{x.summary}</span>
                            </span>
                            <span className="text-gray-400 tabular-nums">{duration(x.seconds)}</span>
                          </li>
                        ))}
                      </ol>
                    ))}
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <form className="border-t border-gray-800 bg-gray-800/60 px-4 py-3.5" onSubmit={create}>
        <p className="text-xs font-medium text-gray-400">New routine</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[13px] text-gray-300">
          <span>Every</span>
          <label className="sr-only" htmlFor="ar-when">
            Schedule
          </label>
          <select id="ar-when" value={when} onChange={(e) => setWhen(e.target.value)} className={SELECT}>
            {Object.entries(WHEN).map(([k, v]) => (
              <option key={k} value={k}>
                {v[2]}
              </option>
            ))}
          </select>
          <span className="-ml-1">,</span>
          <label className="sr-only" htmlFor="ar-what">
            Task
          </label>
          <select id="ar-what" value={what} onChange={(e) => setWhat(e.target.value)} className={SELECT}>
            {Object.entries(WHAT).map(([k, v]) => (
              <option key={k} value={k}>
                {v[0]}
              </option>
            ))}
          </select>
          <span>and</span>
          <label className="sr-only" htmlFor="ar-where">
            Destination
          </label>
          <select id="ar-where" value={where} onChange={(e) => setWhere(e.target.value)} className={SELECT}>
            {Object.entries(WHERE).map(([k, v]) => (
              <option key={k} value={k}>
                {v[3]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="ml-auto inline-flex h-8 items-center rounded-lg bg-violet-500 px-3 text-[13px] font-medium text-white hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
          >
            Create
          </button>
        </div>
        <p className="mt-2 text-xs text-gray-400" role="status">
          {toast}
        </p>
      </form>
    </section>
  )

  return content
}
