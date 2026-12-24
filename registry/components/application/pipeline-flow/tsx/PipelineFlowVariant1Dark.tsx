import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type PipelineFlowNode = {
  id: string
  name: string
  /** Letter shown in the node's icon square. */
  glyph: string
  /** Unit after the counter, e.g. "webhooks". */
  unit: string
  count: number
}

export type PipelineFlowVariant1DarkProps = {
  title?: string
  sources?: PipelineFlowNode[]
  transform?: PipelineFlowNode & { detail: string }
  sinks?: PipelineFlowNode[]
  /** Sink whose wire the backpressure switch slows down. */
  backpressureSink?: string
  defaultBackpressure?: boolean
  onBackpressureChange?: (on: boolean) => void
  className?: string
}

const DEFAULT_SOURCES: PipelineFlowNode[] = [
  { id: 'stripe', name: 'Stripe events', glyph: 'S', unit: 'webhooks', count: 12480 },
  { id: 'postgres', name: 'Postgres', glyph: 'P', unit: 'row changes', count: 9316 },
  { id: 'app', name: 'App', glyph: 'A', unit: 'track() calls', count: 16408 },
]
const DEFAULT_TRANSFORM = { id: 'transform', name: 'Transform', glyph: 'T', unit: 'processed', count: 38204, detail: '3 models' }
const DEFAULT_SINKS: PipelineFlowNode[] = [
  { id: 'warehouse', name: 'Warehouse', glyph: 'W', unit: 'rows loaded', count: 36950 },
  { id: 'alerts', name: 'Alerts', glyph: '#', unit: 'sent to Slack', count: 214 },
]

type Wire = { id: string; d: string }
type Packet = { key: number; wire: string; d: number; n: number; x: number; y: number }

const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

/**
 * Copy-and-own Tailwind component. A live data pipeline: sources feed a transform that fans out to
 * sinks over curved SVG wires, packets travel the wires, node counters tick on arrival, and one
 * wire can be switched to backpressure (amber, slow, buffering).
 */
export function PipelineFlowVariant1Dark({
  title = 'Billing events pipeline',
  sources = DEFAULT_SOURCES,
  transform = DEFAULT_TRANSFORM,
  sinks = DEFAULT_SINKS,
  backpressureSink = 'warehouse',
  defaultBackpressure = false,
  onBackpressureChange,
  className,
}: PipelineFlowVariant1DarkProps) {
  const [backpressure, setBackpressure] = useState(defaultBackpressure)
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries([...sources, transform, ...sinks].map((n) => [n.id, n.count])),
  )
  const [wires, setWires] = useState<Wire[]>([])
  const [packets, setPackets] = useState<Packet[]>([])
  const [buffered, setBuffered] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({})
  const hot = useRef(backpressure)
  hot.current = backpressure

  // Curved wires from each source into the transform and from it out to each sink.
  useLayoutEffect(() => {
    const layout = () => {
      const stage = stageRef.current?.getBoundingClientRect()
      if (!stage) return
      const edge = (id: string, side: 'left' | 'right', dy = 0) => {
        const r = nodeRefs.current[id]?.getBoundingClientRect()
        return r ? [(side === 'right' ? r.right : r.left) - stage.left, r.top - stage.top + r.height / 2 + dy] : [0, 0]
      }
      const links: [string, number[], number[]][] = [
        ...sources.map((s, i): [string, number[], number[]] => [s.id, edge(s.id, 'right'), edge(transform.id, 'left', (i - 1) * 8)]),
        ...sinks.map((s, i): [string, number[], number[]] => [s.id, edge(transform.id, 'right', i ? 6 : -6), edge(s.id, 'left')]),
      ]
      setWires(
        links.map(([id, a, b]) => {
          const dx = (b[0] - a[0]) / 2
          return { id, d: `M${a[0]} ${a[1]}C${a[0] + dx} ${a[1]} ${b[0] - dx} ${b[1]} ${b[0]} ${b[1]}` }
        }),
      )
    }
    layout()
    window.addEventListener('resize', layout)
    return () => window.removeEventListener('resize', layout)
  }, [sources, sinks, transform.id])

  // Packet loop at ~30 fps while on screen; frozen under Reduce Motion.
  useEffect(() => {
    if (!wires.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let last = 0
    let clock = 0
    let key = 0
    let sinceAlert = 0
    let visible = true
    let live: Packet[] = []
    const spawnAt: Record<string, number> = Object.fromEntries(sources.map((s, i) => [s.id, 0.2 + i * 0.4]))
    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    if (stageRef.current) observer.observe(stageRef.current)
    const add = (wire: string, n = 6 + Math.round(Math.random() * 18)) => live.push({ key: key++, wire, d: 0, n, x: -9, y: -9 })
    const bump = (id: string, n: number) => setCounts((c) => ({ ...c, [id]: c[id] + n }))
    const step = (now: number) => {
      frame = requestAnimationFrame(step)
      if (!visible || document.hidden) return void (last = 0)
      const dt = last ? Math.min(now - last, 100) / 1000 : 0
      if (dt && dt < 0.033) return
      last = now
      clock += dt
      sources.forEach((s) => {
        if (clock >= spawnAt[s.id]) {
          add(s.id)
          spawnAt[s.id] = clock + 0.35 + Math.random() * 0.5
        }
      })
      live = live.filter((p) => {
        const path = pathRefs.current[p.wire]
        if (!path) return false
        const slow = hot.current && p.wire === backpressureSink
        p.d += dt * (slow ? 26 : 96)
        if (p.d < path.getTotalLength()) {
          const pt = path.getPointAtLength(p.d)
          p.x = pt.x
          p.y = pt.y
          return true
        }
        if (sources.some((s) => s.id === p.wire)) {
          bump(transform.id, p.n)
          const queued = live.filter((q) => q.wire === backpressureSink).length
          if (hot.current && queued >= 7) setBuffered((b) => b + p.n)
          else add(backpressureSink)
          sinceAlert += 1
          const other = sinks.find((s) => s.id !== backpressureSink)
          if (sinceAlert >= 4 && other) {
            sinceAlert = 0
            add(other.id, 1)
          }
        } else bump(p.wire, p.n)
        return false
      })
      setPackets(live.map((p) => ({ ...p })))
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [wires, sources, sinks, transform.id, backpressureSink])

  const toggle = () => {
    const next = !backpressure
    setBackpressure(next)
    if (!next) setBuffered(0)
    onBackpressureChange?.(next)
  }

  const node = (n: PipelineFlowNode, hotNode = false) => (
    <div
      key={n.id}
      ref={(el) => void (nodeRefs.current[n.id] = el)}
      role="listitem"
      className={`rounded-lg border bg-gray-900 px-2 py-2 transition-colors sm:px-2.5 ${hotNode ? 'border-amber-500' : 'border-gray-800'}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="hidden size-5 shrink-0 items-center justify-center rounded bg-gray-800 font-mono text-[10px] font-medium text-gray-400 sm:flex" aria-hidden="true">
          {n.glyph}
        </span>
        <span className="truncate text-xs font-medium text-gray-100 sm:text-[13px]">{n.name}</span>
      </div>
      <p className="mt-0.5 truncate text-xs text-gray-400">
        <span className="text-gray-100 tabular-nums">{fmt(counts[n.id])}</span>
        <span className="hidden sm:inline"> {n.unit}</span>
      </p>
    </div>
  )

  return (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`} aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-gray-800 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-gray-100">{title}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-400">
            <span className="size-1.5 rounded-full bg-green-500" aria-hidden="true" />
            Live · <span className="tabular-nums">1,284</span> events/min
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-300">Backpressure on {sinks.find((s) => s.id === backpressureSink)?.name}</span>
          <button
            type="button"
            role="switch"
            aria-checked={backpressure}
            aria-label="Backpressure"
            onClick={toggle}
            className="group relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-gray-700 transition-colors aria-checked:bg-amber-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
          >
            <span className="ml-0.5 size-4 rounded-full bg-gray-900 shadow-sm transition-transform group-aria-checked:translate-x-4" />
          </button>
        </div>
      </header>

      <div ref={stageRef} className="relative px-3 py-5 sm:px-4">
        <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true">
          {wires.map((w) => {
            const isHot = backpressure && w.id === backpressureSink
            return (
              <path
                key={w.id}
                ref={(el) => void (pathRefs.current[w.id] = el)}
                d={w.d}
                fill="none"
                strokeWidth={1.5}
                strokeDasharray={isHot ? '4 3' : undefined}
                className={`transition-colors ${isHot ? 'stroke-amber-400' : 'stroke-gray-700'}`}
              />
            )
          })}
          {packets.map((p) => (
            <circle key={p.key} cx={p.x} cy={p.y} r={2.5} className={backpressure && p.wire === backpressureSink ? 'fill-amber-400' : 'fill-blue-500'} />
          ))}
        </svg>
        <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 sm:gap-x-14" role="list" aria-label="Pipeline stages">
          <div className="flex flex-col gap-2.5">{sources.map((n) => node(n))}</div>
          <div
            ref={(el) => void (nodeRefs.current[transform.id] = el)}
            role="listitem"
            className="w-[4.75rem] rounded-lg border border-gray-800 bg-gray-900 px-1.5 py-2.5 text-center sm:w-32 sm:px-2.5"
          >
            <span className="text-xs font-medium text-gray-100 sm:text-[13px]">{transform.name}</span>
            <p className="mt-0.5 truncate font-mono text-[11px] text-gray-400">
              <span className="hidden sm:inline">dbt · </span>
              {transform.detail}
            </p>
            <p className="mt-1.5 text-sm font-medium text-gray-100 tabular-nums">{fmt(counts[transform.id])}</p>
            <p className="truncate text-[11px] text-gray-400 tabular-nums">{buffered ? `${fmt(buffered)} buffered` : transform.unit}</p>
          </div>
          <div className="flex flex-col gap-2.5">{sinks.map((n) => node(n, backpressure && n.id === backpressureSink))}</div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-gray-800 px-4 py-2.5 text-xs text-gray-400 tabular-nums" aria-live="polite">
        <span>
          p95 end to end <span className="text-gray-100">1.8 s</span> · 0 dropped
        </span>
        <span>
          Warehouse lag{' '}
          <span className={backpressure ? 'text-amber-400' : 'text-gray-100'}>{backpressure ? (2.6 + buffered / 180).toFixed(1) : '0.4'} s</span>
        </span>
      </footer>
    </section>
  )
}
