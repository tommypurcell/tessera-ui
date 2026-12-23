'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library).
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type TextShimmerProps = {
  /** The status text. Keep it to one short line, for example "Thinking" or "Generating summary". */
  children: string
  /** Sweep while work is ongoing. When it turns false the band glides off and the text settles to solid. */
  active?: boolean
  /** Seconds for one sweep across the text. */
  duration?: number
  /** The element to render. The component sets `aria-busy` on it while active. */
  as?: 'span' | 'p' | 'div' | 'h2' | 'h3' | 'h4'
  /** Extra classes. Override the band with `[--ts-highlight:…]` and the resting colour with `[--ts-base:…]`. */
  className?: string
  id?: string
}

/** Half width of the highlight band in em, and a bell-shaped falloff as [offset, strength] stops. */
const BAND = 2.2
const FALLOFF = [
  [-1, 0],
  [-0.5, 0.5],
  [-0.2, 0.9],
  [0, 1],
  [0.2, 0.9],
  [0.5, 0.5],
  [1, 0],
] as const

const percent = (value: number) => `${(value * 100).toFixed(1)}%`

/** Paints the band at sweep position `t` (0 sits left of the text, 1 right of it) over a base that is `settle` of the way to solid. */
function shimmerImage(t: number, settle: number) {
  const base = `color-mix(in oklab, var(--ts-highlight) ${percent(settle)}, var(--ts-base))`
  const stops = FALLOFF.map(
    ([offset, strength]) =>
      `color-mix(in oklab, var(--ts-highlight) ${percent(strength)}, ${base}) calc(${(t * 100).toFixed(2)}% + ${((2 * t - 1 + offset) * BAND).toFixed(3)}em)`,
  )
  return `linear-gradient(90deg, ${base}, ${stops.join(', ')}, ${base})`
}

type Motion = { sweep: number; settle: number; pausing: boolean; pauseLeft: number; glideRate: number }

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

type SwapItem = { text: string; state: 'hidden' | 'shown' | 'gone' }

/** Keeps the outgoing text around long enough to rise and blur away while the incoming text rises into place. */
function useSwapItems(text: string) {
  const [items, setItems] = useState<SwapItem[]>([{ text, state: 'shown' }])
  const first = useRef(true)

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setItems((previous) => [
      ...previous.filter((item) => item.text !== text).map((item) => ({ ...item, state: 'gone' as const })),
      { text, state: 'hidden' },
    ])
    let show = 0
    const enter = requestAnimationFrame(() => {
      show = requestAnimationFrame(() =>
        setItems((previous) => previous.map((item) => (item.text === text ? { ...item, state: 'shown' } : item))),
      )
    })
    const cleanup = window.setTimeout(
      () => setItems((previous) => previous.filter((item) => item.state !== 'gone')),
      220,
    )
    return () => {
      cancelAnimationFrame(enter)
      cancelAnimationFrame(show)
      window.clearTimeout(cleanup)
    }
  }, [text])

  return items
}

function paintLabels(stage: HTMLElement | null, motion: Motion) {
  if (!stage) return
  const value = shimmerImage(motion.sweep, motion.settle)
  stage.querySelectorAll<HTMLElement>('[data-shimmer-label]').forEach((label) => {
    label.style.backgroundImage = value
  })
}

const labelClass =
  'absolute start-0 top-0 inline-block bg-no-repeat bg-clip-text whitespace-nowrap transition-[opacity,translate,filter] duration-200 ease-[cubic-bezier(.16,1,.3,1)] [-webkit-text-fill-color:transparent] selection:[-webkit-text-fill-color:currentColor] data-[state=gone]:-translate-y-[.45em] data-[state=gone]:opacity-0 data-[state=gone]:blur-[2px] data-[state=gone]:duration-150 data-[state=hidden]:translate-y-[.45em] data-[state=hidden]:opacity-0 data-[state=hidden]:blur-[2px] data-[state=hidden]:transition-none forced-colors:bg-none! forced-colors:[-webkit-text-fill-color:currentColor] motion-reduce:translate-y-0 motion-reduce:blur-none motion-reduce:transition-opacity'

/**
 * A calm light sweep across a short status line, such as "Thinking" or "Generating summary", to show that work is
 * ongoing. The band is the highlight colour over a muted base. When `active` turns false the band glides off and the
 * text settles to solid. A changed label rises in place while the line eases to its new width. The component sets
 * `aria-busy`; announce completion from your own live region.
 */
export function TextShimmer({ children, active = true, duration = 1.8, as: Tag = 'span', className, id }: TextShimmerProps) {
  const reduced = usePrefersReducedMotion()
  const stageRef = useRef<HTMLSpanElement>(null)
  const motion = useRef<Motion>({ sweep: 0, settle: active ? 0 : 1, pausing: true, pauseLeft: 0.12, glideRate: 0 })
  const previousActive = useRef(active)
  const items = useSwapItems(children)
  const rest = useRef(false)

  // Loop the sweep only while work is ongoing, visible, and motion is allowed. A paused band resumes where it stopped.
  useEffect(() => {
    const stage = stageRef.current
    const m = motion.current
    if (!stage) return
    if (previousActive.current !== active) {
      previousActive.current = active
      if (active) {
        if (m.sweep >= 1) {
          m.sweep = 0
          m.pausing = true
          m.pauseLeft = 0.12
        } else {
          m.pausing = false
        }
      } else if (m.sweep > 0 && m.sweep < 1) {
        // A band in flight glides off while the base resolves to solid, so the text never hard cuts.
        m.glideRate = (1 - m.sweep) / Math.min(0.18, duration * (1 - m.sweep) * 0.5)
      }
    }
    let inView = true
    let frame = 0
    let last = 0

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (reduced) {
        m.sweep = 0
        m.settle = active ? 0 : 1
        paintLabels(stage, m)
        frame = 0
        return
      }
      const running = active && inView && !document.hidden
      if (running) {
        if (m.pausing) {
          m.pauseLeft -= dt
          if (m.pauseLeft <= 0) {
            m.pausing = false
            m.sweep = 0
          }
        } else {
          m.sweep += dt / duration
          if (m.sweep >= 1) {
            m.sweep = 1
            m.pausing = true
            m.pauseLeft = duration * 0.32
          }
        }
      } else if (!active && m.sweep > 0 && m.sweep < 1) {
        m.sweep = Math.min(1, m.sweep + m.glideRate * dt)
      }
      const target = active ? 0 : 1
      const step = dt / (active ? 0.18 : 0.14)
      m.settle = target > m.settle ? Math.min(target, m.settle + step) : Math.max(target, m.settle - step)
      paintLabels(stage, m)
      const moving = running || m.settle !== target || (!active && m.sweep > 0 && m.sweep < 1)
      frame = moving ? requestAnimationFrame(tick) : 0
    }
    const start = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(
            (entries) => {
              inView = entries[entries.length - 1].isIntersecting
              if (inView) start()
            },
            { rootMargin: '64px' },
          )
    observer?.observe(stage)
    document.addEventListener('visibilitychange', start)
    start()
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      document.removeEventListener('visibilitychange', start)
    }
  }, [active, reduced, duration])

  // New label elements need the current gradient straight away, not on the next frame.
  useLayoutEffect(() => {
    paintLabels(stageRef.current, motion.current)
  }, [items])

  // A new label eases the line to its width instead of resizing in one frame, so text after it never jumps.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    if (!rest.current) {
      rest.current = true
      return
    }
    if (reduced) return
    const from = stage.getBoundingClientRect().width
    stage.style.width = ''
    const to = stage.getBoundingClientRect().width
    if (Math.abs(from - to) < 0.5) return
    stage.style.width = `${from}px`
    void stage.offsetWidth
    stage.style.width = `${to}px`
    const release = window.setTimeout(() => {
      stage.style.width = ''
    }, 260)
    return () => window.clearTimeout(release)
  }, [children, reduced])

  const initial = shimmerImage(0, active ? 0 : 1)

  return (
    <Tag
      id={id}
      data-state={active ? 'active' : 'idle'}
      aria-busy={active || undefined}
      className={`[--ts-base:#9ca3af] [--ts-highlight:#ffffff] ${className ?? ''}`}
    >
      <span
        ref={stageRef}
        className="relative inline-block max-w-full whitespace-nowrap transition-[width] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
      >
        <span aria-hidden="true" className="invisible inline-block">
          {children}
        </span>
        {items.map((item) => (
          <span
            key={item.text}
            data-shimmer-label
            data-state={item.state}
            aria-hidden={item.text !== children || undefined}
            style={{ backgroundImage: initial }}
            className={labelClass}
          >
            {item.text}
          </span>
        ))}
      </span>
    </Tag>
  )
}

export type TextShimmerVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
  /** Heading of the card. */
  heading?: string
  /** Supporting copy under the heading. */
  description?: ReactNode
  /** Status lines shown in turn while work is running. */
  statuses?: string[]
  /** Status line shown once work has stopped. */
  doneLabel?: string
  /** Controls whether work is running. Leave undefined to let the Stop / Run again button drive it. */
  active?: boolean
  /** Called when the button asks to stop or restart. */
  onActiveChange?: (active: boolean) => void
  /** Seconds for one sweep across the text. */
  duration?: number
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function TextShimmerVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Quarterly report',
  description = 'Reading 14 sources and drafting a summary.',
  statuses = ['Thinking', 'Searching 14 sources', 'Drafting the summary'],
  doneLabel = 'Summary ready',
  active,
  onActiveChange,
  duration,
  ...props
}: TextShimmerVariant1DarkProps) {
  const [ownActive, setOwnActive] = useState(true)
  const running = active ?? ownActive
  const [index, setIndex] = useState(0)
  const lines = statuses.length ? statuses : ['Thinking']
  const line = lines[Math.min(index, lines.length - 1)]
  const text = running ? line : doneLabel

  // Demo only: cycle through the status lines while work is running.
  useEffect(() => {
    if (!running || lines.length < 2) return
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % lines.length), 2600)
    return () => window.clearInterval(timer)
  }, [running, lines.length])

  function toggle() {
    const next = !running
    if (next) setIndex(0)
    setOwnActive(next)
    onActiveChange?.(next)
  }

  const defaultContent = (
    <>
      <div className="w-full max-w-sm rounded-xl border border-white/10 bg-gray-900 p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-50">{heading}</h2>
            <p className="mt-1 text-sm text-gray-400">{description}</p>
          </div>
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-8 flex-none cursor-pointer items-center rounded-md border border-white/15 bg-gray-800 px-3 text-sm font-medium text-gray-50 shadow-sm transition-colors duration-150 hover:bg-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 motion-reduce:transition-none"
          >
            {running ? 'Stop' : 'Run again'}
          </button>
        </div>
        <div className="mt-4 rounded-lg border border-white/10 bg-gray-950 px-3.5 py-3">
          <TextShimmer active={running} duration={duration} className="block text-sm font-medium">
            {text}
          </TextShimmer>
          <div className="mt-3 space-y-2" aria-hidden="true">
            <div className="h-2 w-full rounded-full bg-gray-800" />
            <div className="h-2 w-4/5 rounded-full bg-gray-800" />
            <div className="h-2 w-3/5 rounded-full bg-gray-800" />
          </div>
        </div>
        <span role="status" className="sr-only">
          {running ? '' : doneLabel}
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
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}

export default TextShimmerVariant1Dark
