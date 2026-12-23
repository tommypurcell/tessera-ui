'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library): the springs are a small
 * requestAnimationFrame integrator that writes styles straight to the DOM, so dragging never re-renders.
 */
import {
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type ElasticSliderMark = { value: number; label?: string }

export type ElasticSliderProps = {
  /** Visible label; it also names the thumb. */
  label: string
  /** Controlled value. Leave undefined to let the slider keep its own. */
  value?: number
  /** Starting value when uncontrolled. */
  defaultValue?: number
  /** Called on every change while dragging or using keys. */
  onValueChange?: (value: number) => void
  /** Called once a drag is released, a key changes the value, or a mark label is clicked. */
  onValueCommit?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** PageUp, PageDown, and Shift with an arrow move this far. Defaults to a tenth of the range. */
  largeStep?: number
  /** Detents. A dragged thumb clicks into each one and holds for a few pixels before letting go. Labels print under the track. */
  marks?: (number | ElasticSliderMark)[]
  /** Formats the readout, the bubble, and the spoken value. */
  format?: (value: number) => string
  /** Show the value beside the label. The bubble over the thumb still appears while dragging or using keys. */
  showValue?: boolean
  /** Icons at either end. The one on the side being pulled past its limit is pushed outward with the track. */
  startIcon?: ReactNode
  endIcon?: ReactNode
  /** Submits the value with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

type Spring = { x: number; v: number; to: number; k: number; c: number; m: number; rest: number; hold: boolean }

type ElasticParts = {
  control: HTMLElement
  rail: HTMLElement
  track: HTMLElement
  fill: HTMLElement
  thumbPos: HTMLElement
  thumb: HTMLElement
  bubblePos: HTMLElement
  bubble: HTMLElement
  start?: HTMLElement | null
  end?: HTMLElement | null
  labels?: HTMLElement[]
}

type ElasticConfig = {
  min: number
  max: number
  step: number
  largeStep?: number
  marks: number[]
  getValue: () => number
  reduced: () => boolean
  disabled: () => boolean
  tick: (value: number) => HTMLElement | undefined
  onChange: (value: number) => void
  onCommit: (value: number) => void
  onDragging: (dragging: boolean) => void
  onTag: (visible: boolean) => void
}

type DragState = {
  pointer: number
  grab: number
  samples: { t: number; p: number }[]
  detent: number | null
  edge: number
  touch: boolean
}

const STRETCH = 26
const DETENT_PX = 7
const BUMP_PX = 260
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
/** iOS style resistance: each pixel past the limit gives less, and never more than `limit`. */
const rubber = (distance: number) => Math.sign(distance) * (1 - 1 / ((Math.abs(distance) * 0.55) / STRETCH + 1)) * STRETCH
const decimalsOf = (value: number) => (String(value).split('.')[1] ?? '').length

// Spring settings written as stiffness and damping: a 0.16s snappy spring, a 0.24s smooth spring, and a soft trail for the tag.
const snappyRoot = (2 * Math.PI) / (0.16 * 1.2)
const smoothRoot = (2 * Math.PI) / (0.24 * 1.2)
const makeSpring = (x: number, k: number, c: number, m: number, rest: number): Spring => ({ x, v: 0, to: x, k, c, m, rest, hold: false })

/** Advances a spring by dt seconds. Returns true while it is still moving. */
function stepSpring(s: Spring, dt: number) {
  if (s.hold) return false
  const a = (-s.k * (s.x - s.to) - s.c * s.v) / s.m
  s.v += a * dt
  s.x += s.v * dt
  if (Math.abs(s.v) < s.rest * 10 && Math.abs(s.x - s.to) < s.rest) {
    s.x = s.to
    s.v = 0
    return false
  }
  return true
}

/**
 * The elastic motion. React or plain HTML owns the markup and the discrete outputs (value text, aria, ticks); this owns the
 * continuous visuals (thumb, fill, rubber-band track, tag) and every pointer and keyboard listener.
 * Thumb position is a spring `pos` plus a catch-up offset `lag`; `over` is the signed pixel stretch past a limit.
 */
function createElasticSlider(parts: ElasticParts, cfg: ElasticConfig) {
  const { control, rail, track, fill, thumbPos, thumb, bubblePos, bubble } = parts
  const span = cfg.max - cfg.min || 1
  const step = cfg.step > 0 ? cfg.step : 1
  const decimals = Math.max(decimalsOf(step), decimalsOf(cfg.min))
  const pct = (value: number) => ((value - cfg.min) / span) * 100
  const valueAt = (percent: number) => cfg.min + (percent / 100) * span
  const snap = (value: number) =>
    clamp(Number((cfg.min + Math.round((value - cfg.min) / step) * step).toFixed(decimals)), cfg.min, cfg.max)

  const pos = makeSpring(pct(cfg.getValue()), snappyRoot ** 2, 2 * snappyRoot, 1, 0.002)
  const lag = makeSpring(0, snappyRoot ** 2, 2 * snappyRoot, 1, 0.002)
  const over = makeSpring(0, smoothRoot ** 2, 2 * smoothRoot, 1, 0.05)
  const press = makeSpring(0, snappyRoot ** 2, 2 * snappyRoot, 1, 0.002)
  const trail = makeSpring(pos.x, 420, 36, 0.7, 0.002)
  const springs = [pos, lag, over, press, trail]

  let latest = cfg.getValue()
  let goal = pct(latest)
  let drag: DragState | null = null
  let width = 1
  let keyed = false
  let linger = false
  let tagShown = false
  let lingerTimer = 0
  let frame = 0
  let last = 0
  let overSample = { t: 0, x: 0, v: 0 }

  const shown = () => pos.x + lag.x

  function paint() {
    const at = shown()
    thumbPos.style.left = `${at}%`
    thumbPos.style.translate = `${over.x}px 0`
    fill.style.clipPath = `inset(0 ${(100 - clamp(at, 0, 100)).toFixed(3)}% 0 0 round 999px)`
    // The track grows away from its anchored end and thins as it does, like a band pulled tight. A press thickens it a little.
    const pull = Math.abs(over.x)
    track.style.transformOrigin = over.x < 0 ? '100% 50%' : '0% 50%'
    track.style.transform = `scale(${1 + pull / width}, ${(1 + press.x * 0.45) * (1 - (pull / STRETCH) * 0.32)})`
    if (parts.start) parts.start.style.translate = `${Math.min(0, over.x)}px 0`
    if (parts.end) parts.end.style.translate = `${Math.max(0, over.x)}px 0`
    // The tag trails the thumb on a soft spring, so it lags more the faster the thumb moves, and swings on its tail with that speed.
    const reduced = cfg.reduced()
    const tagAt = reduced ? at : trail.x
    const half = bubble.offsetWidth / 2
    const center = clamp((tagAt / 100) * width, half - 12, width + 12 - half)
    bubblePos.style.translate = `calc(${center + over.x}px - 50%) 0`
    const velocity = reduced ? 0 : trail.v
    bubble.style.rotate = `${clamp((-velocity / 100) * width * 0.009, -11, 11).toFixed(2)}deg`
  }

  function tick(now: number) {
    frame = 0
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    let moving = false
    const slices = Math.max(1, Math.ceil(dt / 0.004))
    for (let i = 0; i < slices; i++) {
      for (const s of springs) if (s !== trail && stepSpring(s, dt / slices)) moving = true
      trail.to = shown()
      if (stepSpring(trail, dt / slices)) moving = true
    }
    paint()
    if (moving) frame = requestAnimationFrame(tick)
  }
  function wake() {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function setTag() {
    const visible = !!drag || keyed || linger
    if (visible === tagShown) return
    tagShown = visible
    cfg.onTag(visible)
  }

  function emit(next: number) {
    if (latest === next) return
    latest = next
    cfg.onChange(next)
  }

  /** Springs the thumb to a value from wherever it is on screen. */
  function goTo(value: number) {
    const target = pct(value)
    goal = target
    const from = shown()
    lag.x = 0
    lag.v = 0
    pos.x = from
    if (cfg.reduced()) {
      pos.x = target
      pos.v = 0
    }
    pos.to = target
    wake()
  }

  /** Called by the host when the value changes from outside a gesture. */
  function sync(value: number) {
    latest = value
    if (drag || goal === pct(value)) return
    goTo(value)
  }

  /** A detent answers with a small pop of its tick and, where the device supports it, a short tap of vibration. */
  function pulse(mark: number, haptic: boolean) {
    const node = cfg.tick(mark)
    if (node && !cfg.reduced() && node.animate) {
      node.animate([{ scale: '1' }, { scale: '2.1' }, { scale: '1' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' })
    }
    if (haptic && 'vibrate' in navigator) navigator.vibrate(6)
  }

  /** Moves the thumb to a new resting spot through a spring on the catch-up offset, so the jump reads as travel. */
  function glide(placed: number) {
    const from = shown()
    pos.x = placed
    pos.to = placed
    if (cfg.reduced()) {
      lag.x = 0
      return
    }
    lag.x = from - placed
    lag.v = 0
    lag.to = 0
  }

  function detentAt(percent: number) {
    let best: number | null = null
    let gap = DETENT_PX + 1
    for (const mark of cfg.marks) {
      const distance = Math.abs(((percent - pct(mark)) / 100) * width)
      if (distance <= DETENT_PX && distance < gap) {
        best = mark
        gap = distance
      }
    }
    return best
  }

  function follow(state: DragState, at: number, time: number, first = false) {
    const raw = at - state.grab
    const edge = clamp(raw, 0, 100)
    over.x = cfg.reduced() ? 0 : rubber(((raw - edge) / 100) * width)
    const gap = (time - overSample.t) / 1000
    overSample = { t: time, x: over.x, v: gap > 0.001 && gap < 0.1 ? (over.x - overSample.x) / gap : overSample.v }
    const detent = detentAt(edge)
    const placed = detent === null ? edge : pct(detent)
    if (first || detent !== state.detent) {
      if (detent !== null && !first) pulse(detent, state.touch)
      glide(placed)
    } else {
      pos.x = placed
      pos.to = placed
    }
    state.detent = detent
    state.edge = edge
    state.samples.push({ t: time, p: placed })
    if (state.samples.length > 6) state.samples.shift()
    emit(detent ?? snap(valueAt(edge)))
    wake()
  }

  function onPointerDown(event: PointerEvent) {
    if (cfg.disabled() || event.button !== 0 || !event.isPrimary) return
    const rect = rail.getBoundingClientRect()
    width = rect.width || 1
    const at = ((event.clientX - rect.left) / width) * 100
    const grabbed = !!(event.target as HTMLElement).closest('[data-es-thumb]')
    control.setPointerCapture(event.pointerId)
    const from = shown()
    lag.x = 0
    lag.v = 0
    pos.x = from
    pos.hold = true
    over.hold = true
    over.v = 0
    const state: DragState = { pointer: event.pointerId, grab: grabbed ? at - from : 0, samples: [], detent: null, edge: from, touch: event.pointerType === 'touch' }
    drag = state
    cfg.onDragging(true)
    window.clearTimeout(lingerTimer)
    linger = false
    setTag()
    // Pointer focus keeps the thumb keyboard-ready without drawing the keyboard focus ring.
    thumb.setAttribute('data-pointer', '')
    thumb.focus({ preventScroll: true })
    press.to = 1
    if (cfg.reduced()) press.x = 1
    // A grabbed thumb stays put under the finger; a pressed track pulls the thumb over on a spring.
    follow(state, grabbed ? from + state.grab : at, event.timeStamp, true)
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || drag.pointer !== event.pointerId) return
    const rect = rail.getBoundingClientRect()
    follow(drag, ((event.clientX - rect.left) / (rect.width || 1)) * 100, event.timeStamp)
  }

  function onPointerEnd(event: PointerEvent) {
    const state = drag
    if (!state || state.pointer !== event.pointerId) return
    drag = null
    const samples = state.samples
    const first = samples[0]
    const end = samples[samples.length - 1]
    const elapsed = end && first ? (end.t - first.t) / 1000 : 0
    const velocity = (elapsed > 0.008 && event.timeStamp - end!.t < 60 ? (end!.p - first!.p) / elapsed : 0) + lag.v
    const next = state.detent ?? snap(valueAt(state.edge))
    const target = pct(next)
    const from = shown()
    lag.x = 0
    lag.v = 0
    pos.x = from
    pos.to = target
    goal = target
    pos.hold = false
    over.hold = false
    over.to = 0
    over.v = event.timeStamp - overSample.t < 60 ? overSample.v : 0
    press.to = 0
    if (cfg.reduced()) {
      pos.x = target
      pos.v = 0
      over.x = 0
      press.x = 0
    } else {
      pos.v = velocity
    }
    emit(next)
    cfg.onDragging(false)
    linger = true
    setTag()
    lingerTimer = window.setTimeout(() => {
      linger = false
      setTag()
    }, 700)
    cfg.onCommit(next)
    wake()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (cfg.disabled()) return
    const now = latest
    const large = cfg.largeStep ?? Math.max(step, snap(cfg.min + span / 10) - cfg.min)
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: large, PageDown: -large }
    let wanted: number
    if (event.key === 'Home') wanted = cfg.min
    else if (event.key === 'End') wanted = cfg.max
    else if (event.key in moves) wanted = now + (event.shiftKey && event.key.startsWith('Arrow') ? Math.sign(moves[event.key]) * large : moves[event.key])
    else return
    event.preventDefault()
    thumb.removeAttribute('data-pointer')
    keyed = true
    setTag()
    const next = snap(wanted)
    // At a limit the track still stretches toward the press and snaps back, so the key visibly lands on something.
    if (next === now) {
      const toward = Math.sign(wanted - now)
      if (toward && !cfg.reduced()) {
        over.x = 0
        over.to = 0
        over.v = toward * BUMP_PX
        wake()
      }
      return
    }
    emit(next)
    goTo(next)
    if (cfg.marks.includes(next)) pulse(next, false)
    cfg.onCommit(next)
  }

  function onBlur() {
    keyed = false
    thumb.removeAttribute('data-pointer')
    setTag()
  }

  const markClicks = (parts.labels ?? []).map((label) => {
    const handler = () => {
      const value = Number(label.dataset.value)
      if (cfg.disabled() || value === latest) return
      emit(value)
      goTo(value)
      pulse(value, false)
      cfg.onCommit(value)
    }
    label.addEventListener('click', handler)
    return () => label.removeEventListener('click', handler)
  })

  const noFocusSteal = (event: Event) => event.preventDefault()
  control.addEventListener('pointerdown', onPointerDown as EventListener)
  control.addEventListener('pointermove', onPointerMove as EventListener)
  control.addEventListener('pointerup', onPointerEnd as EventListener)
  control.addEventListener('pointercancel', onPointerEnd as EventListener)
  control.addEventListener('lostpointercapture', onPointerEnd as EventListener)
  control.addEventListener('mousedown', noFocusSteal)
  thumb.addEventListener('keydown', onKeyDown as EventListener)
  thumb.addEventListener('blur', onBlur)

  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(([entry]) => {
    if (entry) width = entry.contentRect.width || 1
    paint()
  })
  observer?.observe(rail)
  width = rail.getBoundingClientRect().width || 1
  paint()

  return {
    sync,
    destroy() {
      cancelAnimationFrame(frame)
      window.clearTimeout(lingerTimer)
      observer?.disconnect()
      markClicks.forEach((off) => off())
      control.removeEventListener('pointerdown', onPointerDown as EventListener)
      control.removeEventListener('pointermove', onPointerMove as EventListener)
      control.removeEventListener('pointerup', onPointerEnd as EventListener)
      control.removeEventListener('pointercancel', onPointerEnd as EventListener)
      control.removeEventListener('lostpointercapture', onPointerEnd as EventListener)
      control.removeEventListener('mousedown', noFocusSteal)
      thumb.removeEventListener('keydown', onKeyDown as EventListener)
      thumb.removeEventListener('blur', onBlur)
    },
  }
}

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

const decimalsOfValue = (value: number) => (String(value).split('.')[1] ?? '').length

/**
 * A single-value slider made of something that gives. The thumb swells under the finger, the track stretches like rubber
 * past either end and springs back with the release velocity, a value tag hangs off the thumb and sways with its speed,
 * and marks act as detents the thumb clicks into. Arrows, Shift+arrows, PageUp, PageDown, Home, and End work as in a
 * native range input.
 */
export function ElasticSlider({
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  marks,
  format,
  showValue = true,
  startIcon,
  endIcon,
  name,
  disabled,
  className,
}: ElasticSliderProps) {
  const labelId = useId()
  const reduced = usePrefersReducedMotion()
  const step = stepProp > 0 ? stepProp : 1
  const span = max - min || 1
  const decimals = Math.max(decimalsOfValue(step), decimalsOfValue(min))
  const clampValue = (input: number) => Math.min(max, Math.max(min, input))
  const [internal, setInternal] = useState(() => clampValue(defaultValue ?? min))
  const current = value === undefined ? internal : clampValue(value)
  const formatValue =
    format ?? ((input: number) => input.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  const percent = (input: number) => ((input - min) / span) * 100
  const markList = (marks ?? [])
    .map((mark) => (typeof mark === 'number' ? ({ value: mark } as ElasticSliderMark) : mark))
    .filter((mark) => mark.value >= min && mark.value <= max)
  const labelled = markList.filter((mark) => mark.label)
  const marksKey = markList.map((mark) => mark.value).join(',')

  const [dragging, setDragging] = useState(false)
  const [tag, setTag] = useState(false)
  // The engine owns these styles after mount, so they are set once and never change in React.
  const [initial] = useState(() => ({
    thumb: { left: `${percent(current)}%` },
    fill: { clipPath: `inset(0 ${100 - percent(current)}% 0 0 round 999px)` },
  }))

  const controlRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLDivElement>(null)
  const thumbPosRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const bubblePosRef = useRef<HTMLSpanElement>(null)
  const bubbleRef = useRef<HTMLSpanElement>(null)
  const startRef = useRef<HTMLSpanElement>(null)
  const endRef = useRef<HTMLSpanElement>(null)
  const marksRef = useRef<HTMLDivElement>(null)
  const tickRefs = useRef(new Map<number, HTMLSpanElement>())
  const engine = useRef<ReturnType<typeof createElasticSlider> | null>(null)

  // The engine reads the newest props through this ref, so it is created once per range and never restarts mid-drag.
  const live = useRef({ current, reduced, disabled, value, onValueChange, onValueCommit })
  live.current = { current, reduced, disabled, value, onValueChange, onValueCommit }

  useEffect(() => {
    const parts = {
      control: controlRef.current,
      rail: railRef.current,
      track: trackRef.current,
      fill: fillRef.current,
      thumbPos: thumbPosRef.current,
      thumb: thumbRef.current,
      bubblePos: bubblePosRef.current,
      bubble: bubbleRef.current,
    }
    if (!parts.control || !parts.rail || !parts.track || !parts.fill || !parts.thumbPos || !parts.thumb || !parts.bubblePos || !parts.bubble) return
    engine.current = createElasticSlider(
      {
        control: parts.control,
        rail: parts.rail,
        track: parts.track,
        fill: parts.fill,
        thumbPos: parts.thumbPos,
        thumb: parts.thumb,
        bubblePos: parts.bubblePos,
        bubble: parts.bubble,
        start: startRef.current,
        end: endRef.current,
        labels: Array.from(marksRef.current?.querySelectorAll<HTMLElement>('[data-es-label]') ?? []),
      },
      {
        min,
        max,
        step,
        largeStep,
        marks: marksKey ? marksKey.split(',').map(Number) : [],
        getValue: () => live.current.current,
        reduced: () => live.current.reduced,
        disabled: () => !!live.current.disabled,
        tick: (mark) => tickRefs.current.get(mark),
        onChange: (next) => {
          if (live.current.value === undefined) setInternal(next)
          live.current.onValueChange?.(next)
        },
        onCommit: (next) => live.current.onValueCommit?.(next),
        onDragging: setDragging,
        onTag: setTag,
      }
    )
    return () => {
      engine.current?.destroy()
      engine.current = null
    }
  }, [min, max, step, largeStep, marksKey, labelled.length])

  // Values from outside a gesture spring the thumb to their place from wherever it is on screen.
  useEffect(() => {
    engine.current?.sync(current)
  }, [current])

  const text = formatValue(current)

  return (
    <div
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-disabled={disabled || undefined}
      data-dragging={dragging ? '' : undefined}
      data-tag={tag ? '' : undefined}
    >
      <div className="flex min-w-0 items-baseline justify-between gap-4">
        <span id={labelId} className="min-w-0 font-medium text-white">
          {label}
        </span>
        {showValue && (
          <span aria-hidden="true" className="shrink-0 font-medium tabular-nums text-indigo-400 transition-opacity duration-150 ease-out group-data-[tag]/slider:opacity-0 motion-reduce:transition-none">
            {text}
          </span>
        )}
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
        {startIcon && (
          <span ref={startRef} aria-hidden="true" className="col-start-1 row-start-1 mr-3 flex text-gray-500 will-change-transform">
            {startIcon}
          </span>
        )}
        <div ref={controlRef} className="relative z-10 col-start-2 row-start-1 h-10 cursor-pointer touch-pan-y [-webkit-tap-highlight-color:transparent] group-data-[dragging]/slider:cursor-grabbing [@media(pointer:coarse)]:h-11">
          <div ref={railRef} className="absolute inset-x-3 top-1/2 -mt-1 h-2">
            <div ref={trackRef} className="absolute inset-0 rounded-full bg-gray-700 will-change-transform">
              <div ref={fillRef} className="absolute inset-0 rounded-full bg-indigo-500" style={initial.fill} />
            </div>
            {markList
              .filter((mark) => mark.value > min && mark.value < max)
              .map((mark) => (
                <span
                  key={mark.value}
                  ref={(node) => {
                    if (node) tickRefs.current.set(mark.value, node)
                    else tickRefs.current.delete(mark.value)
                  }}
                  data-on={mark.value <= current ? '' : undefined}
                  className="absolute top-1/2 -mt-0.5 -ml-0.5 size-1 rounded-full bg-gray-500 data-[on]:bg-white/70 pointer-events-none transition-colors duration-150 ease-out motion-reduce:transition-none"
                  style={{ left: `${percent(mark.value)}%` }}
                />
              ))}
          </div>
          <div className="pointer-events-none absolute inset-x-3 inset-y-0">
            <span ref={bubblePosRef} className="pointer-events-none absolute bottom-[calc(50%+22px)] left-0 flex [@media(pointer:coarse)]:bottom-[calc(50%+30px)]">
              <span ref={bubbleRef} aria-hidden="true" className="inline-flex min-h-7 origin-[50%_130%] translate-y-1.5 scale-[.7] items-center rounded-full bg-white text-gray-900 px-3 text-sm font-medium tabular-nums whitespace-nowrap opacity-0 shadow-md blur-[2px] transition-[opacity,scale,translate,filter] duration-150 ease-[cubic-bezier(.16,1,.3,1)] group-data-[tag]/slider:translate-y-0 group-data-[tag]/slider:scale-100 group-data-[tag]/slider:opacity-100 group-data-[tag]/slider:blur-none motion-reduce:transition-none">
                {text}
              </span>
            </span>
            <div ref={thumbPosRef} className="absolute top-1/2 left-0 size-0" style={initial.thumb}>
              <div
                ref={thumbRef}
                role="slider"
                data-es-thumb=""
                tabIndex={disabled ? -1 : 0}
                aria-labelledby={labelId}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={current}
                aria-valuetext={text}
                aria-orientation="horizontal"
                aria-disabled={disabled || undefined}
                className="pointer-events-auto absolute top-0 left-0 size-6 -translate-1/2 cursor-grab rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.3),0_0_0_1px_rgba(0,0,0,.06)] outline-none transition-[scale] duration-150 ease-out group-data-[dragging]/slider:scale-[1.28] group-data-[dragging]/slider:cursor-grabbing not-data-[pointer]:focus-visible:ring-2 not-data-[pointer]:focus-visible:ring-offset-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-gray-900 after:absolute after:-inset-3 after:rounded-full after:content-[''] motion-reduce:transition-none"
              />
            </div>
          </div>
        </div>
        {endIcon && (
          <span ref={endRef} aria-hidden="true" className="col-start-3 row-start-1 ml-3 flex text-gray-500 will-change-transform">
            {endIcon}
          </span>
        )}
        {labelled.length > 0 && (
          <div ref={marksRef} aria-hidden="true" className="relative col-start-2 row-start-2 mx-3 h-5 text-xs tabular-nums ">
            {labelled.map((mark) => (
              <span
                key={mark.value}
                data-es-label=""
                data-value={mark.value}
                data-on={mark.value === current ? '' : undefined}
                className={`absolute top-0 cursor-pointer whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none text-gray-400 hover:text-white data-[on]:text-white ${mark.value === min ? '[translate:max(-50%,-12px)_0]' : mark.value === max ? '[translate:min(-50%,calc(-100%_+_12px))_0]' : '-translate-x-1/2'}`}
                style={{ left: `${percent(mark.value)}%` }}
              >
                {mark.label}
              </span>
            ))}
          </div>
        )}
      </div>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  )
}

const ROOT = 'group/slider grid w-full min-w-0 gap-2 text-sm select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50'

function SpeakerMutedIcon() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
    </svg>
  )
}

function SpeakerWaveIcon() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
    </svg>
  )
}

const speedMarks: ElasticSliderMark[] = [
  { value: 0.5, label: '0.5×' },
  { value: 1, label: '1×' },
  { value: 1.5, label: '1.5×' },
  { value: 2, label: '2×' },
]

export type ElasticSliderVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
  /** Heading of the settings card. */
  heading?: string
  /** Helper copy shown under the heading. */
  description?: ReactNode
  /** Label of the volume slider. */
  volumeLabel?: string
  /** Controlled volume, 0 to 100. Leave undefined to let the slider keep its own. */
  volume?: number
  /** Starting volume when uncontrolled. */
  defaultVolume?: number
  onVolumeChange?: (volume: number) => void
  /** Label of the playback speed slider. */
  speedLabel?: string
  /** Controlled playback speed, 0.5 to 2. Leave undefined to let the slider keep its own. */
  speed?: number
  /** Starting playback speed when uncontrolled. */
  defaultSpeed?: number
  onSpeedChange?: (speed: number) => void
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function ElasticSliderVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Sound',
  description = 'Drag, tap the track, or use the arrow keys. Pull past either end and it gives.',
  volumeLabel = 'Volume',
  volume,
  defaultVolume = 64,
  onVolumeChange,
  speedLabel = 'Playback speed',
  speed,
  defaultSpeed = 1.25,
  onSpeedChange,
  ...props
}: ElasticSliderVariant1DarkProps) {
  const defaultContent = (
    <>
      <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-gray-900 p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-white">{heading}</h2>
        <p className="mt-1 text-sm leading-relaxed text-gray-400">{description}</p>
        <div className="mt-5 grid gap-6">
          <ElasticSlider
            label={volumeLabel}
            value={volume}
            defaultValue={defaultVolume}
            onValueChange={onVolumeChange}
            format={(input) => `${input}%`}
            startIcon={<SpeakerMutedIcon />}
            endIcon={<SpeakerWaveIcon />}
          />
          <ElasticSlider
            label={speedLabel}
            value={speed}
            defaultValue={defaultSpeed}
            onValueChange={onSpeedChange}
            min={0.5}
            max={2}
            step={0.05}
            marks={speedMarks}
            format={(input) => `${input}×`}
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

export default ElasticSliderVariant1Dark
