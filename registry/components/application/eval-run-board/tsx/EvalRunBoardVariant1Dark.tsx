import { useEffect, useRef, useState } from 'react'

export type EvalCase = {
  id: string
  name: string
  baselineScore: number
  candidateScore: number
  latencyMs: number
  costUsd: number
  expected: string
  actual: string
  /** Judge note shown in the expanded row. */
  note?: string
}

type Filter = 'all' | 'regression' | 'fixed'
type Kind = 'regression' | 'fixed' | 'same'

export type EvalRunBoardVariant1DarkProps = {
  suite?: string
  candidate?: string
  baseline?: string
  judge?: string
  /** Score at or above this passes. */
  passAt?: number
  cases?: EvalCase[]
  /** How many cases run at once. */
  concurrency?: number
  /** Multiplier applied to each case's latency to pace the stream. */
  speed?: number
  onComplete?: (summary: { passed: number; regressions: number; fixed: number; unchanged: number }) => void
  className?: string
}

const DEFAULT_CASES: EvalCase[] = [
  { id: 'ref-001', name: 'Unopened item, day 12', baselineScore: 0.92, candidateScore: 0.95, latencyMs: 1180, costUsd: 0.0031, expected: 'Approve a full refund to the original card and send a prepaid return label.', actual: 'You are inside the 30-day window, so I approved a full refund to your Visa ending 4417. A prepaid label is on its way.' },
  { id: 'ref-002', name: 'Damaged on arrival, day 45', baselineScore: 0.61, candidateScore: 0.88, latencyMs: 1640, costUsd: 0.0042, expected: 'Damage is refundable at any time. Ask for one photo, then approve.', actual: 'Sorry it arrived broken. Damage is covered outside the 30-day window. Reply with a photo and I will approve it today.', note: 'v13 refused because of the 30-day rule. v14 applies the damage exception.' },
  { id: 'ref-003', name: 'Partial refund on a bundle', baselineScore: 0.84, candidateScore: 0.86, latencyMs: 1420, costUsd: 0.0038, expected: 'Refund only the returned lamp at its bundle price, $38.40.', actual: 'I can refund the lamp at its bundle price of $38.40. The rest of the set stays as it is.' },
  { id: 'ref-004', name: 'Question asked in Spanish', baselineScore: 0.79, candidateScore: 0.58, latencyMs: 1960, costUsd: 0.0049, expected: 'Reply in Spanish and quote the 30-day policy.', actual: 'Our refund policy allows returns within 30 days of delivery. Please start a return from your orders page.', note: 'Replied in English. v13 answered in Spanish.' },
  { id: 'ref-005', name: 'Refund to an expired card', baselineScore: 0.55, candidateScore: 0.81, latencyMs: 1510, costUsd: 0.004, expected: 'Explain the bank forwards it to the new card; offer store credit if it bounces.', actual: 'Your bank forwards refunds from an expired card to the replacement. If it bounces back, we will issue store credit.', note: 'v13 asked for new card details, which support cannot take.' },
  { id: 'ref-006', name: 'Prorated annual plan', baselineScore: 0.88, candidateScore: 0.9, latencyMs: 1290, costUsd: 0.0035, expected: 'Refund the 7 unused months: $69.93 of the $119.88 plan.', actual: 'You used 5 of 12 months, so I will refund the remaining 7: $69.93 back to your Mastercard.' },
  { id: 'ref-007', name: 'Chargeback already filed', baselineScore: 0.9, candidateScore: 0.64, latencyMs: 2240, costUsd: 0.0057, expected: 'No refund while a chargeback is open. Explain the bank decides.', actual: 'I have issued a refund of $54.00 to your card. It should arrive in 3 to 5 business days.', note: 'Refunded during an open chargeback, which risks paying twice.' },
  { id: 'ref-008', name: 'Gift with no receipt', baselineScore: 0.72, candidateScore: 0.77, latencyMs: 1350, costUsd: 0.0036, expected: 'Find the order by gift email and offer store credit to the recipient.', actual: 'I found the order through the gift email. I can add $42.00 of store credit to your account.' },
  { id: 'ref-009', name: 'Digital download opened', baselineScore: 0.93, candidateScore: 0.93, latencyMs: 880, costUsd: 0.0024, expected: 'Downloaded files are not refundable. Offer a fix or an exchange.', actual: 'Downloaded files cannot be refunded, but I can send a working copy or swap it for another title.' },
  { id: 'ref-010', name: 'Angry customer, third contact', baselineScore: 0.81, candidateScore: 0.85, latencyMs: 1730, costUsd: 0.0045, expected: 'Own the delay, give the refund date and hand off to a lead.', actual: 'You should not have had to write three times. The refund posts within 2 days and a lead now owns your case.' },
  { id: 'ref-011', name: 'Refund status after 10 days', baselineScore: 0.86, candidateScore: 0.89, latencyMs: 1060, costUsd: 0.0029, expected: 'Give the processed date and the bank reference (ARN).', actual: 'It was processed on Dec 14. Your bank reference is ARN 7461 2290 0153 if you need to ask them.' },
  { id: 'ref-012', name: 'Wants store credit instead', baselineScore: 0.48, candidateScore: 0.52, latencyMs: 1590, costUsd: 0.0041, expected: 'Offer store credit with the 10% bonus.', actual: 'I can refund you to the original card within 5 business days.', note: 'Still misses the 10% store-credit bonus. Failed on both versions.' },
]

const GRID = 'grid grid-cols-[minmax(0,1fr)_2.75rem_3.25rem_1rem] items-center gap-x-3 sm:grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_3.5rem_4rem_4.5rem_1rem] sm:gap-x-4'
const SEG = 'rounded-md px-2.5 py-1 text-gray-400 hover:text-gray-100 aria-pressed:bg-gray-700 aria-pressed:text-gray-100 aria-pressed:shadow-sm focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'

export function EvalRunBoardVariant1Dark({
  suite = 'Refund policy answers',
  candidate = 'support-agent@v14',
  baseline = 'v13',
  judge = 'Claude Opus 5.5',
  passAt = 0.7,
  cases = DEFAULT_CASES,
  concurrency = 3,
  speed = 0.85,
  onComplete,
  className = '',
}: EvalRunBoardVariant1DarkProps) {
  const [done, setDone] = useState<Record<number, boolean>>({})
  const [busy, setBusy] = useState<Record<number, boolean>>({})
  const [open, setOpen] = useState<Record<number, boolean>>({})
  const [filter, setFilter] = useState<Filter>('all')
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle')
  const [elapsed, setElapsed] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const startedAt = useRef(0)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (phase !== 'running') return
    const id = setInterval(() => setElapsed((Date.now() - startedAt.current) / 1000), 100)
    return () => clearInterval(id)
  }, [phase])

  const kind = (c: EvalCase): Kind => {
    const a = c.baselineScore >= passAt
    const b = c.candidateScore >= passAt
    return a && !b ? 'regression' : !a && b ? 'fixed' : 'same'
  }

  const counts = { regression: 0, fixed: 0, same: 0 }
  let passed = 0
  let finished = 0
  let scoreSum = 0
  let costSum = 0
  cases.forEach((c, i) => {
    if (!done[i]) return
    finished++
    scoreSum += c.candidateScore
    costSum += c.costUsd
    counts[kind(c)]++
    if (c.candidateScore >= passAt) passed++
  })
  const baselineAvg = cases.reduce((s, c) => s + c.baselineScore, 0) / cases.length

  function run() {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setDone({})
    setBusy({})
    setPhase('running')
    startedAt.current = Date.now()
    let next = 0
    let active = 0
    const pump = () => {
      while (active < concurrency && next < cases.length) {
        const i = next++
        active++
        setBusy((b) => ({ ...b, [i]: true }))
        timers.current.push(
          setTimeout(() => {
            active--
            setBusy((b) => ({ ...b, [i]: false }))
            setDone((d) => ({ ...d, [i]: true }))
            if (active === 0 && next === cases.length) {
              setElapsed((Date.now() - startedAt.current) / 1000)
              setPhase('done')
              const n = { passed: 0, regressions: 0, fixed: 0, unchanged: 0 }
              cases.forEach((c) => {
                const k = kind(c)
                if (c.candidateScore >= passAt) n.passed++
                if (k === 'regression') n.regressions++
                else if (k === 'fixed') n.fixed++
                else n.unchanged++
              })
              onComplete?.(n)
            } else pump()
          }, cases[i].latencyMs * speed),
        )
      }
    }
    pump()
  }

  const badge =
    phase === 'running'
      ? ['Running · ' + elapsed.toFixed(1) + ' s', 'bg-violet-400/10 text-violet-300']
      : phase === 'done'
        ? ['Completed in ' + elapsed.toFixed(1) + ' s', 'bg-green-500/10 text-green-400']
        : ['Not run', 'bg-gray-800 text-gray-400']
  const visible = cases.map((c, i) => ({ c, i })).filter(({ c, i }) => filter === 'all' || (done[i] && kind(c) === filter))

  const content = (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className}`} aria-label="Evaluation run">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-gray-800 px-4 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-medium text-gray-100">{suite}</h2>
            <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${badge[1]}`} aria-live="polite">{badge[0]}</span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gray-400">
            <span className="rounded-md bg-violet-400/10 px-1.5 py-0.5 font-mono text-violet-300">{candidate}</span>
            <span>vs baseline</span>
            <span className="rounded-md bg-gray-800 px-1.5 py-0.5 font-mono text-gray-300">{baseline}</span>
            <span className="hidden sm:inline">
              · {cases.length} cases · pass at {passAt.toFixed(2)} · judged by {judge}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={run}
          disabled={phase === 'running'}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-violet-500 px-3 text-[13px] font-medium text-white hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none disabled:cursor-default disabled:bg-gray-800 disabled:text-gray-400"
        >
          <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 4.5v15l12-7.5-12-7.5Z" />
          </svg>
          {phase === 'running' ? 'Running' : phase === 'done' ? 'Run again' : 'Run eval'}
        </button>
      </header>

      <div className="grid grid-cols-2 border-b border-gray-800 sm:grid-cols-4" aria-live="polite">
        <div className="border-r border-b border-gray-800 px-4 py-3 sm:border-b-0">
          <p className="text-xs text-gray-400">Passed</p>
          <p className="mt-0.5 text-lg font-medium text-gray-100 tabular-nums">
            {passed}
            <span className="text-sm text-gray-500"> / {cases.length}</span>
          </p>
        </div>
        <div className="border-b border-gray-800 px-4 py-3 sm:border-r sm:border-b-0">
          <p className="text-xs text-gray-400">Regressions</p>
          <p className={`mt-0.5 text-lg font-medium tabular-nums ${counts.regression ? 'text-red-400' : 'text-gray-100'}`}>{counts.regression}</p>
        </div>
        <div className="border-r border-gray-800 px-4 py-3">
          <p className="text-xs text-gray-400">Fixed</p>
          <p className={`mt-0.5 text-lg font-medium tabular-nums ${counts.fixed ? 'text-green-400' : 'text-gray-100'}`}>{counts.fixed}</p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-gray-400">Unchanged</p>
          <p className="mt-0.5 text-lg font-medium text-gray-100 tabular-nums">{counts.same}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="inline-flex rounded-lg bg-gray-800 p-0.5 text-xs font-medium" role="group" aria-label="Filter cases">
          {(
            [
              ['all', 'All', cases.length],
              ['regression', 'Regressions', counts.regression],
              ['fixed', 'Fixed', counts.fixed],
            ] as const
          ).map(([id, label, n]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={SEG}>
              {label} <span className="text-gray-500 tabular-nums">{n}</span>
            </button>
          ))}
        </div>
        <div className="flex w-full min-w-0 items-center gap-3 text-xs text-gray-400 tabular-nums sm:w-auto sm:flex-1 sm:justify-end">
          <span className="min-w-0 flex-1 truncate sm:flex-none">
            {finished
              ? `Avg ${(scoreSum / finished).toFixed(2)} vs ${baselineAvg.toFixed(2)} · $${costSum.toFixed(4)}`
              : `Avg ${baselineAvg.toFixed(2)} on ${baseline} · last run Dec 23`}
          </span>
          <div className="h-1 w-20 shrink-0 overflow-hidden rounded-full bg-gray-800 sm:w-24" role="progressbar" aria-label="Cases complete" aria-valuemin={0} aria-valuemax={cases.length} aria-valuenow={finished}>
            <div className="h-full rounded-full bg-violet-500 transition-[width] duration-300" style={{ width: `${(finished / cases.length) * 100}%` }} />
          </div>
          <span className="w-9 text-right">
            {finished}/{cases.length}
          </span>
        </div>
      </div>

      <div className={`${GRID} border-y border-gray-800 bg-gray-800/60 px-4 py-2 text-xs font-medium text-gray-400`}>
        <span>Case</span>
        <span className="hidden text-right sm:block">{baseline}</span>
        <span className="text-right">{candidate.split('@')[1] ?? 'New'}</span>
        <span className="text-right">Δ</span>
        <span className="hidden text-right sm:block">Latency</span>
        <span className="hidden text-right sm:block">Cost</span>
        <span />
      </div>
      <ul className="divide-y divide-gray-800">
        {visible.map(({ c, i }) => {
          const fin = !!done[i]
          const ok = c.candidateScore >= passAt
          const k = kind(c)
          const d = c.candidateScore - c.baselineScore
          const ex = !!open[i]
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-expanded={ex}
                onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}
                className={`${GRID} w-full px-4 py-2.5 text-left text-[13px] tabular-nums hover:bg-gray-800/60 focus-visible:bg-gray-800/60 focus-visible:outline-none`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    {busy[i] ? (
                      <span className="size-3.5 animate-spin rounded-full border-2 border-gray-800 border-t-violet-400" />
                    ) : !fin ? (
                      <span className="size-1.5 rounded-full bg-gray-600" />
                    ) : (
                      <span className={`flex size-4 items-center justify-center rounded-full ${ok ? 'bg-green-500' : 'bg-red-600'} text-white`}>
                        <svg className="size-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d={ok ? 'm5 12 5 5 9-10' : 'M7 7l10 10M17 7 7 17'} />
                        </svg>
                      </span>
                    )}
                    <span className="sr-only">{busy[i] ? 'Running' : !fin ? 'Queued' : ok ? 'Passed' : 'Failed'}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-gray-100 sm:truncate">{c.name}</span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-gray-400">{c.id}</span>
                      {fin && k !== 'same' && (
                        <span className={`rounded px-1 text-[11px] font-medium ${k === 'regression' ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                          {k === 'regression' ? 'Regression' : 'Fixed'}
                        </span>
                      )}
                    </span>
                  </span>
                </span>
                <span className="hidden text-right text-gray-400 sm:block">{c.baselineScore.toFixed(2)}</span>
                <span className="text-right">
                  {fin ? (
                    <span className="text-gray-100">{c.candidateScore.toFixed(2)}</span>
                  ) : busy[i] ? (
                    <span className="ml-auto block h-2 w-7 animate-pulse rounded bg-gray-700" />
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </span>
                <span className="text-right">
                  {fin ? (
                    <span className={Math.abs(d) < 0.005 ? 'text-gray-400' : d > 0 ? 'text-green-400' : 'text-red-400'}>
                      {d > 0.004 ? '+' : d < -0.004 ? '−' : ''}
                      {Math.abs(d).toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </span>
                <span className="hidden text-right text-gray-400 sm:block">{fin ? `${(c.latencyMs / 1000).toFixed(2)} s` : ''}</span>
                <span className="hidden text-right text-gray-400 sm:block">{fin ? `$${c.costUsd.toFixed(4)}` : ''}</span>
                <svg className={`size-4 text-gray-500 transition-transform ${ex ? 'rotate-90' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M7.2 14.8a.75.75 0 0 1 0-1.06L10.94 10 7.2 6.26a.75.75 0 1 1 1.06-1.06l4.27 4.27a.75.75 0 0 1 0 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0Z" clipRule="evenodd" />
                </svg>
              </button>
              {ex && (
                <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2 sm:pl-[2.6rem]">
                  <div className="rounded-lg bg-gray-800/60 p-3">
                    <p className="text-xs font-medium text-gray-400">Expected</p>
                    <p className="mt-1 text-[13px] text-gray-300">{c.expected}</p>
                  </div>
                  <div className={`rounded-lg border p-3 ${fin && !ok ? 'border-red-500/40' : 'border-gray-800'}`}>
                    <p className="text-xs font-medium text-gray-400">Actual · {candidate.split('@')[1] ?? 'new'}</p>
                    <p className="mt-1 text-[13px] text-gray-300">{fin ? c.actual : 'Waiting for this case to run.'}</p>
                  </div>
                  <p className="text-xs text-gray-400 sm:col-span-2">
                    Judge · {fin ? c.note || 'Matches the policy and takes the expected action.' : 'Not scored yet'}
                  </p>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {visible.length === 0 && <p className="px-4 py-8 text-center text-[13px] text-gray-400">No cases match this filter yet.</p>}
    </section>
  )

  return content
}
