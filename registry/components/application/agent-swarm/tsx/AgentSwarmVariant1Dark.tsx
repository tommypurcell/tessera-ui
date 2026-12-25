import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

export type AgentSwarmStatus = 'queued' | 'thinking' | 'tool' | 'waiting' | 'done'
export type AgentSwarmLane = {
  name: string
  /** Short model id shown in the chip, e.g. "opus-5.5". */
  model: string
  /** Tokens and cost the lane ends the run with; both tick up while it is busy. */
  tokens: number
  cost: number
}
/** One change on the timeline: at `ms`, lane `lane` switches to `status` with a new step line. */
export type AgentSwarmEvent = {
  ms: number
  lane: number
  status: AgentSwarmStatus
  step: string
  /** Lane that handed this work off; draws a connector between the two lanes. */
  from?: number
}

export type AgentSwarmVariant1DarkProps = {
  title?: string
  repo?: string
  lanes?: AgentSwarmLane[]
  events?: AgentSwarmEvent[]
  /** When the last event settles and the summary row appears. */
  endMs?: number
  /** Wall-clock length the summary reports, in seconds. */
  reportedSeconds?: number
  /** Loop the run on its own (hero/demo use). Otherwise it waits for Replay. */
  autoplay?: boolean
  loopMs?: number
  className?: string
}

const DEFAULT_LANES: AgentSwarmLane[] = [
  { name: 'Orchestrator', model: 'opus-5.5', tokens: 5240, cost: 0.14 },
  { name: 'Researcher', model: 'gemini-3-pro', tokens: 6980, cost: 0.09 },
  { name: 'Coder', model: 'gpt-5.2', tokens: 4610, cost: 0.06 },
  { name: 'Reviewer', model: 'haiku-5', tokens: 1590, cost: 0.02 },
]

const DEFAULT_EVENTS: AgentSwarmEvent[] = [
  { ms: 0, lane: 0, status: 'thinking', step: 'Splitting the task into 3 briefs' },
  { ms: 900, lane: 0, status: 'tool', step: 'write_file("briefs/research.md")' },
  { ms: 1600, lane: 0, status: 'waiting', step: 'Waiting on Researcher' },
  { ms: 1600, lane: 1, status: 'thinking', step: 'Reading briefs/research.md', from: 0 },
  { ms: 2400, lane: 1, status: 'tool', step: 'web.search("usage pricing 2026")' },
  { ms: 3400, lane: 1, status: 'tool', step: 'fetch("linear.app/pricing")' },
  { ms: 4300, lane: 1, status: 'done', step: 'Found 6 competitors, 3 tiers each' },
  { ms: 4300, lane: 2, status: 'thinking', step: 'Planning PricingTable props', from: 1 },
  { ms: 5100, lane: 2, status: 'tool', step: 'edit("app/pricing/table.tsx")' },
  { ms: 6300, lane: 2, status: 'tool', step: 'run("pnpm test pricing")' },
  { ms: 7200, lane: 2, status: 'done', step: '+212 −18 in 4 files' },
  { ms: 7200, lane: 3, status: 'thinking', step: 'Checking copy against research', from: 2 },
  { ms: 8200, lane: 3, status: 'tool', step: 'review("PR #512")' },
  { ms: 9100, lane: 3, status: 'done', step: 'Approved with 3 notes' },
  { ms: 9100, lane: 0, status: 'thinking', step: 'Merging review notes', from: 3 },
  { ms: 10100, lane: 0, status: 'done', step: 'Opened PR #512 for review' },
]

const LOOK: Record<AgentSwarmStatus, [string, string, string]> = {
  queued: ['Queued', 'bg-gray-800/60 text-gray-400 ring-gray-700', 'bg-gray-600'],
  thinking: ['Thinking', 'bg-blue-500/10 text-blue-300 ring-blue-400/30', 'bg-blue-500 animate-pulse'],
  tool: ['Tool call', 'bg-gray-800 text-gray-300 ring-gray-700', 'bg-gray-100'],
  waiting: ['Waiting', 'bg-amber-500/10 text-amber-400 ring-amber-500/25', 'bg-amber-400'],
  done: ['Done', 'bg-green-500/10 text-green-400 ring-green-500/25', 'bg-green-500'],
}

function clock(seconds: number) {
  const s = Math.round(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Hand-off connector between two lane dots: bulges left, further for distant lanes.
function arcPoints(ya: number, yb: number, gap: number) {
  const bend = Math.max(3, 15 - 4 * gap)
  return [
    [25, ya],
    [bend, ya],
    [bend, yb],
    [25, yb],
  ]
}
function bezier(points: number[][], u: number) {
  const v = 1 - u
  const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]
  return [0, 1].map((axis) => points.reduce((sum, point, i) => sum + point[axis] * w[i], 0))
}

/**
 * Copy-and-own Tailwind component. Four agents working in parallel lanes: model chip, live step
 * line, ticking tokens and cost, status pill, a progress bar per lane, hand-off connectors between
 * lanes, and a summary row when the run settles. Loops with `autoplay`; otherwise Replay plays it once.
 */
export function AgentSwarmVariant1Dark({
  title = 'Ship the usage-based pricing page',
  repo = 'tessera/web',
  lanes = DEFAULT_LANES,
  events = DEFAULT_EVENTS,
  endMs = 10400,
  reportedSeconds = 134,
  autoplay = false,
  loopMs = 14000,
  className,
}: AgentSwarmVariant1DarkProps) {
  const [t, setT] = useState(autoplay ? 0 : endMs)
  const [playing, setPlaying] = useState(autoplay)
  const [laneY, setLaneY] = useState<number[]>([])
  const rootRef = useRef<HTMLElement>(null)
  const laneRefs = useRef<(HTMLLIElement | null)[]>([])
  const visible = useRef(true)

  // Busy windows per lane (thinking or tool call) drive tokens, cost and the bar.
  const busy = useMemo(() => {
    const windows: number[][][] = lanes.map(() => [])
    const open: (number | null)[] = lanes.map(() => null)
    events.forEach((e) => {
      const on = e.status === 'thinking' || e.status === 'tool'
      if (on && open[e.lane] === null) open[e.lane] = e.ms
      if (!on && open[e.lane] !== null) {
        windows[e.lane].push([open[e.lane] as number, e.ms])
        open[e.lane] = null
      }
    })
    return windows
  }, [lanes, events])

  useLayoutEffect(() => {
    const measure = () => setLaneY(laneRefs.current.map((li) => (li ? li.offsetTop + 23 : 0)))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [lanes.length])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (autoplay && reduced) {
      setPlaying(false)
      setT(endMs)
    }
    const node = rootRef.current
    if (!node || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => (visible.current = entry.isIntersecting))
    observer.observe(node)
    return () => observer.disconnect()
  }, [autoplay, endMs])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      if (!visible.current || document.hidden) return
      setT((now) => {
        if (autoplay) return now + 100 >= loopMs ? 0 : now + 100
        return Math.min(now + 100, endMs)
      })
    }, 100)
    return () => window.clearInterval(id)
  }, [playing, autoplay, loopMs, endMs])

  useEffect(() => {
    if (!autoplay && t >= endMs) setPlaying(false)
  }, [t, autoplay, endMs])

  const replay = () => {
    setT(0)
    setPlaying(true)
  }

  const done = t >= endMs
  const past = events.filter((e) => e.ms <= t)
  const handoffs = past.filter((e) => e.from !== undefined)

  return (
    <section ref={rootRef} className={`rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`} aria-label="Agent swarm run">
      <header className="flex items-start justify-between gap-3 border-b border-gray-800 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-gray-100 sm:truncate">{title}</h2>
          <p className="mt-0.5 text-xs text-gray-400">
            Swarm · {lanes.length} agents · <span className="font-mono">{repo}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${done ? 'bg-green-500/10 text-green-400' : 'bg-blue-500/10 text-blue-300'}`}
            aria-live="polite"
          >
            {done ? 'Completed' : 'Running'}
          </span>
          <span className="w-8 text-right text-xs text-gray-400 tabular-nums" aria-label="Elapsed time">
            {clock((Math.min(t, endMs) / endMs) * reportedSeconds)}
          </span>
          <button
            type="button"
            onClick={replay}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-gray-800 px-2 text-xs font-medium text-gray-300 hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
            aria-label="Replay the run"
          >
            <svg className="size-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <path d="M3 1.8v8.4a.6.6 0 0 0 .9.5l6.6-4.2a.6.6 0 0 0 0-1L3.9 1.3a.6.6 0 0 0-.9.5Z" />
            </svg>
            <span className="hidden sm:inline">Replay</span>
          </button>
        </div>
      </header>

      <div className="relative">
        <svg className="pointer-events-none absolute top-0 left-0 h-full w-12 overflow-visible" aria-hidden="true">
          {laneY.length > 0 &&
            handoffs.map((e) => {
              const from = e.from as number
              const points = arcPoints(laneY[from], laneY[e.lane], Math.abs(e.lane - from))
              const age = t - e.ms
              const [x, y] = bezier(points, Math.min(age / 600, 1))
              const d = `M${points[0].join(' ')}C${points.slice(1).map((p) => p.join(' ')).join(' ')}`
              return (
                <g key={`${e.ms}-${e.lane}`}>
                  <path
                    d={d}
                    fill="none"
                    strokeWidth={1.5}
                    pathLength={1}
                    className={age < 1500 ? 'stroke-blue-500' : 'stroke-gray-600'}
                    style={{ strokeDasharray: 1, strokeDashoffset: Math.max(0, 1 - age / 500), transition: 'stroke-dashoffset 100ms linear' }}
                  />
                  {age < 700 ? <circle cx={x} cy={y} r={3} className="fill-blue-500" /> : null}
                </g>
              )
            })}
        </svg>
        <ol className="divide-y divide-gray-800" aria-label="Agents">
          {lanes.map((lane, i) => {
            const last = past.filter((e) => e.lane === i).pop()
            const status: AgentSwarmStatus = last?.status ?? 'queued'
            const [label, pill, dot] = LOOK[status]
            let total = 0
            let worked = 0
            busy[i].forEach(([a, b]) => {
              total += b - a
              worked += Math.max(0, Math.min(t, b) - a)
            })
            const f = total ? worked / total : 0
            return (
              <li key={lane.name} ref={(li) => void (laneRefs.current[i] = li)} className="relative py-3 pr-4 pl-12">
                <span className={`absolute top-[19px] left-[21px] size-2 rounded-full ring-4 ring-gray-900 ${dot}`} aria-hidden="true" />
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-100">{lane.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${pill}`}>{label}</span>
                  <span className="ml-auto text-xs whitespace-nowrap text-gray-400 tabular-nums">
                    {Math.round(lane.tokens * f).toLocaleString('en-US')}
                    <span className="hidden sm:inline"> tokens</span> · <span className="text-gray-100">${(lane.cost * f).toFixed(2)}</span>
                  </span>
                </div>
                <div className="mt-1 flex min-w-0 items-center gap-2">
                  <span className="shrink-0 rounded border border-gray-800 px-1 font-mono text-[11px] leading-4 text-gray-400">{lane.model}</span>
                  <p className="min-w-0 truncate font-mono text-xs text-gray-400">{last?.step ?? 'Waiting for a brief'}</p>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-800" aria-hidden="true">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${f * 100}%` }} />
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      <footer className="flex items-center gap-1.5 border-t border-gray-800 px-4 py-2.5 text-xs text-gray-400" aria-live="polite">
        {done ? (
          <>
            <svg className="size-3.5 shrink-0 text-green-400" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-7" />
            </svg>
            <span className="min-w-0 truncate tabular-nums">
              <span className="font-medium text-gray-100">{lanes.length} agents</span> · {Math.floor(reportedSeconds / 60)}m{' '}
              {reportedSeconds % 60}s · {lanes.reduce((sum, l) => sum + l.tokens, 0).toLocaleString('en-US')} tokens · $
              {lanes.reduce((sum, l) => sum + l.cost, 0).toFixed(2)}
            </span>
          </>
        ) : (
          <span className="min-w-0 truncate">Orchestrator splits the work and merges the results</span>
        )}
      </footer>
    </section>
  )
}
