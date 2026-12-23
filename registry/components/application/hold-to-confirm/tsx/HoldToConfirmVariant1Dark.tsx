'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library).
 */
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type HoldToConfirmTone = 'danger' | 'accent' | 'neutral'

export type HoldToConfirmProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'onClick' | 'type'
> & {
  /** The instruction and the action, for example "Hold to delete project". */
  label: string
  /** Shown once the hold completes, for example "Deleted". */
  confirmedLabel?: string
  /** Called once when the hold completes. */
  onConfirm?: () => void
  /** Hold length in milliseconds. */
  duration?: number
  /** Icon shown before the label until the hold completes. */
  icon?: ReactNode
  /** `danger` for irreversible actions, `accent` for a brand fill, `neutral` for a foreground fill. */
  tone?: HoldToConfirmTone
  /** Controls the done state. Set it back to false to reset; leave undefined to let the button keep its own state. */
  confirmed?: boolean
  /** Reports when a hold starts and ends, for surrounding hints such as "Keep holding". */
  onHoldChange?: (holding: boolean) => void
}

const toneClasses: Record<HoldToConfirmTone, { surface: string; fill: string }> = {
  danger: {
    surface: 'border-red-500/30 bg-gray-900 text-red-400 focus-visible:ring-red-500',
    fill: 'bg-red-500 text-gray-950',
  },
  accent: {
    surface: 'border-indigo-400/30 bg-gray-900 text-indigo-300 focus-visible:ring-indigo-400',
    fill: 'bg-indigo-400 text-gray-950',
  },
  neutral: {
    surface: 'border-gray-700 bg-gray-900 text-white focus-visible:ring-white',
    fill: 'bg-white text-gray-950',
  },
}

const linear = (t: number) => t
/** Close to a critically damped spring: fast start, settles without overshoot. */
const settle = (t: number) => 1 - Math.pow(1 - t, 3)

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

function TrashIcon() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor" className="size-4">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
      />
    </svg>
  )
}

type FaceProps = {
  icon: ReactNode
  text: string
  fading: boolean
  frameWidth: number | undefined
  measureRef?: (node: HTMLSpanElement | null) => void
  measureText?: string
}

/** Icon and label. Rendered twice: on the surface and inside the fill, so the text flips colour exactly at the fill edge. */
function Face({ icon, text, fading, frameWidth, measureRef, measureText }: FaceProps) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className="grid size-[18px] flex-none place-items-center">
        <span className="col-start-1 row-start-1 grid place-items-center transition duration-150 group-data-[state=done]:scale-[.85] group-data-[state=done]:opacity-0 group-data-[state=done]:blur-[2px] motion-reduce:transition-none">
          {icon}
        </span>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="col-start-1 row-start-1 size-[18px] scale-[.85] opacity-0 blur-[2px] transition duration-150 group-data-[state=done]:scale-100 group-data-[state=done]:opacity-100 group-data-[state=done]:blur-none motion-reduce:transition-none">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            d="M4 12.5l5 5L20 6.5"
            className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[280ms] ease-[cubic-bezier(.16,1,.3,1)] group-data-[state=done]:[stroke-dashoffset:0] motion-reduce:transition-none"
          />
        </svg>
      </span>
      <span
        className="relative inline-flex min-w-0 transition-[width] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] [clip-path:inset(-.6em_-3px)] motion-reduce:transition-none"
        style={frameWidth === undefined ? undefined : { width: `${frameWidth}px` }}
      >
        {measureRef ? (
          <span ref={measureRef} aria-hidden="true" className="invisible pointer-events-none absolute start-0 top-0 whitespace-nowrap">
            {measureText}
          </span>
        ) : null}
        <span className={`block whitespace-nowrap transition-opacity duration-150 motion-reduce:transition-none ${fading ? 'opacity-0' : ''}`}>
          {text}
        </span>
      </span>
    </span>
  )
}

/**
 * A button that commits only after it is held, for destructive or hard-to-undo actions where a stray tap must
 * not count. A fill tracks the hold on a linear timeline; letting go early rewinds it, and finishing morphs the
 * label and draws a check. Space and Enter can be held too.
 */
export function HoldToConfirm({
  label,
  confirmedLabel = 'Done',
  onConfirm,
  duration = 1200,
  icon = <TrashIcon />,
  tone = 'danger',
  confirmed,
  onHoldChange,
  className,
  disabled,
  ...props
}: HoldToConfirmProps) {
  const reduced = usePrefersReducedMotion()
  const hintId = useId()
  const [ownDone, setOwnDone] = useState(false)
  const done = confirmed ?? ownDone
  const [holding, setHolding] = useState(false)
  const text = done ? confirmedLabel : label
  const [shownText, setShownText] = useState(text)
  const [fading, setFading] = useState(false)
  const [frameWidth, setFrameWidth] = useState<number | undefined>(undefined)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const measureRef = useRef<HTMLSpanElement | null>(null)
  const progress = useRef(0)
  const frame = useRef(0)
  const source = useRef<'pointer' | 'key' | null>(null)
  const pointerType = useRef('mouse')
  const seconds = (duration / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })
  const colors = toneClasses[tone]

  const paint = useCallback(() => {
    const fill = fillRef.current
    const button = buttonRef.current
    if (!fill || !button) return
    const cut = `${((1 - Math.min(1, Math.max(0, progress.current))) * 100).toFixed(3)}%`
    fill.style.clipPath = getComputedStyle(button).direction === 'rtl' ? `inset(0 0 0 ${cut})` : `inset(0 ${cut} 0 0)`
  }, [])

  const animateTo = useCallback(
    (target: number, ms: number, ease: (t: number) => number, onDone?: () => void) => {
      cancelAnimationFrame(frame.current)
      const from = progress.current
      if (ms <= 0) {
        progress.current = target
        paint()
        onDone?.()
        return
      }
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / ms)
        progress.current = from + (target - from) * ease(t)
        paint()
        if (t < 1) frame.current = requestAnimationFrame(step)
        else onDone?.()
      }
      frame.current = requestAnimationFrame(step)
    },
    [paint],
  )

  const rewind = useCallback(() => animateTo(0, reduced ? 0 : 300, settle), [animateTo, reduced])

  function stopHolding() {
    source.current = null
    setHolding(false)
    onHoldChange?.(false)
  }

  function complete() {
    if (!source.current) return
    stopHolding()
    if (pointerType.current === 'touch') navigator.vibrate?.(12)
    setOwnDone(true)
    onConfirm?.()
  }

  /** Starts or resumes the fill from wherever it is, so a quick re-press carries on instead of starting over. */
  function begin(from: 'pointer' | 'key') {
    if (done || disabled || source.current) return
    source.current = from
    setHolding(true)
    onHoldChange?.(true)
    animateTo(1, (1 - progress.current) * duration, linear, complete)
  }

  function release() {
    if (!source.current) return
    stopHolding()
    rewind()
  }

  // A controlled reset rewinds the fill; a controlled confirmation completes it.
  useEffect(() => {
    if (source.current) return
    if (done && progress.current < 1) animateTo(1, reduced ? 0 : 300, settle)
    if (!done && progress.current > 0) rewind()
  }, [done, animateTo, rewind, reduced])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // Fade the old label out, ease the frame to the new text width, then fade the new text in.
  useLayoutEffect(() => {
    if (text === shownText) return
    if (reduced) {
      setShownText(text)
      setFrameWidth(undefined)
      return
    }
    const currentWidth = measureRef.current?.parentElement?.offsetWidth
    setFrameWidth(currentWidth)
    setFading(true)
    const grow = requestAnimationFrame(() => setFrameWidth(measureRef.current?.offsetWidth))
    const swap = window.setTimeout(() => {
      setShownText(text)
      setFading(false)
    }, 140)
    const unlock = window.setTimeout(() => setFrameWidth(undefined), 400)
    return () => {
      cancelAnimationFrame(grow)
      window.clearTimeout(swap)
      window.clearTimeout(unlock)
    }
    // shownText is intentionally read, not tracked: the swap runs once per new target text.
  }, [text, reduced])

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return
    pointerType.current = event.pointerType
    event.currentTarget.setPointerCapture(event.pointerId)
    begin('pointer')
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (source.current !== 'pointer') return
    // Sliding well off the button cancels, the way a native press does.
    const box = event.currentTarget.getBoundingClientRect()
    const slack = 24
    if (
      event.clientX < box.left - slack ||
      event.clientX > box.right + slack ||
      event.clientY < box.top - slack ||
      event.clientY > box.bottom + slack
    ) {
      release()
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) begin('key')
  }

  function onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (source.current === 'key') release()
  }

  return (
    <>
      <button
        {...props}
        ref={buttonRef}
        type="button"
        disabled={disabled}
        data-state={done ? 'done' : holding ? 'holding' : 'idle'}
        aria-disabled={done || undefined}
        aria-describedby={done ? undefined : hintId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={release}
        onContextMenu={(event) => event.preventDefault()}
        className={`group relative inline-flex min-h-9 touch-manipulation items-center rounded-md border px-3.5 py-2 text-sm font-medium shadow-sm transition-transform duration-150 ease-out select-none [-webkit-touch-callout:none] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-50 data-[state=done]:cursor-default data-[state=holding]:scale-[.97] motion-reduce:transition-none motion-reduce:data-[state=holding]:scale-100 ${colors.surface} ${className ?? ''}`}
      >
        <Face
          icon={icon}
          text={shownText}
          fading={fading}
          frameWidth={frameWidth}
          measureText={text}
          measureRef={(node) => {
            measureRef.current = node
          }}
        />
        <span
          ref={fillRef}
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-px flex items-center justify-center rounded-md [clip-path:inset(0_100%_0_0)] ${colors.fill}`}
        >
          <Face icon={icon} text={shownText} fading={fading} frameWidth={frameWidth} />
        </span>
      </button>
      <span id={hintId} className="sr-only">
        {`Press and hold for ${seconds} seconds to confirm. With a keyboard, hold Space or Enter.`}
      </span>
      <span role="status" className="sr-only">
        {done ? confirmedLabel : ''}
      </span>
    </>
  )
}

export type HoldToConfirmVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
  /** Heading of the danger-zone card. */
  heading?: string
  /** Consequence copy shown above the button. */
  description?: ReactNode
  /** Button label before the hold completes. */
  label?: string
  /** Button label after the hold completes. */
  confirmedLabel?: string
  /** Called once when the hold completes. */
  onConfirm?: () => void
  /** Hold length in milliseconds. */
  duration?: number
  tone?: HoldToConfirmTone
  /** Controls the done state; set back to false to reset. */
  confirmed?: boolean
  onHoldChange?: (holding: boolean) => void
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function HoldToConfirmVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Delete project',
  description = (
    <>
      Permanently removes <span className="font-medium text-gray-200">acme-marketing-site</span> with its deployments
      and domains. This cannot be undone.
    </>
  ),
  label = 'Hold to delete project',
  confirmedLabel = 'Deleted',
  onConfirm,
  duration,
  tone,
  confirmed,
  onHoldChange,
  ...props
}: HoldToConfirmVariant1DarkProps) {
  const defaultContent = (
    <>
      <div className="w-full max-w-md rounded-lg border border-gray-800 bg-gray-900 p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-white">{heading}</h2>
        <p className="mt-1 text-sm leading-relaxed text-gray-400">{description}</p>
        <div className="mt-4 inline-flex max-w-full">
          <HoldToConfirm
            label={label}
            confirmedLabel={confirmedLabel}
            onConfirm={onConfirm}
            duration={duration}
            tone={tone}
            confirmed={confirmed}
            onHoldChange={onHoldChange}
          />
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

export default HoldToConfirmVariant1Dark
