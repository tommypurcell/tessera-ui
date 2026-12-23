'use client'

import { useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type EventCountdownHeroVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

// Event countdown: ticks live towards a fixed start time, on the second boundary; a changed digit
// slides in. RSVP toggles between "RSVP now" and "You're going" with a pressed state.
function wireCountdown(root: HTMLElement): () => void {
  const target = new Date(root.dataset.countdown || '2027-03-14T09:00:00-07:00').getTime()
  const units = Array.from(root.querySelectorAll<HTMLElement>('[data-unit]'))
  const rsvp = root.querySelector<HTMLButtonElement>('[data-rsvp]')
  const rsvpLabel = root.querySelector<HTMLElement>('[data-rsvp-label]')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let timer = 0

  const tick = () => {
    const remaining = Math.max(0, target - Date.now())
    const seconds = Math.floor(remaining / 1000)
    const parts: Record<string, number> = {
      days: Math.floor(seconds / 86400),
      hours: Math.floor((seconds % 86400) / 3600),
      mins: Math.floor((seconds % 3600) / 60),
      secs: seconds % 60,
    }
    units.forEach((unit) => {
      const text = String(parts[unit.dataset.unit ?? ''] ?? 0).padStart(2, '0')
      if (unit.textContent === text) return
      unit.textContent = text
      if (!reducedMotion.matches && timer) {
        unit.animate(
          [
            { opacity: 0, transform: 'translateY(-40%)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' },
        )
      }
    })
    if (remaining > 0) timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
  }
  const onRsvp = () => {
    if (!rsvp) return
    const going = rsvp.getAttribute('aria-pressed') !== 'true'
    rsvp.setAttribute('aria-pressed', String(going))
    if (rsvpLabel) rsvpLabel.textContent = going ? 'You’re going' : 'RSVP now'
  }

  tick()
  rsvp?.addEventListener('click', onRsvp)
  return () => {
    clearTimeout(timer)
    rsvp?.removeEventListener('click', onRsvp)
  }
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 * Interaction is plain DOM code (wireCountdown) so it behaves the same as the HTML version.
 */
export function EventCountdownHeroVariant1Dark({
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
}: EventCountdownHeroVariant1DarkProps) {
  const rootReference = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const roots = Array.from(rootReference.current?.querySelectorAll<HTMLElement>('[data-countdown]') ?? [])
    const cleanups = roots.map((root) => wireCountdown(root))
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [state, children, renderContent])

  const defaultContent = (
    <>
      <div data-countdown="2027-03-14T09:00:00-07:00" className="overflow-hidden rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-900 to-blue-900 p-8 text-center text-white">
            <p className="text-xs font-semibold tracking-wide text-blue-300 uppercase">Save the date</p>
            <h1 className="mt-1 text-2xl font-bold">Tessera Conf 2027</h1>
            <p className="mt-1 text-sm text-blue-200">March 14, 2027 · San Francisco, CA</p>
      
            <div className="mt-6 grid grid-cols-4 gap-2">
              <div className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-3 overflow-hidden">
                <span data-unit="days" className="inline-block font-mono text-2xl font-bold tabular-nums">81</span>
                <span className="text-[10px] font-medium tracking-wide text-blue-200 uppercase">Days</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-3 overflow-hidden">
                <span data-unit="hours" className="inline-block font-mono text-2xl font-bold tabular-nums">09</span>
                <span className="text-[10px] font-medium tracking-wide text-blue-200 uppercase">Hrs</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-3 overflow-hidden">
                <span data-unit="mins" className="inline-block font-mono text-2xl font-bold tabular-nums">00</span>
                <span className="text-[10px] font-medium tracking-wide text-blue-200 uppercase">Min</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-3 overflow-hidden">
                <span data-unit="secs" className="inline-block font-mono text-2xl font-bold tabular-nums">00</span>
                <span className="text-[10px] font-medium tracking-wide text-blue-200 uppercase">Sec</span>
              </div>
            </div>
      
            <button
              type="button"
              data-rsvp
              aria-pressed="false"
              className="mt-6 flex w-full items-center justify-center gap-1.5 rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-blue-900 transition hover:bg-blue-50 active:scale-[.98] aria-pressed:bg-white/15 aria-pressed:text-white aria-pressed:ring-1 aria-pressed:ring-white/40 aria-pressed:ring-inset aria-pressed:hover:bg-white/20 motion-reduce:transition-none"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="hidden size-4 in-aria-pressed:block">
                <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
              </svg>
              <span data-rsvp-label>RSVP now</span>
            </button>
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
