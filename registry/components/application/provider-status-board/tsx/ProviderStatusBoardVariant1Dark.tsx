import { useRef, useState } from 'react'

export type DayStatus = 'g' | 'a' | 'r'
export type ProviderState = 'operational' | 'degraded' | 'outage'

export type ProviderUptime = {
  id: string
  name: string
  state: ProviderState
  /** 30 characters, oldest first: g = operational, a = degraded, r = outage. */
  days: string
  /** Notes keyed by day index (0 = oldest), shown in the tooltip. */
  notes?: Record<number, string>
  uptime: string
  p50: string
}

export type ProviderStatusBoardVariant1DarkProps = {
  providers?: ProviderUptime[]
  /** Last day on the board. */
  endDate?: Date
  defaultFilter?: 'all' | 'incidents'
  className?: string
}

const defaultProviders: ProviderUptime[] = [
  { id: 'anthropic', name: 'Anthropic API', state: 'operational', days: 'ggggggggggggggggggggggaggggggg', notes: { 22: 'Elevated errors on Opus · 38 min' }, uptime: '99.94%', p50: '412 ms' },
  { id: 'openai', name: 'OpenAI API', state: 'degraded', days: 'gggggggggggaggggggggrgggggggaa', notes: { 11: 'Slow responses on GPT-5.2 · 1 h 12 min', 20: 'Chat completions outage · 2 h 4 min', 28: 'Elevated latency · 3 h 40 min', 29: 'Elevated latency · ongoing' }, uptime: '99.61%', p50: '688 ms' },
  { id: 'google', name: 'Google Gemini API', state: 'operational', days: 'gggggggggggggggggggggggggggggg', uptime: '100%', p50: '534 ms' },
  { id: 'mistral', name: 'Mistral API', state: 'outage', days: 'ggggggggggggggaggggggggggggggr', notes: { 14: 'Rate limiting in eu-west · 26 min', 29: 'API unavailable · ongoing' }, uptime: '99.12%', p50: '—' },
]

const barColor: Record<DayStatus, string> = { g: 'bg-green-500', a: 'bg-amber-400', r: 'bg-red-500' }
const dayLabel: Record<DayStatus, string> = { g: 'Operational', a: 'Degraded', r: 'Outage' }
const pill: Record<ProviderState, [string, string]> = {
  operational: ['Operational', 'rounded-full bg-green-500/10 px-2 py-0.5 text-[11px] font-medium text-green-400 ring-1 ring-green-400/25 ring-inset'],
  degraded: ['Degraded', 'rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300 ring-1 ring-amber-400/25 ring-inset'],
  outage: ['Outage', 'rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-400 ring-1 ring-red-400/25 ring-inset'],
}
const segment = 'rounded-md px-2.5 py-1 text-gray-400 hover:text-gray-100 aria-checked:bg-gray-700 aria-checked:text-gray-100 aria-checked:shadow-sm aria-checked:shadow-black/20 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'

type Tip = { x: number; y: number; title: string; text: string }

/**
 * Copy-and-own Tailwind component. Uptime board for model providers with 30 daily bars,
 * hover tooltips, 30-day uptime, p50 latency, and an All / Incidents filter.
 */
export function ProviderStatusBoardVariant1Dark({
  providers = defaultProviders,
  endDate = new Date(2026, 11, 24),
  defaultFilter = 'all',
  className,
}: ProviderStatusBoardVariant1DarkProps) {
  const [filter, setFilter] = useState(defaultFilter)
  const [tip, setTip] = useState<Tip | null>(null)
  const rootRef = useRef<HTMLElement>(null)

  const withIncidents = providers.filter((p) => /[ar]/.test(p.days))
  const visible = filter === 'incidents' ? withIncidents : providers
  const fmt = (i: number) => {
    const d = new Date(endDate)
    d.setDate(endDate.getDate() - (29 - i))
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }
  const first = fmt(0).replace(/, \d{4}$/, '')

  const showTip = (el: HTMLElement, p: ProviderUptime, i: number) => {
    const root = rootRef.current
    if (!root) return
    const a = el.getBoundingClientRect()
    const b = root.getBoundingClientRect()
    const d = p.days[i] as DayStatus
    const x = Math.max(110, Math.min(b.width - 110, a.left - b.left + a.width / 2))
    setTip({ x, y: a.top - b.top - 6, title: `${fmt(i)} · ${dayLabel[d]}`, text: p.notes?.[i] ?? (d === 'g' ? 'No incidents' : dayLabel[d]) })
  }

  return (
    <section ref={rootRef} className={`relative rounded-xl border border-gray-200 bg-white ${className ?? ''}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div>
          <h2 className="text-sm font-medium text-gray-100">Model providers</h2>
          <p className="mt-0.5 text-xs text-gray-400">Last 30 days · checked every 60 s</p>
        </div>
        <div role="radiogroup" aria-label="Filter providers" className="inline-flex rounded-lg bg-gray-800 p-0.5 text-xs font-medium">
          <button type="button" role="radio" aria-checked={filter === 'all'} onClick={() => setFilter('all')} className={segment}>All</button>
          <button type="button" role="radio" aria-checked={filter === 'incidents'} onClick={() => setFilter('incidents')} className={segment}>
            Incidents <span className="tabular-nums text-gray-500">{withIncidents.length}</span>
          </button>
        </div>
      </header>

      <ul className="divide-y divide-gray-800 border-t border-gray-800">
        {visible.map((p) => {
          const bad = p.days.split('').filter((d) => d !== 'g').length
          return (
            <li key={p.id} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-medium whitespace-nowrap text-gray-100">{p.name}</span>
                <span className={pill[p.state][1]}>{pill[p.state][0]}</span>
                <span className="ml-auto text-xs whitespace-nowrap text-gray-400 tabular-nums">
                  <span className="font-medium text-gray-100">{p.uptime}</span>
                  <span className="hidden sm:inline"> uptime</span> · p50 <span className="text-gray-100">{p.p50}</span>
                </span>
              </div>
              <div className="mt-2.5 flex h-6 gap-[3px]" role="img" aria-label={`${p.name}: ${30 - bad} of 30 days operational`}>
                {p.days.split('').map((d, i) => (
                  <span
                    key={i}
                    onMouseEnter={(e) => showTip(e.currentTarget, p, i)}
                    onMouseLeave={() => setTip(null)}
                    className={`flex-1 rounded-[2px] transition-opacity hover:opacity-70 ${barColor[d as DayStatus]}`}
                  ></span>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      {visible.length === 0 && <p className="px-4 py-8 text-center text-xs text-gray-400">No incidents in the last 30 days.</p>}

      <footer className="flex items-center justify-center gap-3 border-t border-gray-800 px-4 py-2.5 text-[11px] text-gray-400 sm:justify-between">
        <span className="hidden tabular-nums sm:inline">{first}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1"><i className="size-2 rounded-[2px] bg-green-500"></i>Operational</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-[2px] bg-amber-400"></i>Degraded</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-[2px] bg-red-500"></i>Outage</span>
        </span>
        <span className="hidden sm:inline">Today</span>
      </footer>

      {tip && (
        <div role="tooltip" style={{ left: tip.x, top: tip.y }} className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-gray-100 px-2 py-1.5 text-[11px] whitespace-nowrap text-gray-900 shadow-sm shadow-black/20">
          <p className="font-medium">{tip.title}</p>
          <p className="text-gray-600">{tip.text}</p>
        </div>
      )}
    </section>
  )
}
