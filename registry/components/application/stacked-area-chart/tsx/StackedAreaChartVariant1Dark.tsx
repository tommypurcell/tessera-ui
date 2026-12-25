'use client'

import { useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type StackedAreaChartVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

// Stacked area chart: the crosshair and tooltip follow the pointer with no easing; the tooltip shows
// the nearest month's value for every series and the band under the pointer is emphasised. Legend pills highlight a series on hover and toggle it
// on click; the stack re-flows with a short tween.
function wireStackedArea(root: HTMLElement): () => void {
  const plot = root.querySelector<HTMLElement>('[data-plot]')
  const svg = plot?.querySelector('svg')
  const tooltip = root.querySelector<HTMLElement>('[data-tooltip]')
  const crosshair = root.querySelector<SVGElement>('[data-crosshair]')
  if (!plot || !svg || !tooltip || !crosshair) return () => {}
  const areas = Array.from(svg.querySelectorAll<SVGPathElement>('[data-area]'))
  const lines = Array.from(svg.querySelectorAll<SVGPathElement>('[data-line]'))
  const legend = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-legend]'))
  const rows = Array.from(tooltip.querySelectorAll<HTMLElement>('[data-row]'))
  const title = tooltip.querySelector<HTMLElement>('[data-tooltip-title]')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const width = 480
  const height = 200
  const signupsPerUnit = 10
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]

  // The drawn lines are the data: each series' value is its band thickness.
  const tops = lines.map((line) =>
    (line.getAttribute('d') ?? '')
      .split(/[ML]/)
      .filter((point) => point.trim())
      .map((point) => Number(point.split(',')[1])),
  )
  const values = tops.map((top, series) =>
    top.map((y, index) =>
      Math.round(((series === 0 ? height : tops[series - 1][index]) - y) * signupsPerUnit),
    ),
  )
  const count = values[0]?.length ?? 0
  const step = width / (count - 1)
  const visible = values.map(() => true)
  let shown = tops.map((top) => top.slice())
  let tween = 0
  let frame = 0
  let box: DOMRect | null = null
  let hoverIndex = -1
  let hoverSeries = -1
  let legendSeries = -1
  let pointerY = 0
  let pointerX = 0
  let tipWidth = 0
  let tipHeight = 0

  const stackFor = () => {
    const base = new Array(count).fill(height)
    return values.map((series, index) => {
      const top = series.map((value, i) => base[i] - (visible[index] ? value / signupsPerUnit : 0))
      top.forEach((y, i) => (base[i] = y))
      return top
    })
  }
  const point = (y: number, i: number) => `${(i * step).toFixed(1)},${y.toFixed(1)}`
  const draw = (stack: number[][]) => {
    stack.forEach((top, series) => {
      const base = series === 0 ? new Array(count).fill(height) : stack[series - 1]
      const edge = top.map(point).join(' L')
      const floor = base.map(point).reverse().join(' L')
      areas[series]?.setAttribute('d', `M${edge} L${floor} Z`)
      lines[series]?.setAttribute('d', `M${edge}`)
    })
  }
  const restack = () => {
    const from = shown.map((top) => top.slice())
    const to = stackFor()
    cancelAnimationFrame(tween)
    if (reducedMotion.matches) {
      shown = to
      draw(shown)
      return
    }
    const start = performance.now()
    const run = (now: number) => {
      const t = Math.min(1, (now - start) / 280)
      const eased = 1 - Math.pow(1 - t, 3)
      shown = from.map((top, s) => top.map((y, i) => y + (to[s][i] - y) * eased))
      draw(shown)
      if (t < 1) tween = requestAnimationFrame(run)
    }
    tween = requestAnimationFrame(run)
  }

  const emphasise = (series: number) => {
    areas.forEach(
      (area, index) => (area.style.opacity = series < 0 || series === index ? '1' : '0.3'),
    )
    lines.forEach((line, index) => {
      // A hidden series collapses onto the one below; hide its edge so it doesn't recolour that line.
      line.style.opacity = !visible[index] ? '0' : series < 0 || series === index ? '1' : '0.25'
    })
    legend.forEach((button, index) => button.toggleAttribute('data-active', series === index))
  }

  const render = () => {
    frame = 0
    emphasise(hoverIndex < 0 ? legendSeries : hoverSeries)
    if (hoverIndex < 0 || !box) {
      tooltip.style.opacity = '0'
      crosshair.style.opacity = '0'
      return
    }
    crosshair.style.opacity = '1'
    if (title) title.textContent = `${months[hoverIndex] ?? ''} 2026`
    rows.forEach((row) => {
      const series = Number(row.dataset.row)
      row.hidden = !visible[series]
      row.toggleAttribute('data-active', series === hoverSeries)
      row.toggleAttribute('data-dim', hoverSeries >= 0 && series !== hoverSeries)
      const value = row.querySelector('[data-value]')
      if (value) value.textContent = values[series][hoverIndex].toLocaleString('en-US')
    })
    tipWidth = tooltip.offsetWidth
    tipHeight = tooltip.offsetHeight
    place()
    tooltip.style.opacity = '1'
  }
  // Position only, written straight from the pointer event: no easing, no frame of lag.
  const place = () => {
    if (!box) return
    crosshair.style.transform = `translateX(${((pointerX / box.width) * width).toFixed(2)}px)`
    const left = pointerX + 14 + tipWidth > box.width ? Math.max(-8, pointerX - 14 - tipWidth) : pointerX + 14
    const top = Math.min(Math.max(pointerY - tipHeight / 2, -8), box.height - tipHeight + 8)
    tooltip.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(render)
  }

  const onPointerMove = (event: PointerEvent) => {
    box ??= svg.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * width
    const y = ((event.clientY - box.top) / box.height) * height
    pointerY = event.clientY - box.top
    pointerX = Math.min(box.width, Math.max(0, event.clientX - box.left))
    if (hoverIndex >= 0) place()
    const lastIndex = hoverIndex
    const lastSeries = hoverSeries
    hoverIndex = Math.min(count - 1, Math.max(0, Math.round(x / step)))
    hoverSeries = -1
    for (let series = shown.length - 1; series >= 0; series -= 1) {
      const base = series === 0 ? height : shown[series - 1][hoverIndex]
      if (visible[series] && y >= shown[series][hoverIndex] && y <= base) hoverSeries = series
    }
    // Content only changes when the nearest month or the hovered band does.
    if (hoverIndex !== lastIndex || hoverSeries !== lastSeries) schedule()
  }
  const onPointerLeave = () => {
    box = null
    hoverIndex = -1
    schedule()
  }
  const legendHandlers = legend.map((button, index) => {
    const enter = () => {
      legendSeries = visible[index] ? index : -1
      schedule()
    }
    const leave = () => {
      legendSeries = -1
      schedule()
    }
    const click = () => {
      if (visible[index] && visible.filter(Boolean).length === 1) return
      visible[index] = !visible[index]
      button.setAttribute('aria-pressed', String(visible[index]))
      legendSeries = visible[index] ? index : -1
      restack()
      schedule()
    }
    button.addEventListener('pointerenter', enter)
    button.addEventListener('pointerleave', leave)
    button.addEventListener('click', click)
    return () => {
      button.removeEventListener('pointerenter', enter)
      button.removeEventListener('pointerleave', leave)
      button.removeEventListener('click', click)
    }
  })

  plot.addEventListener('pointermove', onPointerMove)
  plot.addEventListener('pointerdown', onPointerMove)
  plot.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('resize', onPointerLeave)
  window.addEventListener('scroll', onPointerLeave, { passive: true })
  return () => {
    cancelAnimationFrame(frame)
    cancelAnimationFrame(tween)
    plot.removeEventListener('pointermove', onPointerMove)
    plot.removeEventListener('pointerdown', onPointerMove)
    plot.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('resize', onPointerLeave)
    window.removeEventListener('scroll', onPointerLeave)
    legendHandlers.forEach((remove) => remove())
  }
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 * Interaction is plain DOM code (wireStackedArea) so it behaves the same as the HTML version.
 */
export function StackedAreaChartVariant1Dark({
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
}: StackedAreaChartVariant1DarkProps) {
  const rootReference = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const roots = Array.from(rootReference.current?.querySelectorAll<HTMLElement>('[data-stacked-area]') ?? [])
    const cleanups = roots.map((root) => wireStackedArea(root))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [state, children, renderContent])

  const defaultContent = (
    <>
      <div data-stacked-area className="w-full max-w-xl rounded-lg border border-gray-700 bg-gray-900 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Monthly signups by channel</p>
            </div>
      
            <div data-plot className="relative mt-4 cursor-crosshair touch-pan-y">
            <svg viewBox="0 0 480 200" className="w-full overflow-visible">
                <line x1="0" y1="0.0" x2="480" y2="0.0" stroke="#353536" strokeWidth="1" />
                <line x1="0" y1="66.7" x2="480" y2="66.7" stroke="#353536" strokeWidth="1" />
                <line x1="0" y1="133.3" x2="480" y2="133.3" stroke="#353536" strokeWidth="1" />
                <line x1="0" y1="200.0" x2="480" y2="200.0" stroke="#353536" strokeWidth="1" />
                <path data-area data-series="0" d="M0.0,152.7 L43.6,137.5 L87.3,120.5 L130.9,137.5 L174.5,124.2 L218.2,145.1 L261.8,133.7 L305.5,150.8 L349.1,114.8 L392.7,133.7 L436.4,114.8 L480.0,131.8 L480.0,200.0 L436.4,200.0 L392.7,200.0 L349.1,200.0 L305.5,200.0 L261.8,200.0 L218.2,200.0 L174.5,200.0 L130.9,200.0 L87.3,200.0 L43.6,200.0 L0.0,200.0 Z" fill="rgba(37,99,235,0.35)" stroke="none" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <path data-area data-series="1" d="M0.0,114.8 L43.6,78.8 L87.3,61.7 L130.9,95.8 L174.5,95.8 L218.2,116.7 L261.8,84.5 L305.5,88.3 L349.1,61.7 L392.7,101.5 L436.4,78.8 L480.0,90.2 L480.0,131.8 L436.4,114.8 L392.7,133.7 L349.1,114.8 L305.5,150.8 L261.8,133.7 L218.2,145.1 L174.5,124.2 L130.9,137.5 L87.3,120.5 L43.6,137.5 L0.0,152.7 Z" fill="rgba(96,165,250,0.35)" stroke="none" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <path data-area data-series="2" d="M0.0,82.6 L43.6,58.0 L87.3,18.2 L130.9,52.3 L174.5,50.4 L218.2,95.8 L261.8,46.6 L305.5,40.9 L349.1,37.1 L392.7,61.7 L436.4,59.8 L480.0,63.6 L480.0,90.2 L436.4,78.8 L392.7,101.5 L349.1,61.7 L305.5,88.3 L261.8,84.5 L218.2,116.7 L174.5,95.8 L130.9,95.8 L87.3,61.7 L43.6,78.8 L0.0,114.8 Z" fill="rgba(147,197,253,0.35)" stroke="none" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <path data-line data-series="0" d="M0.0,152.7 L43.6,137.5 L87.3,120.5 L130.9,137.5 L174.5,124.2 L218.2,145.1 L261.8,133.7 L305.5,150.8 L349.1,114.8 L392.7,133.7 L436.4,114.8 L480.0,131.8" fill="none" stroke="#2563eb" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <path data-line data-series="1" d="M0.0,114.8 L43.6,78.8 L87.3,61.7 L130.9,95.8 L174.5,95.8 L218.2,116.7 L261.8,84.5 L305.5,88.3 L349.1,61.7 L392.7,101.5 L436.4,78.8 L480.0,90.2" fill="none" stroke="#60a5fa" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <path data-line data-series="2" d="M0.0,82.6 L43.6,58.0 L87.3,18.2 L130.9,52.3 L174.5,50.4 L218.2,95.8 L261.8,46.6 L305.5,40.9 L349.1,37.1 L392.7,61.7 L436.4,59.8 L480.0,63.6" fill="none" stroke="#93c5fd" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
              <line data-crosshair x1="0" y1="0" x2="0" y2="200" stroke="#9ca3af" strokeWidth="1" vectorEffect="non-scaling-stroke" className="opacity-0 transition-opacity duration-150 motion-reduce:transition-none" />
            </svg>
              <div data-tooltip aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10 w-40 rounded-lg border border-gray-700 bg-gray-800/95 px-3 py-2 text-xs opacity-0 shadow-lg backdrop-blur-sm transition-opacity duration-150 motion-reduce:transition-none">
                <p data-tooltip-title className="mb-1.5 font-medium text-gray-400">Jan 2026</p>
                <div className="space-y-1">
                <div data-row="2" className="flex items-center gap-2 transition-colors duration-150 text-gray-300 data-dim:text-gray-500 data-active:font-semibold data-active:text-white">
                  <span className="h-0.5 w-2.5 rounded-full" style={{backgroundColor: '#93c5fd'}}></span>
                  <span className="grow">Paid</span>
                  <span data-value className="tabular-nums">0</span>
                </div>
                <div data-row="1" className="flex items-center gap-2 transition-colors duration-150 text-gray-300 data-dim:text-gray-500 data-active:font-semibold data-active:text-white">
                  <span className="h-0.5 w-2.5 rounded-full" style={{backgroundColor: '#60a5fa'}}></span>
                  <span className="grow">Referral</span>
                  <span data-value className="tabular-nums">0</span>
                </div>
                <div data-row="0" className="flex items-center gap-2 transition-colors duration-150 text-gray-300 data-dim:text-gray-500 data-active:font-semibold data-active:text-white">
                  <span className="h-0.5 w-2.5 rounded-full" style={{backgroundColor: '#2563eb'}}></span>
                  <span className="grow">Organic</span>
                  <span data-value className="tabular-nums">0</span>
                </div>
                </div>
              </div>
            </div>
      
            <div aria-hidden="true" className="relative mt-1.5 h-4 text-[11px] text-gray-500">
              <span className="absolute" style={{left: '0.0%'}}>Jan</span>
              <span className="absolute -translate-x-1/2" style={{left: '27.27%'}}>Apr</span>
              <span className="absolute -translate-x-1/2" style={{left: '54.55%'}}>Jul</span>
              <span className="absolute -translate-x-1/2" style={{left: '81.82%'}}>Oct</span>
              <span className="absolute -translate-x-full" style={{left: '100.0%'}}>Dec</span>
            </div>
      
            <div className="-ms-2 mt-2 flex items-center gap-1 text-xs text-gray-400">
              <button type="button" data-legend aria-pressed="true" className="flex items-center gap-1.5 rounded-full px-2 py-1 transition hover:bg-gray-800 data-active:bg-gray-800 aria-[pressed=false]:line-through aria-[pressed=false]:opacity-50 active:scale-95 motion-reduce:transition-none">
                <span className="size-2 rounded-full" style={{backgroundColor: '#2563eb'}}></span>Organic
              </button>
              <button type="button" data-legend aria-pressed="true" className="flex items-center gap-1.5 rounded-full px-2 py-1 transition hover:bg-gray-800 data-active:bg-gray-800 aria-[pressed=false]:line-through aria-[pressed=false]:opacity-50 active:scale-95 motion-reduce:transition-none">
                <span className="size-2 rounded-full" style={{backgroundColor: '#60a5fa'}}></span>Referral
              </button>
              <button type="button" data-legend aria-pressed="true" className="flex items-center gap-1.5 rounded-full px-2 py-1 transition hover:bg-gray-800 data-active:bg-gray-800 aria-[pressed=false]:line-through aria-[pressed=false]:opacity-50 active:scale-95 motion-reduce:transition-none">
                <span className="size-2 rounded-full" style={{backgroundColor: '#93c5fd'}}></span>Paid
              </button>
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
