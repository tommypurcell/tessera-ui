'use client'

import { useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type SliderRangeHistogramVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

// Price range over a histogram. Both thumbs follow the pointer 1:1 (pointer capture), can't cross,
// light the bars inside the range and update the label live; on release they settle on a bar edge.
function wireRangeHistogram(root: HTMLElement): () => void {
  const track = root.querySelector<HTMLElement>('[data-track]')
  const fill = root.querySelector<HTMLElement>('[data-fill]')
  const label = root.querySelector<HTMLElement>('[data-range-label]')
  const thumbs = Array.from(root.querySelectorAll<HTMLElement>('[data-thumb]'))
  const bars = Array.from(root.querySelectorAll<HTMLElement>('[data-bar]'))
  if (!track || !fill || thumbs.length !== 2) return () => {}
  const max = Number(thumbs[0].getAttribute('aria-valuemax') ?? 1000)
  const bucket = max / Math.max(1, bars.length)
  const gap = bucket
  const values = thumbs.map((thumb) => Number(thumb.getAttribute('aria-valuenow') ?? 0))
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const price = (value: number) => `$${(Math.round(value / 10) * 10).toLocaleString('en-US')}`
  let active = -1
  let frame = 0
  let left = 0
  let width = 1
  let settleTimer = 0

  const paint = () => {
    frame = 0
    const [low, high] = values
    thumbs.forEach((thumb, index) => {
      thumb.style.left = `${((values[index] / max) * 100).toFixed(3)}%`
      thumb.setAttribute('aria-valuenow', String(Math.round(values[index])))
      thumb.setAttribute('aria-valuetext', price(values[index]))
    })
    fill.style.left = `${((low / max) * 100).toFixed(3)}%`
    fill.style.right = `${(100 - (high / max) * 100).toFixed(3)}%`
    bars.forEach((bar, index) =>
      bar.toggleAttribute(
        'data-on',
        (index + 0.5) * bucket >= low && (index + 0.5) * bucket <= high,
      ),
    )
    if (label) label.textContent = `${price(low)} – ${price(high)}`
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  const setValue = (index: number, next: number) => {
    const low = index === 0 ? 0 : values[0] + gap
    const high = index === 0 ? values[1] - gap : max
    values[index] = Math.min(high, Math.max(low, next))
    schedule()
  }
  // Ease onto the nearest bar edge after a drag.
  const settle = (index: number) => {
    if (!reducedMotion.matches) {
      root.setAttribute('data-settling', '')
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => root.removeAttribute('data-settling'), 180)
    }
    setValue(index, Math.round(values[index] / bucket) * bucket)
  }
  const fromPointer = (event: PointerEvent) =>
    setValue(active, ((event.clientX - left) / width) * max)

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return
    const rect = track.getBoundingClientRect()
    left = rect.left
    width = rect.width || 1
    const target = (event.target as Element).closest<HTMLElement>('[data-thumb]')
    const at = ((event.clientX - left) / width) * max
    active = target
      ? thumbs.indexOf(target)
      : Math.abs(at - values[0]) <= Math.abs(at - values[1])
        ? 0
        : 1
    if (!target && at < values[0]) active = 0
    if (!target && at > values[1]) active = 1
    root.removeAttribute('data-settling')
    track.setPointerCapture(event.pointerId)
    thumbs[active].setAttribute('data-dragging', '')
    event.preventDefault()
    if (!target) fromPointer(event)
  }
  const onPointerMove = (event: PointerEvent) => {
    if (active >= 0 && track.hasPointerCapture(event.pointerId)) fromPointer(event)
  }
  const onPointerUp = (event: PointerEvent) => {
    if (active < 0) return
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId)
    thumbs[active].removeAttribute('data-dragging')
    settle(active)
    active = -1
  }
  const keyHandlers = thumbs.map((thumb, index) => {
    const onKeyDown = (event: KeyboardEvent) => {
      const step = event.shiftKey ? bucket * 2 : 10
      const moves: Record<string, number> = {
        ArrowLeft: values[index] - step,
        ArrowDown: values[index] - step,
        ArrowRight: values[index] + step,
        ArrowUp: values[index] + step,
        PageDown: values[index] - bucket * 4,
        PageUp: values[index] + bucket * 4,
        Home: 0,
        End: max,
      }
      if (!(event.key in moves)) return
      event.preventDefault()
      setValue(index, moves[event.key])
    }
    thumb.addEventListener('keydown', onKeyDown)
    return () => thumb.removeEventListener('keydown', onKeyDown)
  })

  track.addEventListener('pointerdown', onPointerDown)
  track.addEventListener('pointermove', onPointerMove)
  track.addEventListener('pointerup', onPointerUp)
  track.addEventListener('pointercancel', onPointerUp)
  schedule()
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(settleTimer)
    track.removeEventListener('pointerdown', onPointerDown)
    track.removeEventListener('pointermove', onPointerMove)
    track.removeEventListener('pointerup', onPointerUp)
    track.removeEventListener('pointercancel', onPointerUp)
    keyHandlers.forEach((remove) => remove())
  }
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 * Interaction is plain DOM code (wireRangeHistogram) so it behaves the same as the HTML version.
 */
export function SliderRangeHistogramVariant1Dark({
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
}: SliderRangeHistogramVariant1DarkProps) {
  const rootReference = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const roots = Array.from(rootReference.current?.querySelectorAll<HTMLElement>('[data-range-histogram]') ?? [])
    const cleanups = roots.map((root) => wireRangeHistogram(root))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [state, children, renderContent])

  const defaultContent = (
    <>
      <div data-range-histogram className="w-full max-w-sm rounded-lg border border-gray-700 bg-gray-900 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Price range</p>
              <p data-range-label className="text-sm tabular-nums text-gray-400">$300 – $1,000</p>
            </div>
      
            <div className="mt-4 flex h-16 items-end gap-0.5">
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '17%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '20%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '33%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '29%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '44%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '46%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '44%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '63%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '53%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '72%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '62%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '58%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '64%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '70%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '44%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '41%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '44%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '43%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '30%'}}></div>
                <div data-bar data-on className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '21%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '20%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '7%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '8%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '6%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '5%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '5%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '6%'}}></div>
                <div data-bar className="flex-1 rounded-t-sm bg-gray-700 transition-colors duration-100 data-on:bg-white motion-reduce:transition-none" style={{height: '7%'}}></div>
            </div>
      
            <div data-track className="relative mt-2 h-5 cursor-pointer touch-none">
              <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-gray-700"></div>
              <div data-fill className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-white in-data-settling:transition-[left,right] in-data-settling:duration-150 in-data-settling:ease-out" style={{left: '21.43%', right: '28.57%'}}></div>
      
              <span data-thumb="min" className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gray-100 bg-gray-900 shadow cursor-grab transition-[scale] duration-150 outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 data-dragging:scale-125 data-dragging:cursor-grabbing in-data-settling:transition-[left,scale] in-data-settling:ease-out motion-reduce:transition-none" style={{left: '21.43%'}} role="slider" aria-label="Minimum price" aria-valuemin={0} aria-valuemax={1400} aria-valuenow={300} aria-valuetext="$300" tabIndex={0}></span>
              <span data-thumb="max" className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gray-100 bg-gray-900 shadow cursor-grab transition-[scale] duration-150 outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 data-dragging:scale-125 data-dragging:cursor-grabbing in-data-settling:transition-[left,scale] in-data-settling:ease-out motion-reduce:transition-none" style={{left: '71.43%'}} role="slider" aria-label="Maximum price" aria-valuemin={0} aria-valuemax={1400} aria-valuenow={1000} aria-valuetext="$1,000" tabIndex={0}></span>
            </div>
      
            <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
              <span>$0</span>
              <span>$1,400</span>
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
