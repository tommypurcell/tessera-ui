'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library).
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type Segment = {
  value: string
  label: string
  /** Optional content after the label, such as a badge. */
  accessory?: ReactNode
}

export type SegmentedControlProps = {
  options: Segment[]
  /** Selected option value. */
  value: string
  onValueChange: (value: string) => void
  /** Accessible name of the group. */
  label?: string
  /** Called when the pointer or focus reaches an option, before it is chosen. Use it to start loading what that option shows. */
  onOptionIntent?: (value: string) => void
  /** Stretch to the container's width and share it equally between the segments, like an iOS segmented control on a phone. */
  fullWidth?: boolean
  className?: string
}

const DEFAULT_OPTIONS: Segment[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

const DEFAULT_STATS: Record<string, { amount: string; delta: string }> = {
  day: { amount: '1,284', delta: '+4.2% vs yesterday' },
  week: { amount: '8,931', delta: '+12.6% vs last week' },
  month: { amount: '36,402', delta: '+8.1% vs last month' },
  year: { amount: '412,870', delta: '+21.4% vs last year' },
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

/**
 * A segmented control. One highlight glides under the chosen option. When the options are wider than the container
 * the track scrolls inside itself and fades only the side with more to see. Arrow keys, Home and End move the selection.
 */
export function SegmentedControl({
  options,
  value,
  onValueChange,
  label,
  onOptionIntent,
  fullWidth,
  className,
}: SegmentedControlProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null)
  const [ready, setReady] = useState(false)
  const [edges, setEdges] = useState({ start: false, end: false })
  const keyboard = useRef(false)
  const firstReveal = useRef(true)
  const reduced = usePrefersReducedMotion()
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )

  const measure = useCallback(() => {
    const node = refs.current[selectedIndex]
    const track = trackRef.current
    if (track) {
      const rest = track.scrollWidth - track.clientWidth - Math.abs(track.scrollLeft)
      const start = Math.abs(track.scrollLeft) > 1
      const end = rest > 1
      setEdges((current) => (current.start === start && current.end === end ? current : { start, end }))
    }
    if (!node) return
    // Physical left: offsetLeft is measured from the same padding edge in LTR and RTL.
    setThumb((current) =>
      current && current.x === node.offsetLeft && current.width === node.offsetWidth
        ? current
        : { x: node.offsetLeft, width: node.offsetWidth },
    )
  }, [selectedIndex])

  useLayoutEffect(() => {
    measure()
    const track = trackRef.current
    if (!track) return
    track.addEventListener('scroll', measure, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(track)
    return () => {
      track.removeEventListener('scroll', measure)
      observer?.disconnect()
    }
  }, [measure, options.length])

  useEffect(() => {
    if (!thumb || ready) return
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [thumb, ready])

  // The selected option is always scrolled fully into view, with a little room so it clears the fade.
  useEffect(() => {
    const track = trackRef.current
    const node = refs.current[selectedIndex]
    if (!track || !node || track.scrollWidth <= track.clientWidth) {
      firstReveal.current = false
      return
    }
    const room = 20
    const start = node.offsetLeft - room
    const end = node.offsetLeft + node.offsetWidth + room - track.clientWidth
    const left = track.scrollLeft > start ? start : track.scrollLeft < end ? end : track.scrollLeft
    if (left !== track.scrollLeft) {
      track.scrollTo({
        left: Math.max(0, left),
        behavior: firstReveal.current || reduced || keyboard.current ? 'auto' : 'smooth',
      })
    }
    firstReveal.current = false
  }, [selectedIndex, reduced])

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const flip = trackRef.current && getComputedStyle(trackRef.current).direction === 'rtl' ? -1 : 1
    const steps: Record<string, number> = { ArrowRight: flip, ArrowLeft: -flip, ArrowDown: 1, ArrowUp: -1 }
    const step = steps[event.key] ?? 0
    const last = options.length - 1
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? last
          : step
            ? (selectedIndex + step + options.length) % options.length
            : -1
    if (target < 0 || !options[target]) return
    event.preventDefault()
    keyboard.current = true
    onValueChange(options[target].value)
    refs.current[target]?.focus({ preventScroll: true })
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={`flex max-w-full min-w-0 rounded-xl border border-gray-800 bg-gray-950 ${fullWidth ? 'w-full' : 'inline-flex shrink'} ${className ?? ''}`}
    >
      <div
        ref={trackRef}
        data-fade-start={edges.start || undefined}
        data-fade-end={edges.end || undefined}
        className="relative isolate flex min-w-0 flex-1 gap-0.5 overflow-x-auto overscroll-x-contain rounded-[inherit] p-[3px] [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-start),#000_calc(100%_-_var(--fade-end)),transparent)] [--fade-end:0px] [--fade-start:0px] [scrollbar-width:none] data-[fade-end]:[--fade-end:20px] data-[fade-start]:[--fade-start:20px] [&::-webkit-scrollbar]:hidden"
      >
        {thumb ? (
          <span
            aria-hidden="true"
            style={{ translate: `${thumb.x}px 0`, width: `${thumb.width}px` }}
            className={`pointer-events-none absolute top-[3px] bottom-[3px] left-0 -z-10 rounded-lg border border-white/10 bg-gray-800 ${ready ? 'transition-[translate,width] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none' : ''}`}
          />
        ) : null}
        {options.map((option, index) => {
          const selected = index === selectedIndex
          return (
            <button
              key={option.value}
              ref={(node) => {
                refs.current[index] = node
              }}
              type="button"
              data-value={option.value}
              aria-pressed={selected}
              tabIndex={selected ? 0 : -1}
              onClick={(event) => {
                keyboard.current = event.detail === 0
                onValueChange(option.value)
              }}
              onKeyDown={onKeyDown}
              onPointerEnter={onOptionIntent ? () => onOptionIntent(option.value) : undefined}
              onFocus={onOptionIntent ? () => onOptionIntent(option.value) : undefined}
              className={`relative inline-flex h-9 min-w-max cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-medium whitespace-nowrap text-gray-400 transition-colors duration-150 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-inset aria-pressed:text-indigo-400 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${fullWidth ? 'flex-[1_1_0]' : 'flex-none'}`}
            >
              {selected && !thumb ? (
                <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-lg border border-white/10 bg-gray-800" />
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                {option.label}
                {option.accessory}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export type SegmentedControlVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> & {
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
  /** Card heading. */
  heading?: string
  /** Supporting copy under the heading. */
  description?: ReactNode
  /** Selected option. Pass with `onValueChange` to control the control. */
  value?: string
  /** Initial option when uncontrolled. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  options?: Segment[]
  /** Headline number and note shown for each option value. */
  stats?: Record<string, { amount: string; delta?: string }>
  /** Accessible name of the segmented group. */
  label?: string
  fullWidth?: boolean
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function SegmentedControlVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Visitors',
  description = 'Unique people who opened your site.',
  value,
  defaultValue = 'week',
  onValueChange,
  options = DEFAULT_OPTIONS,
  stats = DEFAULT_STATS,
  label = 'Time range',
  fullWidth = true,
  ...props
}: SegmentedControlVariant1DarkProps) {
  const [ownValue, setOwnValue] = useState(defaultValue)
  const selected = value ?? ownValue
  const stat = stats[selected]
  const select = (next: string) => {
    setOwnValue(next)
    onValueChange?.(next)
  }

  const defaultContent = (
    <>
      <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-gray-900 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-white">{heading}</h2>
        <p className="mt-1 text-sm text-gray-400">{description}</p>
        <SegmentedControl
          options={options}
          value={selected}
          onValueChange={select}
          label={label}
          fullWidth={fullWidth}
          className="mt-5"
        />
        {stat ? (
          <div className="mt-5 flex flex-wrap items-end gap-x-3 gap-y-1">
            <span aria-live="polite" className="text-4xl leading-none font-semibold tracking-tight text-white tabular-nums">
              {stat.amount}
            </span>
            {stat.delta ? <span className="pb-0.5 text-sm font-medium text-emerald-300 tabular-nums">{stat.delta}</span> : null}
          </div>
        ) : null}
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
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}

export default SegmentedControlVariant1Dark
