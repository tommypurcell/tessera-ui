import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type AgentTimelineSpanKind = 'think' | 'tool' | 'wait'
export type AgentTimelineSpan = { lane: number; kind: AgentTimelineSpanKind; start: number; end: number; detail: string }
export type AgentTimelineHandoff = { at: number; from: number; to: number }
export type AgentTimelineLane = { name: string; model: string }

export type AgentTimelineVariant1DarkProps = {
  title?: string
  runId?: string
  summary?: string
  lanes?: AgentTimelineLane[]
  spans?: AgentTimelineSpan[]
  handoffs?: AgentTimelineHandoff[]
  /** Run length in seconds. */
  duration?: number
  /** Start playing on mount (off under Reduce Motion). */
  autoPlay?: boolean
  className?: string
}

const DEFAULT_LANES: AgentTimelineLane[] = [
  { name: 'Orchestrator', model: 'opus-5.5' },
  { name: 'Researcher', model: 'gemini-3-pro' },
  { name: 'Coder', model: 'gpt-5.2' },
  { name: 'Reviewer', model: 'haiku-5' },
]

const DEFAULT_SPANS: AgentTimelineSpan[] = [
  { lane: 0, kind: 'think', start: 0, end: 3.5, detail: 'Read the bug report' },
  { lane: 0, kind: 'tool', start: 3.5, end: 5, detail: 'create_tasks(3)' },
  { lane: 0, kind: 'wait', start: 5, end: 33, detail: 'Waiting on 3 agents' },
  { lane: 0, kind: 'think', start: 33, end: 36, detail: 'Merge the findings' },
  { lane: 0, kind: 'tool', start: 36, end: 39, detail: 'open_pr(#518)' },
  { lane: 1, kind: 'think', start: 5, end: 8, detail: 'Plan the repro' },
  { lane: 1, kind: 'tool', start: 8, end: 14, detail: 'browser.open("/checkout")' },
  { lane: 1, kind: 'tool', start: 14, end: 17, detail: 'logs.query("stripe 402")' },
  { lane: 2, kind: 'wait', start: 5, end: 17, detail: 'Waiting for a repro' },
  { lane: 2, kind: 'think', start: 17, end: 20, detail: 'Find the retry path' },
  { lane: 2, kind: 'tool', start: 20, end: 26, detail: 'edit("checkout/submit.ts")' },
  { lane: 2, kind: 'tool', start: 26, end: 28.5, detail: 'run("pnpm test checkout")' },
  { lane: 3, kind: 'wait', start: 5, end: 28.5, detail: 'Waiting for a diff' },
  { lane: 3, kind: 'think', start: 28.5, end: 31, detail: 'Review the diff' },
  { lane: 3, kind: 'tool', start: 31, end: 33, detail: 'comment("PR #518")' },
]

const DEFAULT_HANDOFFS: AgentTimelineHandoff[] = [
  { at: 5, from: 0, to: 1 },
  { at: 17, from: 1, to: 2 },
  { at: 28.5, from: 2, to: 3 },
  { at: 33, from: 3, to: 0 },
]

const KIND: Record<AgentTimelineSpanKind, [string, string]> = {
  think: ['Thinking', 'fill-blue-500'],
  tool: ['Tool call', 'fill-gray-300'],
  wait: ['Waiting', 'fill-gray-800 stroke-gray-600'],
}
const ROW = 40
const BAR = 16

function clock(seconds: number) {
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * Copy-and-own Tailwind component. One agent run as an SVG swimlane chart: a lane per agent,
 * spans for thinking, tool calls and waiting, hand-off connectors, a playhead that sweeps the run
 * with play/pause and 1x/2x, and a tooltip on each span. No chart library.
 */
export function AgentTimelineVariant1Dark({
  title = 'Checkout 402 errors · triage',
  runId = 'run_4f2a9c',
  summary = '4 agents · 16,204 tokens · $0.27',
  lanes = DEFAULT_LANES,
  spans = DEFAULT_SPANS,
  handoffs = DEFAULT_HANDOFFS,
  duration = 40,
  autoPlay = true,
  className,
}: AgentTimelineVariant1DarkProps) {
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [width, setWidth] = useState(0)
  const [tip, setTip] = useState<{ span: AgentTimelineSpan; left: number; top: number } | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const clipId = `agent-timeline-played-${runId}`

  useLayoutEffect(() => {
    const plot = plotRef.current
    if (!plot) return
    const measure = () => setWidth(plot.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(plot)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) setT(duration * 0.6)
    setPlaying(autoPlay && !reduced)
  }, [autoPlay, duration])

  // Playback at ~30 fps while visible; holds a beat at the end, then loops.
  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = 0
    let hold = 0
    const step = (now: number) => {
      const dt = last ? Math.min(now - last, 100) / 1000 : 0
      if (!dt || dt >= 0.033) {
        last = now
        if (!document.hidden) {
          setT((current) => {
            if (current < duration) return Math.min(duration, current + dt * speed)
            hold += dt
            if (hold < 1.2) return current
            hold = 0
            return 0
          })
        }
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [playing, speed, duration])

  const x = (s: number) => (s / duration) * width
  const height = ROW * lanes.length
  const togglePlay = () => {
    if (!playing && t >= duration) setT(0)
    setPlaying(!playing)
  }

  const shapes = (
    <>
      {spans.map((s, i) => (
        <rect
          key={i}
          x={x(s.start) + 0.75}
          y={s.lane * ROW + (ROW - BAR) / 2}
          width={Math.max(x(s.end) - x(s.start) - 1.5, 2)}
          height={BAR}
          rx={3}
          className={KIND[s.kind][1]}
          strokeDasharray={s.kind === 'wait' ? '3 2' : undefined}
          onMouseMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            const plot = plotRef.current?.getBoundingClientRect()
            if (plot) setTip({ span: s, left: box.left - plot.left + box.width / 2, top: box.top - plot.top - 6 })
          }}
          onMouseLeave={() => setTip(null)}
        />
      ))}
      {handoffs.map((h, i) => (
        <g key={i}>
          <line x1={x(h.at)} x2={x(h.at)} y1={h.from * ROW + ROW / 2} y2={h.to * ROW + ROW / 2} className="stroke-gray-500" strokeWidth={1} />
          <circle cx={x(h.at)} cy={h.to * ROW + ROW / 2} r={2.5} className="fill-gray-500" />
        </g>
      ))}
    </>
  )

  return (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`} aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-gray-800 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-gray-100">{title}</h2>
          <p className="mt-0.5 text-xs text-gray-400 tabular-nums">
            <span className="font-mono">{runId}</span> · {summary}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="flex size-7 items-center justify-center rounded-md border border-gray-800 text-gray-300 hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <svg className="size-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="2.5" y="2" width="2.5" height="8" rx="0.6" />
                <rect x="7" y="2" width="2.5" height="8" rx="0.6" />
              </svg>
            ) : (
              <svg className="size-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <path d="M3 1.8v8.4a.6.6 0 0 0 .9.5l6.6-4.2a.6.6 0 0 0 0-1L3.9 1.3a.6.6 0 0 0-.9.5Z" />
              </svg>
            )}
          </button>
          <div role="radiogroup" aria-label="Playback speed" className="inline-flex rounded-lg bg-gray-800 p-0.5 text-xs font-medium">
            {[1, 2].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={speed === value}
                onClick={() => setSpeed(value)}
                className="rounded-md px-2 py-1 text-gray-400 tabular-nums hover:text-gray-100 aria-checked:bg-gray-900 aria-checked:text-gray-100 aria-checked:shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              >
                {value}x
              </button>
            ))}
          </div>
          <span className="w-[4.75rem] text-right text-xs text-gray-400 tabular-nums" aria-label="Playback position">
            {clock(t)} / {clock(duration)}
          </span>
        </div>
      </header>

      <div className="flex px-4 pt-3">
        <ul className="w-[5.75rem] shrink-0 sm:w-32" aria-hidden="true">
          {lanes.map((lane) => (
            <li key={lane.name} className="flex h-10 flex-col justify-center">
              <span className="truncate text-[13px] font-medium text-gray-100">{lane.name}</span>
              <span className="truncate font-mono text-[11px] text-gray-400">{lane.model}</span>
            </li>
          ))}
        </ul>
        <div ref={plotRef} className="relative min-w-0 flex-1">
          <svg className="block w-full overflow-visible" style={{ height: height + 24 }} role="img" aria-label={`Swimlane timeline of the run: ${lanes.length} agents over ${duration} seconds`}>
            {width > 0 ? (
              <>
                <g>
                  {Array.from({ length: Math.floor(duration / 10) + 1 }, (_, i) => i * 10).map((s) => (
                    <g key={s}>
                      <line x1={x(s)} x2={x(s)} y1={0} y2={height} className="stroke-gray-800" />
                      <text x={x(s)} y={height + 16} className="fill-gray-500 text-[11px] tabular-nums" textAnchor={s === 0 ? 'start' : s === duration ? 'end' : 'middle'}>
                        {s}s
                      </text>
                    </g>
                  ))}
                </g>
                <defs>
                  <clipPath id={clipId}>
                    <rect x={-4} y={-4} width={x(t) + 4} height={height + 8} />
                  </clipPath>
                </defs>
                <g opacity={0.3}>{shapes}</g>
                <g clipPath={`url(#${clipId})`} pointerEvents="none">
                  {shapes}
                </g>
                <g transform={`translate(${x(t)} 0)`}>
                  <line x1={0} x2={0} y1={-4} y2={height} className="stroke-blue-500" strokeWidth={1.5} />
                  <circle cx={0} cy={-4} r={3.5} className="fill-blue-500" />
                </g>
              </>
            ) : null}
          </svg>
          {tip ? (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-gray-100 px-2 py-1.5 text-[11px] whitespace-nowrap text-white shadow-sm"
              role="tooltip"
              style={{ left: tip.left, top: tip.top }}
            >
              <p className="font-medium">
                {lanes[tip.span.lane].name} · {KIND[tip.span.kind][0]} · {(tip.span.end - tip.span.start).toFixed(1)} s
              </p>
              <p className="font-mono text-gray-600">{tip.span.detail}</p>
            </div>
          ) : null}
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-gray-800 px-4 py-2.5 text-[11px] text-gray-400">
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-3 rounded-[2px] bg-blue-500" />
          Thinking
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-3 rounded-[2px] bg-gray-300" />
          Tool call
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-3 rounded-[2px] border border-dashed border-gray-700 bg-gray-800/60" />
          Waiting
        </span>
        <span className="flex items-center gap-1.5">
          <i className="relative h-2.5 w-px bg-gray-500">
            <b className="absolute -top-0.5 -left-[2px] size-[5px] rounded-full bg-gray-500" />
          </i>
          Handoff
        </span>
      </footer>
    </section>
  )
}
