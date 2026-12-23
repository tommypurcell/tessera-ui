'use client'

import { useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type ComparisonSliderVariant2DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

// Before/after compare: one photo, the "before" layer is the same image with a flat filter.
// Pointer down anywhere jumps the divider there; dragging tracks the pointer 1:1 (pointer capture,
// one write per animation frame, no CSS transition while dragging). Arrow keys nudge it.
function wireCompare(root: HTMLElement): () => void {
  const before = root.querySelector<HTMLElement>('[data-compare-before]')
  const handle = root.querySelector<HTMLElement>('[data-compare-handle]')
  if (!before || !handle) return () => {}
  const labels = Array.from(root.querySelectorAll<HTMLElement>('[data-compare-label]'))
  let position = Number(handle.getAttribute('aria-valuenow') ?? 50)
  let pending = position
  let frame = 0
  let left = 0
  let width = 1

  const paint = () => {
    frame = 0
    position = pending
    const value = position.toFixed(2)
    before.style.clipPath = `inset(0 ${(100 - position).toFixed(2)}% 0 0)`
    handle.style.left = `${value}%`
    handle.setAttribute('aria-valuenow', String(Math.round(position)))
    handle.setAttribute('aria-valuetext', `${Math.round(position)}% before`)
    // Fade a corner label out when the divider is about to cover it.
    labels.forEach((label) => {
      const hidden = label.dataset.compareLabel === 'before' ? position < 18 : position > 82
      label.style.opacity = hidden ? '0' : '1'
    })
  }
  const setPosition = (next: number) => {
    pending = Math.min(100, Math.max(0, next))
    if (!frame) frame = requestAnimationFrame(paint)
  }
  const fromPointer = (event: PointerEvent) => setPosition(((event.clientX - left) / width) * 100)

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return
    // Measure once per drag (inside the border, where the percentages apply).
    left = root.getBoundingClientRect().left + root.clientLeft
    width = root.clientWidth || 1
    root.setPointerCapture(event.pointerId)
    root.dataset.dragging = ''
    fromPointer(event)
    event.preventDefault()
  }
  const onPointerMove = (event: PointerEvent) => {
    if (root.hasPointerCapture(event.pointerId)) fromPointer(event)
  }
  const onPointerUp = (event: PointerEvent) => {
    if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId)
    delete root.dataset.dragging
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 1
    const moves: Record<string, number> = {
      ArrowLeft: pending - step,
      ArrowDown: pending - step,
      ArrowRight: pending + step,
      ArrowUp: pending + step,
      PageDown: pending - 10,
      PageUp: pending + 10,
      Home: 0,
      End: 100,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    setPosition(moves[event.key])
  }

  root.addEventListener('pointerdown', onPointerDown)
  root.addEventListener('pointermove', onPointerMove)
  root.addEventListener('pointerup', onPointerUp)
  root.addEventListener('pointercancel', onPointerUp)
  handle.addEventListener('keydown', onKeyDown)
  setPosition(position)
  return () => {
    cancelAnimationFrame(frame)
    root.removeEventListener('pointerdown', onPointerDown)
    root.removeEventListener('pointermove', onPointerMove)
    root.removeEventListener('pointerup', onPointerUp)
    root.removeEventListener('pointercancel', onPointerUp)
    handle.removeEventListener('keydown', onKeyDown)
  }
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 * Interaction is plain DOM code (wireCompare) so it behaves the same as the HTML version.
 */
export function ComparisonSliderVariant2Dark({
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
}: ComparisonSliderVariant2DarkProps) {
  const rootReference = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const roots = Array.from(rootReference.current?.querySelectorAll<HTMLElement>('[data-compare]') ?? [])
    const cleanups = roots.map((root) => wireCompare(root))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [state, children, renderContent])

  const defaultContent = (
    <>
      <div data-compare className="group relative aspect-video w-full cursor-ew-resize touch-pan-y overflow-hidden rounded-lg select-none">
            <img
              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=640&h=360&fit=crop"
              alt="Garden photo, before and after the edit"
              draggable="false"
              className="absolute inset-0 size-full object-cover"
            />
      
            <div data-compare-before className="absolute inset-0 size-full overflow-hidden" style={{clipPath: 'inset(0 65% 0 0)'}}>
              <img
                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=640&h=360&fit=crop"
                alt=""
                draggable="false"
                className="absolute inset-0 size-full object-cover"
                style={{filter: 'saturate(0.2) contrast(0.82) brightness(0.92) sepia(0.18)'}}
              />
            </div>
      
            <div
              data-compare-handle
              role="slider"
              tabIndex={0}
              aria-label="Before and after position"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={35}
              aria-valuetext="35% before"
              className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] outline-none"
              style={{left: '35%'}}
            >
              <span className="absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gray-900 text-white ring-1 ring-white/20 shadow-md transition-transform duration-150 group-hover:scale-110 group-data-dragging:scale-110 group-has-focus-visible:ring-2 group-has-focus-visible:ring-blue-500 motion-reduce:transition-none">
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
                </svg>
              </span>
            </div>
          </div>
      
          <div className="flex items-center justify-between text-xs font-medium text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-gray-600"></span>
              Before edit
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-blue-400"></span>
              After edit
            </span>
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
