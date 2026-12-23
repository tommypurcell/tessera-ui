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
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type SlotTextProps = {
  /** The value to show. Numbers pass through `format`; strings render as they are. */
  value: string | number
  /** Formats a number value. Defaults to en-US grouping, so 12480 reads 12,480. */
  format?: (value: number) => string
  /** Seconds the first reel spins. Later reels add `stagger`. */
  duration?: number
  /** Seconds between reels stopping, left to right. */
  stagger?: number
  /** Extra full turns a digit makes before it lands. 0 rolls straight to the new digit. */
  spins?: number
  /** Which end reels are matched from when the length changes. Numbers default to end, so 999 to 1,000 grows on the left. */
  align?: 'start' | 'end'
  /** Announce new values politely to screen readers. */
  announce?: boolean
  className?: string
  style?: CSSProperties
}

const DIGITS = '0123456789'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const UPPER = LOWER.toUpperCase()
/** Cell pitch in em. Keep in sync with the cell height class below. */
const CELL = 1.6
/** How long a removed reel stays mounted while its slot closes. */
const EXIT_MS = 320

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

/** Cubic bezier easing (same maths as CSS), used for the long soft landing: fast out, never past the target. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t
  return (x: number) => {
    let low = 0
    let high = 1
    let t = x
    for (let i = 0; i < 24; i++) {
      const value = sampleX(t)
      if (Math.abs(value - x) < 1e-5) break
      if (value < x) low = t
      else high = t
      t = (low + high) / 2
    }
    return sampleY(t)
  }
}
const landing = bezier(0.12, 0.8, 0.16, 1)

const classOf = (char: string) =>
  DIGITS.includes(char) ? DIGITS : LOWER.includes(char) ? LOWER : UPPER.includes(char) ? UPPER : null

/** Deterministic shuffle so the same change always spins the same letters. */
function seeded(seed: number) {
  let state = seed >>> 0 || 1
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** The cells a reel passes through, from what is visible now to the target. */
function buildSequence(from: string, to: string, spins: number, rising: boolean, seed: number) {
  if (from === to) return [to]
  const set = classOf(to)
  if (!set) return [from, to]
  if (set === DIGITS && classOf(from) === DIGITS) {
    const a = Number(from)
    const b = Number(to)
    const steps = spins * 10 + (rising ? (b - a + 10) % 10 : (a - b + 10) % 10)
    return Array.from({ length: steps + 1 }, (_, i) => String((a + (rising ? i : -i) + 100) % 10))
  }
  const random = seeded(seed)
  const fillers = Array.from({ length: Math.max(2, spins * 5 + 2) }, () => set.charAt(Math.floor(random() * set.length)))
  return [from, ...fillers, to]
}

type ReelState = { char: string; strip: string[]; from: number; to: number; grow: boolean; time: number }

/**
 * Lays a sequence out as a reel. A rising value stacks it top to bottom and the strip moves up, so new digits arrive
 * from below; a falling value stacks it bottom to top and the strip moves down. `offset` keeps the sub-cell position
 * of the glyph that was on screen when a change interrupts a spin.
 */
function layReel(sequence: string[], rising: boolean, offset = 0) {
  const last = sequence.length - 1
  return rising ? { strip: sequence, from: offset, to: last } : { strip: [...sequence].reverse(), from: last + offset, to: 0 }
}

type ReelProps = {
  char: string
  order: number
  entering: boolean
  exiting: boolean
  rising: boolean
  duration: number
  stagger: number
  spins: number
  reduced: boolean
}

function Reel({ char, order, entering, exiting, rising, duration, stagger, spins, reduced }: ReelProps) {
  const slotRef = useRef<HTMLSpanElement>(null)
  const sizerRef = useRef<HTMLSpanElement>(null)
  const stripRef = useRef<HTMLSpanElement>(null)
  const pos = useRef(0)
  const lastWidth = useRef(0)
  const mounted = useRef(false)
  const [reel, setReel] = useState<ReelState>(() => ({
    char,
    ...layReel(entering ? buildSequence('', char, spins, rising, char.charCodeAt(0) + order) : [char], rising),
    grow: entering,
    time: duration + order * stagger,
  }))

  // A new target restarts the reel from the cell that is on screen right now, keeping its sub-cell offset, so nothing jumps.
  if (reel.char !== char) {
    const current = pos.current
    const index = Math.max(0, Math.min(reel.strip.length - 1, Math.round(current)))
    const visible = reel.strip[index]
    setReel({
      char,
      ...(reduced
        ? layReel([char], true)
        : layReel(
            buildSequence(visible, char, spins, rising, char.charCodeAt(0) * 31 + visible.charCodeAt(0) * 7 + order + reel.strip.length),
            rising,
            current - index,
          )),
      grow: false,
      time: duration + order * stagger,
    })
  }

  // The spin. A requestAnimationFrame loop writes the strip transform directly, so nothing re-renders per frame.
  useLayoutEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    const write = (value: number, blur: number) => {
      pos.current = value
      strip.style.transform = `translate3d(0, ${(-value * CELL).toFixed(4)}em, 0)`
      strip.style.filter = blur < 0.15 ? 'none' : `blur(${blur.toFixed(2)}px)`
    }
    if (reduced) {
      write(reel.to, 0)
      return
    }
    write(reel.from, 0)
    const length = (reel.strip.length === 1 ? 0.18 : reel.time) * 1000
    const start = performance.now()
    let previous = reel.from
    let before = start
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / length)
      const value = reel.from + (reel.to - reel.from) * landing(progress)
      const seconds = Math.max(0.001, (now - before) / 1000)
      write(value, Math.min((Math.abs(value - previous) / seconds) * 0.04, 2))
      previous = value
      before = now
      if (progress < 1) frame = requestAnimationFrame(tick)
      else write(reel.to, 0)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reel, reduced])

  // The slot's width follows its character, so the word never resizes in one frame. A character that joins or leaves
  // fades as its slot opens or closes.
  useLayoutEffect(() => {
    const slot = slotRef.current
    const sizer = sizerRef.current
    if (!slot || !sizer) return
    const target = sizer.getBoundingClientRect().width
    if (exiting) {
      if (!slot.style.width) {
        slot.style.width = `${lastWidth.current || target}px`
        slot.getBoundingClientRect()
      }
      slot.style.width = '0px'
      slot.style.opacity = '0'
      return
    }
    if (!mounted.current) {
      mounted.current = true
      lastWidth.current = target
      if (reel.grow && !reduced) {
        slot.style.width = '0px'
        slot.style.opacity = '0'
        slot.getBoundingClientRect()
        slot.style.width = `${target}px`
        slot.style.opacity = '1'
      }
      return
    }
    if (!slot.style.width) {
      slot.style.width = `${lastWidth.current}px`
      slot.getBoundingClientRect()
    }
    lastWidth.current = target
    slot.style.width = `${target}px`
    slot.style.opacity = '1'
  }, [reel, exiting, reduced])

  return (
    <span
      ref={slotRef}
      data-exiting={exiting ? '' : undefined}
      className="relative inline-block h-[1.15em] flex-none overflow-visible [transition-duration:240ms,150ms] [transition-property:width,opacity] [transition-timing-function:cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
    >
      <span ref={sizerRef} className="pointer-events-none invisible inline-block whitespace-pre">
        {char === ' ' ? ' ' : char}
      </span>
      {/* The window reaches a little past the line so glyphs fade at the edges instead of being cut. */}
      <span className="absolute inset-x-[-.08em] inset-y-[-.22em] overflow-hidden [-webkit-mask-image:linear-gradient(to_bottom,transparent,#000_.24em,#000_calc(100%_-_.24em),transparent)] [mask-image:linear-gradient(to_bottom,transparent,#000_.24em,#000_calc(100%_-_.24em),transparent)]">
        <span ref={stripRef} className="absolute top-[-.005em] right-[.08em] left-[.08em] flex flex-col items-center will-change-transform">
          {reel.strip.map((cell, i) => (
            <span key={i} className="box-border block h-[1.6em] pt-[.225em] leading-[1.15] whitespace-pre">
              {cell === ' ' ? ' ' : cell}
            </span>
          ))}
        </span>
      </span>
    </span>
  )
}

type Item = { key: string; char: string; gone: boolean }

/** Merges the new characters with the previous reels. A removed reel stays in place, marked gone, until its slot has closed. */
function mergeItems(previous: Item[], next: Item[]) {
  const result = [...next]
  const keys = new Set(next.map((item) => item.key))
  previous.forEach((item, index) => {
    if (keys.has(item.key)) return
    let at = 0
    for (let i = index - 1; i >= 0; i--) {
      const found = result.findIndex((entry) => entry.key === previous[i].key)
      if (found >= 0) {
        at = found + 1
        break
      }
    }
    result.splice(at, 0, { ...item, gone: true })
  })
  return result
}

/**
 * Text and numbers that spin into their new value like slot machine reels. Every character is a reel; digits count
 * through the wheel in the direction the number moved, letters shuffle through the alphabet, and reels stop one after
 * another from left to right with a soft landing. Use it for prices, stats, and launch moments where a change deserves a beat.
 */
export function SlotText({ value, format, duration = 0.9, stagger = 0.07, spins = 1, align, announce = false, className, style }: SlotTextProps) {
  const reduced = usePrefersReducedMotion()
  const text = typeof value === 'number' ? (format ? format(value) : value.toLocaleString('en-US')) : value
  const fromEnd = (align ?? (typeof value === 'number' ? 'end' : 'start')) === 'end'
  const chars = Array.from(text)
  // A leading run of symbols (a currency sign, a plus) is keyed from the start and never spins into a digit; the rest is
  // keyed from the aligned end, so separators and suffixes stay on their own reels when the number grows.
  const lead = fromEnd ? chars.findIndex((char) => /[\p{L}\p{N}]/u.test(char)) : 0
  const prefix = lead < 0 ? chars.length : lead
  const keyOf = (i: number) => (i < prefix ? `p${i}` : fromEnd ? `e${chars.length - 1 - i}` : `s${i}`)
  const next: Item[] = chars.map((char, i) => ({ key: keyOf(i), char, gone: false }))
  const signature = next.map((item) => `${item.key}:${item.char}`).join('|')

  const [seen, setSeen] = useState(signature)
  const [items, setItems] = useState<Item[]>(next)
  // `changed` turns on with the first new value: reels mounted from then on are entering, the reels of the first paint are not.
  const [trend, setTrend] = useState<{ value: string | number; rising: boolean; changed: boolean }>({ value, rising: true, changed: false })
  if (seen !== signature) {
    setSeen(signature)
    setItems((previous) => mergeItems(previous, next))
  }
  if (trend.value !== value) {
    setTrend({
      value,
      rising: typeof value === 'number' && typeof trend.value === 'number' ? value >= trend.value : true,
      changed: true,
    })
  }

  useEffect(() => {
    if (!items.some((item) => item.gone)) return
    const timer = window.setTimeout(() => setItems((previous) => previous.filter((item) => !item.gone)), reduced ? 0 : EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [items, reduced])

  return (
    <span
      className={`relative inline-block align-baseline leading-[1.15] whitespace-nowrap tabular-nums ${className ?? ''}`}
      style={style}
    >
      <span className="sr-only" aria-live={announce ? 'polite' : undefined}>
        {text}
      </span>
      <span aria-hidden="true" className="inline-flex h-[1.15em] items-start">
        {items.map((item, i) => (
          <Reel
            key={item.key}
            char={item.char}
            order={i}
            entering={trend.changed && !reduced}
            exiting={item.gone}
            rising={trend.rising}
            duration={duration}
            stagger={stagger}
            spins={spins}
            reduced={reduced}
          />
        ))}
      </span>
    </span>
  )
}

export type SlotEntry = {
  /** Text that spins above the number, for example a month name. */
  label: string
  /** The figure. */
  amount: number
}

const DEFAULT_ENTRIES: SlotEntry[] = [
  { label: 'October', amount: 12480 },
  { label: 'November', amount: 18920 },
  { label: 'December', amount: 31250 },
  { label: 'January', amount: 104600 },
]

export type SlotTextVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  children?: ReactNode
  renderContent?: (defaultContent: ReactNode) => ReactNode
  before?: ReactNode
  after?: ReactNode
  state?: TesseraComponentState
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  errorContent?: ReactNode
  /** Card heading. */
  heading?: string
  /** Entries the "Next month" button cycles through. */
  entries?: SlotEntry[]
  /** Current entry index. Pass it to control the card. */
  index?: number
  /** Starting entry index when uncontrolled. */
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  /** Text before the number, for example a currency sign. */
  currency?: string
  /** Text on the button that advances to the next entry. */
  nextLabel?: string
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function SlotTextVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Revenue',
  entries = DEFAULT_ENTRIES,
  index,
  defaultIndex = 0,
  onIndexChange,
  currency = '$',
  nextLabel = 'Next month',
  ...props
}: SlotTextVariant1DarkProps) {
  const [ownIndex, setOwnIndex] = useState(defaultIndex)
  const current = Math.max(0, Math.min(entries.length - 1, index ?? ownIndex))
  const entry = entries[current] ?? { label: '', amount: 0 }
  const advance = () => {
    const next = (current + 1) % entries.length
    setOwnIndex(next)
    onIndexChange?.(next)
  }

  const defaultContent = (
    <>
      <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-gray-900 p-6 shadow-sm">
        <h2 className="text-sm font-medium text-gray-400">{heading}</h2>
        <p className="mt-1 text-sm text-gray-400">
          <SlotText value={entry.label} className="font-medium text-white" /> so far
        </p>
        <p className="mt-4 text-5xl font-semibold tracking-tight text-white">
          <SlotText value={entry.amount} format={(amount) => `${currency}${amount.toLocaleString('en-US')}`} announce />
        </p>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={advance}
            className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-white px-3.5 text-sm font-medium text-gray-900 transition-colors duration-150 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 motion-reduce:transition-none"
          >
            {nextLabel}
          </button>
          <span className="text-xs text-gray-400 tabular-nums">
            {current + 1} of {entries.length}
          </span>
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
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}

export default SlotTextVariant1Dark
