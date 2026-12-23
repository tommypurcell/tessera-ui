'use client'

import { useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type CandlestickChartVariant1Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

// Candlestick chart: the crosshair and tooltip follow the pointer with no easing; the session under
// the pointer is highlighted, the tooltip shows its open/high/low/close, change and volume, and the
// header price follows its close.
function wireCandlestick(root: HTMLElement): () => void {
  const plot = root.querySelector<HTMLElement>('[data-plot]')
  const svg = plot?.querySelector('svg')
  const tooltip = root.querySelector<HTMLElement>('[data-tooltip]')
  const vertical = root.querySelector<SVGElement>('[data-crosshair-x]')
  const horizontal = root.querySelector<SVGElement>('[data-crosshair-y]')
  const price = root.querySelector<HTMLElement>('[data-price]')
  const change = root.querySelector<HTMLElement>('[data-change]')
  if (!plot || !svg || !tooltip || !vertical || !horizontal) return () => {}
  const width = 560
  const priceHeight = 200
  const height = 262
  // Price scale of the drawing: y = 0 is $111.72, each unit is $0.0879.
  const priceAt = (y: number) => 111.72 - y * 0.0879
  const sharesPerUnit = 60000
  const money = (value: number) => `$${value.toFixed(2)}`
  const defaults = {
    price: price?.textContent ?? '',
    change: change?.textContent ?? '',
    up: change?.hasAttribute('data-up') ?? false,
  }

  // Trading days ending Fri, Dec 18 2026 (weekends and Thanksgiving skipped).
  const wicks = Array.from(svg.querySelectorAll<SVGLineElement>('line[data-candle]'))
  const sessions: Date[] = []
  for (
    const day = new Date(2026, 11, 18);
    sessions.length < wicks.length;
    day.setDate(day.getDate() - 1)
  ) {
    const weekend = day.getDay() === 0 || day.getDay() === 6
    const thanksgiving = day.getMonth() === 10 && day.getDate() === 26
    if (!weekend && !thanksgiving) sessions.unshift(new Date(day))
  }
  const candles = wicks.map((wick, index) => {
    const body = svg.querySelector<SVGRectElement>(`rect[data-candle="${index}"]`)
    const volume = svg.querySelector<SVGRectElement>(`rect[data-volume="${index}"]`)
    const up = wick.hasAttribute('data-up')
    const top = Number(body?.getAttribute('y') ?? 0)
    const bottom = top + Number(body?.getAttribute('height') ?? 0)
    return {
      parts: [wick, body, volume].filter(
        (part): part is SVGLineElement | SVGRectElement => part !== null,
      ),
      x: Number(wick.getAttribute('x1')),
      up,
      open: priceAt(up ? bottom : top),
      close: priceAt(up ? top : bottom),
      high: priceAt(Number(wick.getAttribute('y1'))),
      low: priceAt(Number(wick.getAttribute('y2'))),
      volume: Number(volume?.getAttribute('height') ?? 0) * sharesPerUnit,
      date: sessions[index],
    }
  })
  const slot = width / Math.max(1, candles.length)
  const fields = Object.fromEntries(
    Array.from(tooltip.querySelectorAll<HTMLElement>('[data-tip]')).map((field) => [
      field.dataset.tip ?? '',
      field,
    ]),
  )
  let box: DOMRect | null = null
  let frame = 0
  let hover = -1
  let pointerY = 0
  let pointerX = 0
  let tipWidth = 0
  let tipHeight = 0

  const render = () => {
    frame = 0
    candles.forEach((candle, index) =>
      candle.parts.forEach(
        (part) => (part.style.opacity = hover < 0 || hover === index ? '1' : '0.35'),
      ),
    )
    if (hover < 0 || !box) {
      tooltip.style.opacity = '0'
      vertical.style.opacity = '0'
      horizontal.style.opacity = '0'
      if (price) price.textContent = defaults.price
      if (change) {
        change.textContent = defaults.change
        change.toggleAttribute('data-up', defaults.up)
      }
      return
    }
    const candle = candles[hover]
    const delta = candle.close - candle.open
    const percent = (delta / candle.open) * 100
    const sign = delta >= 0 ? '+' : '-'
    const day = candle.date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
    vertical.style.opacity = '1'
    if (fields.date) fields.date.textContent = day
    if (fields.open) fields.open.textContent = money(candle.open)
    if (fields.high) fields.high.textContent = money(candle.high)
    if (fields.low) fields.low.textContent = money(candle.low)
    if (fields.close) fields.close.textContent = money(candle.close)
    if (fields.change) {
      fields.change.textContent = `${sign}${Math.abs(delta).toFixed(2)} (${sign}${Math.abs(percent).toFixed(1)}%)`
      fields.change.toggleAttribute('data-up', delta >= 0)
    }
    if (fields.volume) fields.volume.textContent = `${(candle.volume / 1e6).toFixed(2)}M`
    if (price) price.textContent = money(candle.close)
    if (change) {
      change.textContent = `${sign}${Math.abs(percent).toFixed(1)}% (${day.replace(/^\w+, /, '')})`
      change.toggleAttribute('data-up', delta >= 0)
    }
    tipWidth = tooltip.offsetWidth
    tipHeight = tooltip.offsetHeight
    place()
    tooltip.style.opacity = '1'
  }
  // Position only, written straight from the pointer event: no easing, no frame of lag.
  const place = () => {
    if (!box) return
    const scale = box.height / height
    const y = Math.min(pointerY / scale, priceHeight)
    vertical.style.transform = `translateX(${((pointerX / box.width) * width).toFixed(2)}px)`
    horizontal.style.transform = `translateY(${y.toFixed(2)}px)`
    horizontal.style.opacity = pointerY / scale <= priceHeight ? '1' : '0'
    const left = pointerX + 16 + tipWidth > box.width ? pointerX - 16 - tipWidth : pointerX + 16
    const top = Math.min(Math.max(pointerY - tipHeight / 2, 0), box.height - tipHeight)
    tooltip.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(render)
  }
  const onPointerMove = (event: PointerEvent) => {
    box ??= svg.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * width
    pointerY = event.clientY - box.top
    pointerX = Math.min(box.width, Math.max(0, event.clientX - box.left))
    if (hover >= 0) place()
    const last = hover
    hover = Math.min(candles.length - 1, Math.max(0, Math.floor(x / slot)))
    // Content only changes when the session under the pointer does.
    if (hover !== last) schedule()
  }
  const onPointerLeave = () => {
    box = null
    hover = -1
    schedule()
  }
  plot.addEventListener('pointermove', onPointerMove)
  plot.addEventListener('pointerdown', onPointerMove)
  plot.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('resize', onPointerLeave)
  window.addEventListener('scroll', onPointerLeave, { passive: true })
  return () => {
    cancelAnimationFrame(frame)
    plot.removeEventListener('pointermove', onPointerMove)
    plot.removeEventListener('pointerdown', onPointerMove)
    plot.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('resize', onPointerLeave)
    window.removeEventListener('scroll', onPointerLeave)
  }
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 * Interaction is plain DOM code (wireCandlestick) so it behaves the same as the HTML version.
 */
export function CandlestickChartVariant1({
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
}: CandlestickChartVariant1Props) {
  const rootReference = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const roots = Array.from(rootReference.current?.querySelectorAll<HTMLElement>('[data-candlestick]') ?? [])
    const cleanups = roots.map((root) => wireCandlestick(root))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [state, children, renderContent])

  const defaultContent = (
    <>
      <div data-candlestick className="w-full max-w-2xl rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900">TSSR</p>
                <p className="text-xs text-gray-500">Tessera Inc. &middot; NASDAQ</p>
              </div>
              <div className="text-right">
                <p data-price className="text-lg font-semibold tabular-nums text-gray-900">$98.75</p>
                <p data-change className="text-xs font-medium tabular-nums text-red-600 data-up:text-emerald-600">-1.3% (24d)</p>
              </div>
            </div>
      
            <div data-plot className="relative mt-4 cursor-crosshair touch-pan-y">
            <svg viewBox="0 0 560 262" className="w-full overflow-visible">
                <line x1="0" y1="0.0" x2="560" y2="0.0" stroke="#e5e7eb" strokeWidth="1" />
                <line x1="0" y1="66.7" x2="560" y2="66.7" stroke="#e5e7eb" strokeWidth="1" />
                <line x1="0" y1="133.3" x2="560" y2="133.3" stroke="#e5e7eb" strokeWidth="1" />
                <line x1="0" y1="200.0" x2="560" y2="200.0" stroke="#e5e7eb" strokeWidth="1" />
                <line data-candle="0" x1="11.7" y1="118.2" x2="11.7" y2="159.2" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="0" x="5.2" y="132.8" width="12.8" height="2.3" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="1" data-up x1="35.0" y1="117.4" x2="35.0" y2="140.0" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="1" x="28.6" y="132.7" width="12.8" height="2.5" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="2" data-up x1="58.3" y1="99.0" x2="58.3" y2="135.1" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="2" x="51.9" y="119.7" width="12.8" height="13.0" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="3" x1="81.7" y1="98.6" x2="81.7" y2="171.4" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="3" x="75.2" y="119.7" width="12.8" height="33.6" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="4" data-up x1="105.0" y1="84.7" x2="105.0" y2="170.4" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="4" x="98.6" y="109.8" width="12.8" height="43.5" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="5" x1="128.3" y1="109.4" x2="128.3" y2="151.4" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="5" x="121.9" y="109.8" width="12.8" height="27.8" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="6" x1="151.7" y1="131.4" x2="151.7" y2="163.5" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="6" x="145.2" y="137.7" width="12.8" height="25.0" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="7" x1="175.0" y1="140.7" x2="175.0" y2="179.6" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="7" x="168.6" y="162.7" width="12.8" height="3.4" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="8" data-up x1="198.3" y1="147.0" x2="198.3" y2="178.0" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="8" x="191.9" y="164.3" width="12.8" height="1.8" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="9" data-up x1="221.7" y1="93.5" x2="221.7" y2="186.2" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="9" x="215.2" y="119.5" width="12.8" height="44.8" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="10" x1="245.0" y1="113.5" x2="245.0" y2="141.2" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="10" x="238.6" y="119.5" width="12.8" height="14.2" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="11" data-up x1="268.3" y1="98.4" x2="268.3" y2="155.7" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="11" x="261.9" y="108.9" width="12.8" height="24.8" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="12" data-up x1="291.7" y1="45.4" x2="291.7" y2="108.9" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="12" x="285.2" y="67.5" width="12.8" height="41.4" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="13" data-up x1="315.0" y1="18.0" x2="315.0" y2="93.0" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="13" x="308.6" y="30.2" width="12.8" height="37.3" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="14" x1="338.3" y1="13.8" x2="338.3" y2="85.7" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="14" x="331.9" y="30.2" width="12.8" height="35.2" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="15" x1="361.7" y1="56.7" x2="361.7" y2="124.4" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="15" x="355.2" y="65.4" width="12.8" height="33.9" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="16" x1="385.0" y1="92.9" x2="385.0" y2="133.2" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="16" x="378.6" y="99.3" width="12.8" height="31.3" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="17" data-up x1="408.3" y1="98.5" x2="408.3" y2="145.1" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="17" x="401.9" y="103.1" width="12.8" height="27.5" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="18" x1="431.7" y1="84.0" x2="431.7" y2="131.5" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="18" x="425.2" y="103.1" width="12.8" height="25.0" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="19" x1="455.0" y1="117.1" x2="455.0" y2="165.0" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="19" x="448.6" y="128.1" width="12.8" height="31.4" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="20" data-up x1="478.3" y1="96.0" x2="478.3" y2="167.4" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="20" x="471.9" y="117.0" width="12.8" height="42.5" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="21" x1="501.7" y1="106.7" x2="501.7" y2="162.5" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="21" x="495.2" y="117.0" width="12.8" height="23.2" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="22" x1="525.0" y1="114.4" x2="525.0" y2="178.6" stroke="#ef4444" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="22" x="518.6" y="140.2" width="12.8" height="32.8" fill="#ef4444" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <line data-candle="23" data-up x1="548.3" y1="139.0" x2="548.3" y2="180.7" stroke="#10b981" strokeWidth="1.5" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-candle="23" x="541.9" y="147.6" width="12.8" height="25.4" fill="#10b981" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="0" x="5.2" y="230.5" width="12.8" height="31.5" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="1" x="28.6" y="228.4" width="12.8" height="33.6" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="2" x="51.9" y="237.6" width="12.8" height="24.4" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="3" x="75.2" y="249.1" width="12.8" height="12.9" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="4" x="98.6" y="223.9" width="12.8" height="38.1" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="5" x="121.9" y="248.4" width="12.8" height="13.6" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="6" x="145.2" y="230.5" width="12.8" height="31.5" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="7" x="168.6" y="222.8" width="12.8" height="39.2" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="8" x="191.9" y="238.7" width="12.8" height="23.3" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="9" x="215.2" y="219.8" width="12.8" height="42.2" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="10" x="238.6" y="247.9" width="12.8" height="14.1" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="11" x="261.9" y="234.0" width="12.8" height="28.0" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="12" x="285.2" y="241.7" width="12.8" height="20.3" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="13" x="308.6" y="233.5" width="12.8" height="28.5" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="14" x="331.9" y="239.1" width="12.8" height="22.9" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="15" x="355.2" y="217.6" width="12.8" height="44.4" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="16" x="378.6" y="248.3" width="12.8" height="13.7" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="17" x="401.9" y="231.3" width="12.8" height="30.7" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="18" x="425.2" y="222.6" width="12.8" height="39.4" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="19" x="448.6" y="239.1" width="12.8" height="22.9" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="20" x="471.9" y="212.0" width="12.8" height="50.0" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="21" x="495.2" y="222.7" width="12.8" height="39.3" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="22" x="518.6" y="239.6" width="12.8" height="22.4" fill="#fecaca" className="transition-opacity duration-150 motion-reduce:transition-none" />
                <rect data-volume="23" x="541.9" y="247.8" width="12.8" height="14.2" fill="#a7f3d0" className="transition-opacity duration-150 motion-reduce:transition-none" />
              <line data-crosshair-x x1="0" y1="0" x2="0" y2="262" stroke="#9ca3af" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className="pointer-events-none opacity-0 transition-opacity duration-100 motion-reduce:transition-none" />
              <line data-crosshair-y x1="0" y1="0" x2="560" y2="0" stroke="#9ca3af" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className="pointer-events-none opacity-0" />
            </svg>
              <div data-tooltip aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10 w-44 rounded-lg border border-gray-200 bg-white/95 px-3 py-2 text-xs opacity-0 shadow-lg backdrop-blur-sm transition-opacity duration-150 motion-reduce:transition-none">
                <p data-tip="date" className="mb-1.5 font-medium text-gray-500">&nbsp;</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
                  <dt className="text-gray-500">Open</dt>
                  <dd data-tip="open" className="text-right font-medium text-gray-900">&nbsp;</dd>
                  <dt className="text-gray-500">High</dt>
                  <dd data-tip="high" className="text-right font-medium text-gray-900">&nbsp;</dd>
                  <dt className="text-gray-500">Low</dt>
                  <dd data-tip="low" className="text-right font-medium text-gray-900">&nbsp;</dd>
                  <dt className="text-gray-500">Close</dt>
                  <dd data-tip="close" className="text-right font-medium text-gray-900">&nbsp;</dd>
                  <dt className="text-gray-500">Change</dt>
                  <dd data-tip="change" className="text-right font-medium text-red-600 data-up:text-emerald-600">&nbsp;</dd>
                  <dt className="text-gray-500">Volume</dt>
                  <dd data-tip="volume" className="text-right font-medium text-gray-900">&nbsp;</dd>
                </dl>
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
