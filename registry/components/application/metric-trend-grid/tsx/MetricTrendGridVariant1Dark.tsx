'use client'

import { useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type MetricTrendGridVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

// Metric tiles: hovering a tile scrubs its sparkline. The dot rides the line directly under the
// pointer (interpolated between weeks, written in the pointer handler, no easing); the big number
// shows the nearest week's value and the delta line names that week. Leaving restores it.
function wireMetricGrid(root: HTMLElement): () => void {
  const weeks = Array.from({ length: 10 }, (_, index) => new Date(2026, 9, 19 + index * 7))
  const formats: Record<string, (value: number) => string> = {
    thousands: (value) => `$${value.toFixed(1)}K`,
    count: (value) => Math.round(value).toLocaleString('en-US'),
    percent: (value) => `${value.toFixed(1)}%`,
    smallPercent: (value) => `${value.toFixed(2)}%`,
    duration: (value) =>
      `${Math.floor(value / 60)}m ${String(Math.round(value % 60)).padStart(2, '0')}s`,
  }
  const cleanups = Array.from(root.querySelectorAll<HTMLElement>('[data-metric]')).map((tile) => {
    const value = tile.querySelector<HTMLElement>('[data-metric-value]')
    const delta = tile.querySelector<HTMLElement>('[data-metric-delta]')
    const line = tile.querySelector<SVGPolylineElement>('polyline')
    const spark = line?.ownerSVGElement
    const dot = tile.querySelector<SVGElement>('[data-metric-dot]')
    if (!value || !delta || !line || !spark || !dot) return () => {}
    const values = (tile.dataset.values ?? '').split(',').map(Number)
    const format = formats[tile.dataset.format ?? 'count'] ?? formats.count
    const points = (line.getAttribute('points') ?? '')
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
    const resting = { value: value.textContent ?? '', delta: delta.textContent ?? '' }
    const viewWidth = spark.viewBox.baseVal.width || 64
    let box: DOMRect | null = null
    let frame = 0
    let index = -1

    // Text only changes when the nearest week does, so it waits for the next frame.
    const render = () => {
      frame = 0
      if (index < 0) {
        value.textContent = resting.value
        delta.textContent = resting.delta
        delta.removeAttribute('data-scrubbing')
        return
      }
      value.textContent = format(values[index] ?? 0)
      delta.textContent = `Week of ${weeks[index].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      delta.setAttribute('data-scrubbing', '')
    }
    const onPointerMove = (event: PointerEvent) => {
      box ??= spark.getBoundingClientRect()
      // Pointer x in sparkline units, clamped so the whole tile scrubs (the ends hold the first/last week).
      const x = Math.min(
        viewWidth,
        Math.max(0, ((event.clientX - box.left) / box.width) * viewWidth),
      )
      let segment = 0
      while (segment < points.length - 2 && points[segment + 1][0] < x) segment += 1
      const [x0, y0] = points[segment]
      const [x1, y1] = points[segment + 1] ?? points[segment]
      const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0)
      dot.style.transform = `translate(${x.toFixed(2)}px, ${(y0 + (y1 - y0) * t).toFixed(2)}px)`
      dot.style.opacity = '1'
      const next = t < 0.5 ? segment : segment + 1
      if (next === index) return
      index = next
      if (!frame) frame = requestAnimationFrame(render)
    }
    const onPointerLeave = () => {
      box = null
      index = -1
      dot.style.opacity = '0'
      if (!frame) frame = requestAnimationFrame(render)
    }
    tile.addEventListener('pointermove', onPointerMove)
    tile.addEventListener('pointerdown', onPointerMove)
    tile.addEventListener('pointerleave', onPointerLeave)
    return () => {
      cancelAnimationFrame(frame)
      tile.removeEventListener('pointermove', onPointerMove)
      tile.removeEventListener('pointerdown', onPointerMove)
      tile.removeEventListener('pointerleave', onPointerLeave)
    }
  })
  return () => cleanups.forEach((cleanup) => cleanup())
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 * Interaction is plain DOM code (wireMetricGrid) so it behaves the same as the HTML version.
 */
export function MetricTrendGridVariant1Dark({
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
}: MetricTrendGridVariant1DarkProps) {
  const rootReference = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const roots = Array.from(rootReference.current?.querySelectorAll<HTMLElement>('[data-metric-grid]') ?? [])
    const cleanups = roots.map((root) => wireMetricGrid(root))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [state, children, renderContent])

  const defaultContent = (
    <>
      <div data-metric-grid className="grid w-full max-w-2xl grid-cols-3 gap-3">
              <div data-metric data-format="thousands" data-values="42.9,43.4,42.8,44.1,45.0,44.6,46.2,46.9,47.5,48.2" className="rounded-lg border border-gray-700 bg-gray-900 p-4 transition-colors duration-150 hover:border-gray-600">
                <p className="text-xs font-medium text-gray-400">Revenue</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p data-metric-value className="text-xl font-semibold tabular-nums text-white">$48.2K</p>
                    <p data-metric-delta className="mt-0.5 text-xs font-medium text-emerald-400 data-scrubbing:text-gray-400">+12.4%</p>
                  </div>
                  <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible"><polyline points="0.0,23.6 7.1,21.3 14.2,24.0 21.3,18.2 28.4,14.2 35.6,16.0 42.7,8.9 49.8,5.8 56.9,3.1 64.0,0.0" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle data-metric-dot r="3.5" fill="#34d399" stroke="#111827" strokeWidth="2" className="opacity-0 transition-opacity duration-100 motion-reduce:transition-none" /></svg>
                </div>
              </div>
              <div data-metric data-format="count" data-values="8620,8760,8750,8752,8890,8856,8700,8908,9010,8942" className="rounded-lg border border-gray-700 bg-gray-900 p-4 transition-colors duration-150 hover:border-gray-600">
                <p className="text-xs font-medium text-gray-400">Active users</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p data-metric-value className="text-xl font-semibold tabular-nums text-white">8,942</p>
                    <p data-metric-delta className="mt-0.5 text-xs font-medium text-emerald-400 data-scrubbing:text-gray-400">+3.1%</p>
                  </div>
                  <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible"><polyline points="0.0,24.0 7.1,15.4 14.2,16.0 21.3,15.9 28.4,7.4 35.6,9.5 42.7,19.1 49.8,6.3 56.9,0.0 64.0,4.2" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle data-metric-dot r="3.5" fill="#34d399" stroke="#111827" strokeWidth="2" className="opacity-0 transition-opacity duration-100 motion-reduce:transition-none" /></svg>
                </div>
              </div>
              <div data-metric data-format="percent" data-values="3.2,3.4,3.0,3.1,2.9,2.8,2.7,2.6,2.5,2.4" className="rounded-lg border border-gray-700 bg-gray-900 p-4 transition-colors duration-150 hover:border-gray-600">
                <p className="text-xs font-medium text-gray-400">Churn rate</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p data-metric-value className="text-xl font-semibold tabular-nums text-white">2.4%</p>
                    <p data-metric-delta className="mt-0.5 text-xs font-medium text-emerald-400 data-scrubbing:text-gray-400">-0.8%</p>
                  </div>
                  <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible"><polyline points="0.0,4.8 7.1,0.0 14.2,9.6 21.3,7.2 28.4,12.0 35.6,14.4 42.7,16.8 49.8,19.2 56.9,21.6 64.0,24.0" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle data-metric-dot r="3.5" fill="#34d399" stroke="#111827" strokeWidth="2" className="opacity-0 transition-opacity duration-100 motion-reduce:transition-none" /></svg>
                </div>
              </div>
              <div data-metric data-format="duration" data-values="234,230,226,216,224,236,237,226,240,252" className="rounded-lg border border-gray-700 bg-gray-900 p-4 transition-colors duration-150 hover:border-gray-600">
                <p className="text-xs font-medium text-gray-400">Avg. session</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p data-metric-value className="text-xl font-semibold tabular-nums text-white">4m 12s</p>
                    <p data-metric-delta className="mt-0.5 text-xs font-medium text-emerald-400 data-scrubbing:text-gray-400">+18s</p>
                  </div>
                  <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible"><polyline points="0.0,12.0 7.1,14.7 14.2,17.3 21.3,24.0 28.4,18.7 35.6,10.7 42.7,10.0 49.8,17.3 56.9,8.0 64.0,0.0" fill="none" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle data-metric-dot r="3.5" fill="#34d399" stroke="#111827" strokeWidth="2" className="opacity-0 transition-opacity duration-100 motion-reduce:transition-none" /></svg>
                </div>
              </div>
              <div data-metric data-format="count" data-values="118,124,121,130,127,133,120,126,135,142" className="rounded-lg border border-gray-700 bg-gray-900 p-4 transition-colors duration-150 hover:border-gray-600">
                <p className="text-xs font-medium text-gray-400">Support tickets</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p data-metric-value className="text-xl font-semibold tabular-nums text-white">142</p>
                    <p data-metric-delta className="mt-0.5 text-xs font-medium text-red-400 data-scrubbing:text-gray-400">+22</p>
                  </div>
                  <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible"><polyline points="0.0,24.0 7.1,18.0 14.2,21.0 21.3,12.0 28.4,15.0 35.6,9.0 42.7,22.0 49.8,16.0 56.9,7.0 64.0,0.0" fill="none" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle data-metric-dot r="3.5" fill="#f87171" stroke="#111827" strokeWidth="2" className="opacity-0 transition-opacity duration-100 motion-reduce:transition-none" /></svg>
                </div>
              </div>
              <div data-metric data-format="smallPercent" data-values="0.22,0.24,0.23,0.25,0.24,0.27,0.26,0.28,0.3,0.31" className="rounded-lg border border-gray-700 bg-gray-900 p-4 transition-colors duration-150 hover:border-gray-600">
                <p className="text-xs font-medium text-gray-400">Error rate</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p data-metric-value className="text-xl font-semibold tabular-nums text-white">0.31%</p>
                    <p data-metric-delta className="mt-0.5 text-xs font-medium text-red-400 data-scrubbing:text-gray-400">+0.06%</p>
                  </div>
                  <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible"><polyline points="0.0,24.0 7.1,18.7 14.2,21.3 21.3,16.0 28.4,18.7 35.6,10.7 42.7,13.3 49.8,8.0 56.9,2.7 64.0,0.0" fill="none" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle data-metric-dot r="3.5" fill="#f87171" stroke="#111827" strokeWidth="2" className="opacity-0 transition-opacity duration-100 motion-reduce:transition-none" /></svg>
                </div>
              </div>
          </div>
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
    <div ref={rootReference} className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}
