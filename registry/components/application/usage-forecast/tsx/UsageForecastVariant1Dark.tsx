import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

export type UsageForecastVariant1DarkProps = {
  /** Daily usage so far, in thousands of requests. Index 0 is day 1. */
  daily?: number[]
  /** Length of the billing period in days. */
  periodDays?: number
  /** Month label used for dates, e.g. "Mar". */
  month?: string
  /** Initial monthly budget, in thousands of requests. */
  defaultBudget?: number
  /** Chart ceiling, in thousands of requests. */
  max?: number
  minBudget?: number
  onBudgetChange?: (budget: number) => void
  className?: string
}

const defaultDaily = [128, 154, 161, 158, 166, 170, 141, 138, 176, 183, 179, 188, 192, 160, 157, 199, 206, 203, 211]

const fmt = (v: number) => (v / 1000).toFixed(2) + 'M'

/**
 * Copy-and-own Tailwind component. Month-to-date usage bars with a dashed linear projection to the end of
 * the period, a draggable budget line, and the day the projection crosses the budget. Pure SVG.
 */
export function UsageForecastVariant1Dark({
  daily = defaultDaily,
  periodDays = 30,
  month = 'Mar',
  defaultBudget = 5000,
  max = 6000,
  minBudget = 2000,
  onBudgetChange,
  className,
}: UsageForecastVariant1DarkProps) {
  const [budget, setBudget] = useState(defaultBudget)
  const [dragging, setDragging] = useState(false)
  const [hover, setHover] = useState<number | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)

  const n = daily.length
  const cum = useMemo(() => {
    const mx = (n + 1) / 2
    const my = daily.reduce((a, b) => a + b, 0) / n
    let num = 0
    let den = 0
    daily.forEach((v, i) => {
      num += (i + 1 - mx) * (v - my)
      den += (i + 1 - mx) ** 2
    })
    const slope = num / den
    const intercept = my - slope * mx
    const out: number[] = []
    let total = 0
    for (let d = 1; d <= periodDays; d++) {
      total += d <= n ? daily[d - 1] : intercept + slope * d
      out.push(total)
    }
    return out
  }, [daily, n, periodDays])

  const y = (v: number) => 120 - (v / max) * 120
  const top = `${(1 - budget / max) * 100}%`
  const crossIndex = cum.findIndex((v) => v >= budget)
  const day = crossIndex + 1
  const prev = day > 1 ? cum[day - 2] : 0
  const crossX = day ? ((day - 1 + (budget - prev) / (cum[day - 1] - prev)) / periodDays) * 100 : 96
  const label = !day
    ? `Stays under budget through ${month} ${periodDays}`
    : `${day <= n ? 'Exceeded' : 'Reaches'} budget on ${month} ${day}`
  const delta = Math.round((cum[periodDays - 1] / budget - 1) * 100)
  const projection = cum
    .slice(n - 1)
    .map((v, i) => `${(n + i) * 10 - 5},${y(v)}`)
    .join(' ')

  const update = (next: number) => {
    const clamped = Math.round(Math.min(max, Math.max(minBudget, next)) / 50) * 50
    setBudget(clamped)
    onBudgetChange?.(clamped)
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!dragging || !rect) return
    update((1 - (event.clientY - rect.top) / rect.height) * max)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const step = event.shiftKey ? 250 : 50
    update(budget + (event.key === 'ArrowUp' ? step : -step))
  }

  const onPlotMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) return
    const rect = event.currentTarget.getBoundingClientRect()
    const i = Math.floor(((event.clientX - rect.left) / rect.width) * periodDays)
    setHover(i >= 0 && i < periodDays ? i : null)
  }

  const labelLeft = `clamp(7.5rem, ${crossX}%, calc(100% - 7.5rem))`

  return (
    <section aria-label="Usage forecast" className={`rounded-xl border border-gray-800 bg-gray-900 text-[13px] text-gray-100 ${className ?? ''}`}>
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-5 pt-4">
        <div>
          <h2 className="text-sm font-medium">Usage forecast</h2>
          <p className="mt-0.5 text-xs text-gray-400">
            API requests, month to date · {month} 1 – {periodDays}, 2026
          </p>
        </div>
        <ul className="flex items-center gap-4 text-xs text-gray-400" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-blue-500" />
            Actual
          </li>
          <li className="flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-blue-500" />
            Projected
          </li>
          <li className="flex items-center gap-1.5">
            <span className="w-3 border-t border-gray-400" />
            Budget
          </li>
        </ul>
      </header>

      <div className="flex gap-2 px-5 pt-10 pb-2">
        <div className="relative h-44 w-8 shrink-0 self-start text-right text-[11px] text-gray-500 tabular-nums sm:h-56" aria-hidden="true">
          {[6, 4, 2, 0].map((m) => (
            <span key={m} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - (m * 1000) / max) * 100}%` }}>
              {m ? `${m}M` : '0'}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div ref={plotRef} onPointerMove={onPlotMove} onPointerLeave={() => setHover(null)} className="relative h-44 touch-none select-none sm:h-56">
            <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${periodDays * 10} 120`} preserveAspectRatio="none" role="img" aria-label="Daily month-to-date usage with a projection to the end of the period">
              {[0, 40, 80].map((gy) => (
                <line key={gy} x1="0" x2={periodDays * 10} y1={gy} y2={gy} className="stroke-gray-800" vectorEffect="non-scaling-stroke" />
              ))}
              <line x1="0" x2={periodDays * 10} y1="120" y2="120" className="stroke-gray-700" vectorEffect="non-scaling-stroke" />
              {cum.map((v, i) => (
                <rect
                  key={i}
                  x={i * 10 + 2}
                  width="6"
                  y={y(v)}
                  height={120 - y(v)}
                  rx="0.8"
                  className={i >= n ? 'fill-gray-800/50' : v > budget ? 'fill-red-400' : 'fill-blue-500'}
                />
              ))}
              <polyline points={projection} fill="none" className="stroke-blue-400" strokeWidth="1.5" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="absolute inset-x-0 h-px bg-gray-400" style={{ top }}>
              <span className="absolute top-1.5 left-1 text-[11px] text-gray-400 tabular-nums">Budget {fmt(budget)}</span>
            </div>
            <button
              type="button"
              role="slider"
              aria-label="Monthly budget"
              aria-valuemin={minBudget}
              aria-valuemax={max}
              aria-valuenow={budget}
              aria-valuetext={`${(budget / 1000).toFixed(2)} million requests`}
              onPointerDown={(e) => {
                e.preventDefault()
                e.currentTarget.setPointerCapture(e.pointerId)
                setDragging(true)
              }}
              onPointerMove={onPointerMove}
              onPointerUp={() => setDragging(false)}
              onKeyDown={onKeyDown}
              className="absolute -right-2 flex h-5 w-3.5 -translate-y-1/2 cursor-ns-resize items-center justify-center rounded border border-gray-700 bg-gray-900 shadow-sm hover:border-gray-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
              style={{ top }}
            >
              <span className="h-2 w-px bg-gray-400" />
              <span className="ml-0.5 h-2 w-px bg-gray-400" />
            </button>
            {day > 0 && (
              <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-red-500 bg-gray-900" style={{ left: `${crossX}%`, top }} />
            )}
            <span
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-md border border-gray-800 bg-gray-900 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap shadow-sm ${day ? 'text-red-400' : 'text-green-400'}`}
              style={{ left: labelLeft, top }}
            >
              {label}
            </span>
            {hover !== null && (
              <div
                className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md bg-gray-700 px-2 py-1 text-[11px] whitespace-nowrap text-white tabular-nums"
                style={{ left: `${Math.min(Math.max(((hover + 0.5) / periodDays) * 100, 12), 88)}%` }}
              >
                {month} {hover + 1} · {hover < n ? `${daily[hover]}k that day · ${fmt(cum[hover])} total` : `projected ${fmt(cum[hover])}`}
              </div>
            )}
          </div>
          <div className="relative mt-2 h-4 text-[11px] whitespace-nowrap text-gray-500" aria-hidden="true">
            <span className="absolute -translate-x-1/2" style={{ left: `${(0.5 / periodDays) * 100}%` }}>
              {month} 1
            </span>
            <span className="absolute -translate-x-1/2" style={{ left: `${(7.5 / periodDays) * 100}%` }}>
              {month} 8
            </span>
            <span className="absolute hidden -translate-x-1/2 sm:inline" style={{ left: `${(14.5 / periodDays) * 100}%` }}>
              {month} 15
            </span>
            <span className="absolute -translate-x-1/2 text-gray-300" style={{ left: `${((n - 0.5) / periodDays) * 100}%` }}>
              Today
            </span>
            <span className="absolute hidden -translate-x-1/2 sm:inline" style={{ left: `${(24.5 / periodDays) * 100}%` }}>
              {month} 25
            </span>
            <span className="absolute -translate-x-full" style={{ left: '100%' }}>
              {month} {periodDays}
            </span>
          </div>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 divide-x divide-gray-800 border-t border-gray-800">
        <div className="px-4 py-3 sm:px-5">
          <dt className="text-xs text-gray-400">Used</dt>
          <dd className="mt-0.5 text-sm font-medium tabular-nums">{fmt(cum[n - 1])}</dd>
          <dd className="text-xs text-gray-400">
            {n} of {periodDays} days
          </dd>
        </div>
        <div className="px-4 py-3 sm:px-5">
          <dt className="text-xs text-gray-400">Projected</dt>
          <dd className="mt-0.5 text-sm font-medium tabular-nums">{fmt(cum[periodDays - 1])}</dd>
          <dd className={`text-xs tabular-nums ${delta > 0 ? 'text-red-400' : 'text-green-400'}`}>
            {delta > 0 ? `+${delta}% over` : delta < 0 ? `${Math.abs(delta)}% under` : 'On budget'}
          </dd>
        </div>
        <div className="px-4 py-3 sm:px-5">
          <dt className="text-xs text-gray-400">Budget</dt>
          <dd className="mt-0.5 text-sm font-medium tabular-nums">{fmt(budget)}</dd>
          <dd className="text-xs text-gray-400">Drag to adjust</dd>
        </div>
      </dl>
      <p className="sr-only" role="status" aria-live="polite">
        {label}
      </p>
    </section>
  )
}
