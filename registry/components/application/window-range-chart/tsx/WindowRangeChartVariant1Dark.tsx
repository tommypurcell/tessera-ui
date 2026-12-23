import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

export type WindowRangeChartVariant1DarkProps = {
  /** One value per day, oldest first. Defaults to 90 days of daily active users. */
  values?: number[]
  /** Date of values[0]. */
  startDate?: Date
  title?: string
  unit?: string
  defaultWindow?: { start: number; end: number }
  minDays?: number
  onWindowChange?: (start: number, end: number) => void
  className?: string
}

type Drag = { mode: 'pan' | 'l' | 'r'; x: number; s: number; e: number; w: number }

function defaultValues() {
  let seed = 7
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: 90 }, (_, i) => {
    const dow = (4 + i) % 7
    const weekend = dow === 0 || dow === 6
    return Math.round(1020 + i * 3.2 + (weekend ? -150 : 40) + (rand() - 0.5) * 140 + (i > 44 ? 260 * Math.exp(-(i - 45) / 9) : 0))
  })
}

function nice(x: number) {
  const p = Math.pow(10, Math.floor(Math.log10(x)))
  const f = x / p
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p
}

const path = (pts: [number, number][]) => pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
const M = { l: 40, r: 8, t: 8, b: 24 }

function useWidth<T extends Element>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

/**
 * Copy-and-own Tailwind component. Pure-SVG line/area chart with a brushable overview: drag the
 * window to pan or its edges to resize (minimum days enforced); detail, crosshair and header update live.
 */
export function WindowRangeChartVariant1Dark({
  values,
  startDate = new Date(2026, 0, 1),
  title = 'Daily active users',
  unit = 'users',
  defaultWindow = { start: 60, end: 81 },
  minDays = 7,
  onWindowChange,
  className,
}: WindowRangeChartVariant1DarkProps) {
  const data = useMemo(() => values ?? defaultValues(), [values])
  const N = data.length
  const [win, setWin] = useState({ s: defaultWindow.start, e: defaultWindow.end })
  const [hover, setHover] = useState<{ px: number; py: number } | null>(null)
  const [mainRef, main] = useWidth<SVGSVGElement>()
  const [ovRef, ov] = useWidth<SVGSVGElement>()
  const tipRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)

  const day = (i: number, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) =>
    new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i).toLocaleDateString('en-US', opts)

  const update = (s: number, e: number) => {
    setWin({ s, e })
    onWindowChange?.(s, e)
  }
  const pan = (from: { s: number; e: number }, dd: number) => {
    const span = from.e - from.s
    const s = Math.max(0, Math.min(from.s + dd, N - 1 - span))
    update(s, s + span)
  }
  const resize = (side: 'l' | 'r', from: { s: number; e: number }, dd: number) => {
    if (side === 'l') update(Math.max(0, Math.min(from.s + dd, from.e - minDays)), from.e)
    else update(from.s, Math.min(N - 1, Math.max(from.e + dd, from.s + minDays)))
  }

  // Detail geometry
  const slice = data.slice(win.s, win.e + 1)
  const lo = Math.min(...slice)
  const hi = Math.max(...slice)
  const step = nice((hi - lo) / 4 || 1)
  const y0 = Math.floor((lo - step * 0.25) / step) * step
  const y1 = Math.ceil((hi + step * 0.25) / step) * step
  const W = main.w
  const H = main.h
  const x = (i: number) => M.l + ((i - win.s) / (win.e - win.s)) * (W - M.l - M.r)
  const y = (v: number) => M.t + (1 - (v - y0) / (y1 - y0)) * (H - M.t - M.b)
  const pts = slice.map((v, k) => [x(win.s + k), y(v)] as [number, number])
  const yTicks: number[] = []
  for (let t = y0; t <= y1 + 1e-9; t += step) yTicks.push(t)
  const every = Math.max(1, Math.ceil((win.e - win.s) / Math.max(2, Math.floor((W - M.l) / 72))))
  const xTicks: number[] = []
  for (let d = win.s; d <= win.e; d += every) xTicks.push(d)
  const avg = slice.reduce((s, v) => s + v, 0) / slice.length

  // Hover (crosshair sits exactly under the pointer; dot rides the interpolated line)
  let hoverInfo: { v: number; near: number } | null = null
  if (hover && W) {
    const f = win.s + ((hover.px - M.l) / (W - M.l - M.r)) * (win.e - win.s)
    if (f >= win.s && f <= win.e) {
      const i0 = Math.floor(f)
      const i1 = Math.min(i0 + 1, win.e)
      hoverInfo = { v: data[i0] + (data[i1] - data[i0]) * (f - i0), near: Math.round(f) }
    }
  }
  const tipW = tipRef.current?.offsetWidth ?? 110
  const tipH = tipRef.current?.offsetHeight ?? 44
  const tipX = hover ? (hover.px + 14 + tipW > W ? hover.px - 14 - tipW : hover.px + 14) : 0
  const tipY = hover ? Math.max(0, hover.py - tipH - 10) : 0

  // Overview geometry
  const oLo = Math.min(...data)
  const oHi = Math.max(...data)
  const ox = (i: number) => (i / (N - 1)) * ov.w
  const oy = (v: number) => 6 + (1 - (v - oLo) / (oHi - oLo)) * (ov.h - 12)
  const oPts = data.map((v, i) => [ox(i), oy(v)] as [number, number])
  const a = ox(win.s)
  const b = ox(win.e)

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const target = e.target as Element
    const handle = target.closest('[data-handle]')
    const r = e.currentTarget.getBoundingClientRect()
    let from = win
    let mode: Drag['mode'] = 'pan'
    if (handle) mode = handle.getAttribute('data-handle') as 'l' | 'r'
    else if (!target.matches('[data-brush-body]')) {
      const d = ((e.clientX - r.left) / r.width) * (N - 1)
      const span = win.e - win.s
      const s = Math.max(0, Math.min(Math.round(d - span / 2), N - 1 - span))
      from = { s, e: s + span }
      update(from.s, from.e)
    }
    drag.current = { mode, x: e.clientX, s: from.s, e: from.e, w: r.width }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return
    const dd = Math.round(((e.clientX - d.x) / d.w) * (N - 1))
    if (d.mode === 'pan') pan(d, dd)
    else resize(d.mode, d, dd)
  }
  const onKey = (which: 'pan' | 'l' | 'r') => (e: ReactKeyboardEvent) => {
    const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!k) return
    e.preventDefault()
    const dd = k * (e.shiftKey ? 7 : 1)
    if (which === 'pan') pan(win, dd)
    else resize(which, win, dd)
  }

  return (
    <div className={`rounded-xl border border-gray-800 bg-gray-900 p-4 sm:p-5 ${className ?? ''}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <h2 className="text-sm font-medium text-gray-100">{title}</h2>
          <p aria-live="polite" className="mt-0.5 text-[13px] text-gray-400 tabular-nums">
            {day(win.s)} – {day(win.e)} · {win.e - win.s} days · avg {fmt(avg)}
          </p>
        </div>
        <p className="text-xs text-gray-400">
          {day(0)} – {day(N - 1, { month: 'short', day: 'numeric', year: 'numeric' })} · drag the window below
        </p>
      </div>

      <div
        className="relative mt-4 h-56 touch-none"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setHover({ px: e.clientX - r.left, py: e.clientY - r.top })
        }}
        onPointerLeave={() => setHover(null)}
      >
        <svg ref={mainRef} className="block size-full overflow-visible" role="img" aria-label={`${title} in the selected window`}>
          {W > 0 && (
            <>
              {yTicks.map((t) => (
                <g key={t}>
                  <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className="stroke-gray-800" />
                  <text x={M.l - 8} y={y(t) + 4} textAnchor="end" className="fill-gray-400 text-[11px] tabular-nums">
                    {fmt(t)}
                  </text>
                </g>
              ))}
              {xTicks.map((d) => (
                <text key={d} x={x(d)} y={H - 6} textAnchor="middle" className="fill-gray-400 text-[11px]">
                  {day(d)}
                </text>
              ))}
              <path d={`${path(pts)}L${x(win.e)} ${y(y0)}L${M.l} ${y(y0)}Z`} className="fill-blue-500/15" />
              <path d={path(pts)} fill="none" className="stroke-blue-500" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {hover && hoverInfo && (
                <g>
                  <line x1={hover.px} x2={hover.px} y1={M.t} y2={H - M.b} className="stroke-gray-700" strokeDasharray="3 3" />
                  <circle cx={hover.px} cy={y(hoverInfo.v)} r="4" className="fill-blue-500 stroke-gray-900" strokeWidth="2" />
                </g>
              )}
              <rect x={M.l} y="0" width={Math.max(0, W - M.l - M.r)} height={H} fill="transparent" className="cursor-crosshair" />
            </>
          )}
        </svg>
        <div
          ref={tipRef}
          hidden={!hoverInfo}
          style={{ transform: `translate(${tipX}px, ${tipY}px)` }}
          className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg border border-gray-800 bg-gray-900 px-2 py-1.5 whitespace-nowrap shadow-none"
        >
          {hoverInfo && (
            <>
              <p className="text-xs text-gray-400">{day(hoverInfo.near, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
              <p className="text-[13px] font-medium text-gray-100 tabular-nums">
                {fmt(data[hoverInfo.near])} {unit}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-3 border-t border-gray-800 pt-3">
        <svg
          ref={ovRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          className="block h-16 w-full touch-none overflow-visible select-none"
          aria-label={`${N}-day overview with selectable window`}
        >
          {ov.w > 0 && (
            <>
              <path d={`${path(oPts)}L${ov.w} ${ov.h}L0 ${ov.h}Z`} className="fill-gray-800" />
              <path d={path(oPts)} fill="none" className="stroke-gray-500" strokeWidth="1.5" />
              <rect width={a} height={ov.h} className="fill-gray-900/70" />
              <rect x={b} width={Math.max(0, ov.w - b)} height={ov.h} className="fill-gray-900/70" />
              <path d={path(oPts.slice(win.s, win.e + 1))} fill="none" className="stroke-blue-500" strokeWidth="1.5" />
              <rect
                data-brush-body=""
                tabIndex={0}
                role="slider"
                aria-label="Selected window"
                aria-valuemin={0}
                aria-valuemax={N - 1}
                aria-valuenow={win.s}
                aria-valuetext={`${day(win.s)} to ${day(win.e)}`}
                onKeyDown={onKey('pan')}
                x={a}
                width={b - a}
                height={ov.h}
                rx="4"
                className="cursor-grab fill-blue-500/15 stroke-blue-500 outline-none focus-visible:stroke-[2.5] active:cursor-grabbing"
                strokeWidth="1.25"
              />
              {(['l', 'r'] as const).map((h) => {
                const cx = h === 'l' ? a : b
                return (
                  <g
                    key={h}
                    data-handle={h}
                    tabIndex={0}
                    role="slider"
                    aria-label={h === 'l' ? 'Window start' : 'Window end'}
                    aria-valuemin={0}
                    aria-valuemax={N - 1}
                    aria-valuenow={h === 'l' ? win.s : win.e}
                    aria-valuetext={day(h === 'l' ? win.s : win.e)}
                    onKeyDown={onKey(h)}
                    className="cursor-ew-resize outline-none [&:focus-visible>rect:last-child]:stroke-blue-500"
                  >
                    <rect x={cx - 12} width="24" height={ov.h} fill="transparent" />
                    <rect x={cx - 3} y={ov.h / 2 - 10} width="6" height="20" rx="3" className="fill-gray-900 stroke-gray-500" strokeWidth="1" />
                  </g>
                )
              })}
            </>
          )}
        </svg>
      </div>
    </div>
  )
}
