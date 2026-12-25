'use client'

/*
 * Gesture sheet: a bottom sheet whose position is one number (pixels below its top stop). Dragging writes
 * it straight to the DOM, with rubber-band resistance past the top. On release the speed of the last 100 ms
 * projects where the sheet would coast to; it springs to the nearest stop from there, or closes on a fast
 * flick. Pointer events and a small requestAnimationFrame spring, no library.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'

export type GestureSheetStop = {
  name: string
  label: string
  /** Share of the container height the sheet covers at this stop, 0..1. List stops from smallest to largest. */
  visible: number
}

export type GestureSheetMotion = {
  /** Share of the container height the sheet covers right now. */
  visible: number
  /** Current speed in px/s; positive is downward. */
  velocity: number
}

export type UseGestureSheetOptions = {
  stops?: GestureSheetStop[]
  /** Stop the sheet opens at. Leave undefined to start closed. */
  defaultStop?: string
  /** Downward release speed in px/s that always dismisses. */
  flickSpeed?: number
  stiffness?: number
  damping?: number
  onStopChange?: (stop: string) => void
  /** Called on every frame the sheet moves. Write to the DOM here; do not set state. */
  onMove?: (motion: GestureSheetMotion) => void
}

export type GestureSheetController = {
  /** Container the sheet is positioned in; it needs `relative` and `overflow-clip`. */
  frameRef: RefObject<HTMLDivElement | null>
  /** Content behind the sheet. It is made inert while the sheet is open and sinks back near the top stop. */
  appRef: RefObject<HTMLDivElement | null>
  backdropRef: RefObject<HTMLDivElement | null>
  sheetRef: RefObject<HTMLDivElement | null>
  handleRef: RefObject<HTMLButtonElement | null>
  /** Scrollable content. It scrolls only at the top stop; below that, dragging it moves the sheet. */
  bodyRef: RefObject<HTMLDivElement | null>
  /** Optional footer that stays on the container's bottom edge at every stop. */
  footerRef: RefObject<HTMLDivElement | null>
  /** Current stop name, or "closed". */
  stop: string
  stops: GestureSheetStop[]
  open: (stop?: string, moveFocus?: boolean) => void
  close: () => void
  onHandleKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
}

export const DEFAULT_STOPS: GestureSheetStop[] = [
  { name: 'peek', label: 'Peek', visible: 0.27 },
  { name: 'half', label: 'Half', visible: 0.58 },
  { name: 'full', label: 'Full', visible: 0.92 },
]

type SheetActions = { open: (stop: string, moveFocus: boolean) => void; close: () => void; goTo: (stop: string) => void }

export function useGestureSheet({
  stops = DEFAULT_STOPS,
  defaultStop,
  flickSpeed = 1300,
  stiffness = 380,
  damping = 34,
  onStopChange,
  onMove,
}: UseGestureSheetOptions = {}): GestureSheetController {
  const frameRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<HTMLButtonElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const actionsRef = useRef<SheetActions | null>(null)
  const callbacksRef = useRef({ onStopChange, onMove })
  const [stop, setStopState] = useState(defaultStop ?? 'closed')

  useEffect(() => {
    callbacksRef.current = { onStopChange, onMove }
  }, [onStopChange, onMove])

  useEffect(() => {
    const frame = frameRef.current
    const sheet = sheetRef.current
    if (!frame || !sheet) {
      return undefined
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const largest = stops[stops.length - 1]
    const smallest = stops[0]

    let offset = 0 // pixels below the top stop; negative while pulled above it
    let velocity = 0
    let target: number | null = null
    let current = defaultStop ?? 'closed'
    let frameHeight = frame.clientHeight
    let fullHeight = Math.round(frameHeight * largest.visible)
    let frameId = 0
    let lastTick = 0
    let opener: HTMLElement | null = null

    const offsetOf = (name: string) => {
      const match = stops.find((item) => item.name === name)
      return match ? fullHeight - frameHeight * match.visible : fullHeight + 12
    }
    // The further past the limit, the less the sheet moves; it can never leave the container
    const rubberBand = (distance: number) => {
      const room = Math.max(24, frameHeight - fullHeight)
      return (distance * 0.55 * room) / (room + 0.55 * distance)
    }

    const render = () => {
      const visible = Math.max(0, fullHeight - offset) / frameHeight
      sheet.style.transform = `translate3d(0,${offset.toFixed(2)}px,0)`
      if (footerRef.current) {
        footerRef.current.style.transform = `translate3d(0,${(-Math.min(offset, offsetOf(smallest.name))).toFixed(2)}px,0)`
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = (Math.min(1, visible / largest.visible) * 0.5).toFixed(3)
      }
      if (appRef.current) {
        // Past the middle of the range the content behind sinks back a little
        const from = stops.length > 1 ? stops[stops.length - 2].visible : 0
        const depth = Math.max(0, Math.min(1, (visible - from) / Math.max(0.01, largest.visible - from)))
        appRef.current.style.transform = `scale(${(1 - depth * 0.06).toFixed(4)})`
        appRef.current.style.borderRadius = `${(depth * 28).toFixed(1)}px`
      }
      callbacksRef.current.onMove?.({ visible: Math.min(1, visible), velocity })
    }

    const setStop = (name: string) => {
      current = name
      setStopState(name)
      callbacksRef.current.onStopChange?.(name)
      const body = bodyRef.current
      if (body) {
        // The body only scrolls at the top stop; below it, drags on the body move the sheet
        const scrolls = name === largest.name
        body.style.overflowY = scrolls ? 'auto' : 'hidden'
        body.style.touchAction = scrolls ? 'pan-y' : 'none'
        if (!scrolls) {
          body.scrollTop = 0
        }
      }
    }

    const settle = () => {
      cancelAnimationFrame(frameId)
      frameId = 0
      offset = target ?? offset
      velocity = 0
      target = null
      render()
      if (current === 'closed') {
        sheet.hidden = true
        if (appRef.current) {
          appRef.current.inert = false
        }
        if (opener && document.contains(opener)) {
          opener.focus()
        }
        opener = null
      }
    }
    const tick = (now: number) => {
      const delta = Math.min(0.032, (now - (lastTick || now)) / 1000)
      lastTick = now
      const goal = target ?? offset
      velocity += (-stiffness * (offset - goal) - damping * velocity) * delta
      offset += velocity * delta
      if (Math.abs(offset - goal) < 0.4 && Math.abs(velocity) < 8) {
        settle()
        return
      }
      render()
      frameId = requestAnimationFrame(tick)
    }
    const springTo = (name: string, startVelocity: number) => {
      setStop(name)
      target = offsetOf(name)
      velocity = startVelocity
      cancelAnimationFrame(frameId)
      if (reducedMotion) {
        settle()
        return
      }
      lastTick = 0
      frameId = requestAnimationFrame(tick)
    }
    const show = () => {
      sheet.hidden = false
      if (appRef.current) {
        appRef.current.inert = true
      }
    }

    actionsRef.current = {
      open: (name, moveFocus) => {
        if (sheet.hidden) {
          opener = moveFocus && document.activeElement instanceof HTMLElement ? document.activeElement : null
          show()
          offset = offsetOf('closed')
          render()
        }
        springTo(name, 0)
        if (moveFocus) {
          handleRef.current?.focus({ preventScroll: true })
        }
      },
      close: () => {
        if (!sheet.hidden) {
          springTo('closed', 0)
        }
      },
      goTo: (name) => springTo(name, 0),
    }

    /* ---- Drag ---- */
    let drag: { id: number; startY: number; startOffset: number; active: boolean; samples: { time: number; y: number }[] } | null = null
    let dragged = false
    const onPointerDown = (event: PointerEvent) => {
      dragged = false
      if (event.button !== 0 && event.pointerType === 'mouse') {
        return
      }
      const body = bodyRef.current
      // At the top stop a scrolled body scrolls; it does not move the sheet
      if (current === largest.name && body && event.target instanceof Node && body.contains(event.target) && (body.scrollTop > 0 || event.pointerType !== 'mouse')) {
        return
      }
      drag = { id: event.pointerId, startY: event.clientY, startOffset: offset, active: false, samples: [{ time: event.timeStamp, y: event.clientY }] }
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) {
        return
      }
      let travel = event.clientY - drag.startY
      if (!drag.active) {
        if (Math.abs(travel) < 6) {
          return
        }
        drag.active = true
        dragged = true
        drag.startY = event.clientY
        drag.startOffset = offset
        travel = 0
        cancelAnimationFrame(frameId)
        frameId = 0
        target = null
        sheet.setPointerCapture(event.pointerId)
      }
      const raw = drag.startOffset + travel
      offset = raw < 0 ? -rubberBand(-raw) : raw
      drag.samples.push({ time: event.timeStamp, y: event.clientY })
      while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].time > 100) {
        drag.samples.shift()
      }
      const first = drag.samples[0]
      velocity = event.timeStamp > first.time ? ((event.clientY - first.y) / (event.timeStamp - first.time)) * 1000 : 0
      render()
    }
    const onPointerEnd = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) {
        return
      }
      const wasActive = drag.active
      const stale = event.timeStamp - drag.samples[drag.samples.length - 1].time > 80 // held still before letting go
      drag = null
      if (!wasActive) {
        return
      }
      const speed = stale ? 0 : velocity
      // Where the sheet would coast to at this speed decides the stop
      const projected = offset + speed * 0.16
      const lowest = offsetOf(smallest.name)
      if (speed > flickSpeed || projected > lowest + (offsetOf('closed') - lowest) * 0.5) {
        springTo('closed', speed)
        return
      }
      let nearest = smallest
      for (const item of stops) {
        if (Math.abs(offsetOf(item.name) - projected) < Math.abs(offsetOf(nearest.name) - projected)) {
          nearest = item
        }
      }
      springTo(nearest.name, speed)
    }
    // A drag that started on a button must not also click it
    const onClickCapture = (event: MouseEvent) => {
      if (dragged) {
        event.stopPropagation()
        event.preventDefault()
        dragged = false
      }
    }

    /* ---- Keyboard: Escape closes, Tab stays inside ---- */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        actionsRef.current?.close()
        return
      }
      if (event.key !== 'Tab') {
        return
      }
      const focusable = Array.from(sheet.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(
        (element) => !element.hasAttribute('disabled') && element.offsetParent !== null,
      )
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }

    const measure = () => {
      frameHeight = frame.clientHeight
      fullHeight = Math.round(frameHeight * largest.visible)
      if (target !== null) {
        target = offsetOf(current)
      } else {
        offset = offsetOf(current)
      }
      render()
    }
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(frame)
    sheet.addEventListener('pointerdown', onPointerDown)
    sheet.addEventListener('pointermove', onPointerMove)
    sheet.addEventListener('pointerup', onPointerEnd)
    sheet.addEventListener('pointercancel', onPointerEnd)
    sheet.addEventListener('click', onClickCapture, true)
    sheet.addEventListener('keydown', onKeyDown)

    if (current === 'closed') {
      sheet.hidden = true
    } else {
      show()
    }
    setStop(current)
    offset = offsetOf(current)
    render()

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      sheet.removeEventListener('pointerdown', onPointerDown)
      sheet.removeEventListener('pointermove', onPointerMove)
      sheet.removeEventListener('pointerup', onPointerEnd)
      sheet.removeEventListener('pointercancel', onPointerEnd)
      sheet.removeEventListener('click', onClickCapture, true)
      sheet.removeEventListener('keydown', onKeyDown)
      actionsRef.current = null
    }
  }, [stops, defaultStop, flickSpeed, stiffness, damping])

  const index = stops.findIndex((item) => item.name === stop)
  return {
    frameRef,
    appRef,
    backdropRef,
    sheetRef,
    handleRef,
    bodyRef,
    footerRef,
    stop,
    stops,
    open: (name, moveFocus = true) => actionsRef.current?.open(name ?? stops[Math.min(1, stops.length - 1)].name, moveFocus),
    close: () => actionsRef.current?.close(),
    // Arrows on the handle move between stops; Enter and Space cycle through them
    onHandleKeyDown: (event) => {
      let next = index
      if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
        next = Math.min(stops.length - 1, index + 1)
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
        next = Math.max(0, index - 1)
      } else if (event.key === 'Home') {
        next = 0
      } else if (event.key === 'End') {
        next = stops.length - 1
      } else if (event.key === 'Enter' || event.key === ' ') {
        next = (index + 1) % stops.length
      } else {
        return
      }
      event.preventDefault()
      actionsRef.current?.goTo(stops[next].name)
    },
  }
}

export type GestureSheetLineItem = { name: string; note: string; price: number; quantity: number }

export type GestureSheetVariant1Props = {
  shopName?: string
  pickupNote?: string
  items?: GestureSheetLineItem[]
  taxRate?: number
  tipOptions?: number[]
  defaultTip?: number
  /** Card line shown under "Pay with". */
  cardLabel?: string
  cardExpiry?: string
  stops?: GestureSheetStop[]
  /** Stop the preview opens at. Pass "closed" to start closed. */
  defaultStop?: string
  /** Hide the demo controls and readouts beside the phone frame. */
  hideControls?: boolean
  /** Extra content at the end of the sheet body. */
  children?: ReactNode
  onPay?: (total: number) => void
  className?: string
}

export const DEFAULT_ITEMS: GestureSheetLineItem[] = [
  { name: 'Oat flat white', note: 'Double shot, 8 oz', price: 5.25, quantity: 1 },
  { name: 'Cardamom knot', note: 'Warmed', price: 4.75, quantity: 1 },
  { name: 'Smoked trout rye', note: 'Dill, pickled shallot', price: 14.5, quantity: 1 },
]

const money = (value: number) => `$${value.toFixed(2)}`
const ring = 'focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none'
const chip = `h-9 rounded-full border border-gray-200 px-3.5 text-[13px] font-medium text-gray-800 hover:bg-gray-50 focus-visible:ring-offset-2 aria-pressed:border-violet-600 aria-pressed:bg-violet-600 aria-pressed:text-white dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-900 dark:focus-visible:ring-offset-gray-950 dark:aria-pressed:border-violet-400 dark:aria-pressed:bg-violet-400 dark:aria-pressed:text-gray-950 ${ring}`
const tipChip = `h-10 rounded-xl border border-gray-200 text-sm font-medium text-gray-800 tabular-nums aria-checked:border-violet-600 aria-checked:bg-violet-50 aria-checked:text-violet-800 dark:border-gray-800 dark:text-gray-200 dark:aria-checked:border-violet-400 dark:aria-checked:bg-violet-400/10 dark:aria-checked:text-violet-200 ${ring}`
const muted = 'text-gray-600 dark:text-gray-400'
const strong = 'text-gray-950 dark:text-white'

export function GestureSheetVariant1({
  shopName = 'Fennel & Rye',
  pickupNote = 'pickup at 10:42 AM',
  items = DEFAULT_ITEMS,
  taxRate = 0.0825,
  tipOptions = [0, 10, 15, 20],
  defaultTip = 15,
  cardLabel = 'Card ending 4417',
  cardExpiry = 'Exp 09/28',
  stops = DEFAULT_STOPS,
  defaultStop = 'half',
  hideControls = false,
  children,
  onPay,
  className = '',
}: GestureSheetVariant1Props) {
  const titleId = useId()
  const tipId = useId()
  const [tipPercent, setTipPercent] = useState(defaultTip)
  const visibleRef = useRef<HTMLElement>(null)
  const speedRef = useRef<HTMLElement>(null)
  const sheet = useGestureSheet({
    stops,
    defaultStop: defaultStop === 'closed' ? undefined : defaultStop,
    onMove: ({ visible, velocity }) => {
      if (visibleRef.current) {
        visibleRef.current.textContent = `${Math.round(visible * 100)}%`
      }
      if (speedRef.current) {
        speedRef.current.textContent = `${Math.round(Math.abs(velocity))} px/s`
      }
    },
  })

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const tax = Math.round(subtotal * taxRate * 100) / 100
  const tip = Math.round(subtotal * tipPercent) / 100
  const total = subtotal + tax + tip
  const stopIndex = sheet.stops.findIndex((item) => item.name === sheet.stop)
  const stopLabel = stopIndex < 0 ? 'Closed' : sheet.stops[stopIndex].label

  return (
    <div className={`grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-14 ${className}`}>
      {hideControls ? null : (
        <div className="mx-auto w-full max-w-[390px] lg:mx-0 lg:max-w-sm">
          {/* Demo controls: jump to a stop and watch the numbers the physics runs on */}
          <p className="text-[13px] font-medium text-violet-700 dark:text-violet-300">Gesture sheet</p>
          <h2 className={`mt-2 text-2xl font-semibold tracking-tight ${strong}`}>Drag it, flick it, let it snap.</h2>
          <p className={`mt-2 text-sm leading-6 ${muted}`}>
            The sheet follows your finger, resists past the top, and uses your release speed to pick a stop. A fast flick down dismisses it.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {sheet.stops.map((item) => (
              <button key={item.name} type="button" aria-pressed={sheet.stop === item.name} onClick={() => sheet.open(item.name, false)} className={chip}>
                {item.label}
              </button>
            ))}
            <button type="button" aria-pressed={sheet.stop === 'closed'} onClick={sheet.close} className={chip}>
              Closed
            </button>
          </div>
          <dl className="mt-5 grid grid-cols-3 divide-x divide-gray-200 rounded-xl border border-gray-200 text-center dark:divide-gray-800 dark:border-gray-800">
            <div className="px-2 py-3">
              <dt className={`text-xs ${muted}`}>Stop</dt>
              <dd className={`mt-0.5 text-sm font-semibold ${strong}`}>{stopLabel}</dd>
            </div>
            <div className="px-2 py-3">
              <dt className={`text-xs ${muted}`}>Visible</dt>
              <dd ref={visibleRef} className={`mt-0.5 text-sm font-semibold tabular-nums ${strong}`}>
                0%
              </dd>
            </div>
            <div className="px-2 py-3">
              <dt className={`text-xs ${muted}`}>Speed</dt>
              <dd ref={speedRef} className={`mt-0.5 text-sm font-semibold tabular-nums ${strong}`}>
                0 px/s
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Phone-width frame: the app, a backdrop that dims with progress, and the sheet. It clips instead of hiding overflow so the browser can never scroll it */}
      <div
        ref={sheet.frameRef}
        className="relative mx-auto h-[680px] w-full max-w-[390px] overflow-clip rounded-[2.5rem] border border-gray-200 bg-black shadow-xl shadow-gray-950/10 dark:border-gray-800 dark:shadow-black/40"
      >
        <div ref={sheet.appRef} className="flex h-full origin-top flex-col overflow-clip bg-gray-50 will-change-transform dark:bg-gray-950">
          <div className="flex items-center justify-between px-5 pt-6 pb-3">
            <div>
              <p className={`text-xs ${muted}`}>Pickup in 12 min</p>
              <p className={`text-lg font-semibold tracking-tight ${strong}`}>{shopName}</p>
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-violet-100 text-[13px] font-semibold text-violet-800 dark:bg-violet-400/15 dark:text-violet-200" aria-hidden="true">
              MO
            </span>
          </div>
          <div className="mx-5 flex h-32 items-end rounded-2xl bg-[radial-gradient(120%_120%_at_10%_0%,#c4b5fd_0%,#8b5cf6_45%,#4c1d95_100%)] p-4">
            <p className="text-[15px] font-semibold text-white">
              Weekend bakes are back<span className="block text-xs font-normal text-violet-100">Cardamom knots until 2 PM</span>
            </p>
          </div>
          <ul className="mt-4 flex-1 space-y-2.5 px-5">
            {items.map((item) => (
              <li key={item.name} className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
                <div>
                  <p className={`text-sm font-medium ${strong}`}>{item.name}</p>
                  <p className={`text-xs ${muted}`}>{item.note}</p>
                </div>
                <p className={`text-sm font-medium tabular-nums ${strong}`}>{money(item.price)}</p>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-6">
            <button
              type="button"
              onClick={() => sheet.open()}
              className={`flex h-12 w-full items-center justify-between rounded-full bg-gray-950 px-5 text-[15px] font-semibold text-white focus-visible:ring-offset-2 dark:bg-white dark:text-gray-950 dark:focus-visible:ring-offset-gray-950 ${ring}`}
            >
              <span>Open sheet</span>
              <span className="tabular-nums">
                {count} items · {money(subtotal)}
              </span>
            </button>
          </div>
        </div>

        <div ref={sheet.backdropRef} className="pointer-events-none absolute inset-0 bg-gray-950 opacity-0" />

        {/* The sheet runs 6rem past the frame so nothing shows under it when it is pulled above its top stop */}
        <div
          ref={sheet.sheetRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          hidden
          className="absolute inset-x-0 -bottom-24 flex h-[calc(92%+6rem)] touch-none flex-col rounded-t-[1.75rem] bg-white shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.25)] will-change-transform select-none dark:bg-gray-900 dark:shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.7)]"
        >
          <button
            ref={sheet.handleRef}
            type="button"
            role="slider"
            aria-label="Sheet height"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={sheet.stops.length - 1}
            aria-valuenow={Math.max(0, stopIndex)}
            aria-valuetext={stopLabel}
            onKeyDown={sheet.onHandleKeyDown}
            className={`group mx-auto mt-1.5 flex h-7 w-20 shrink-0 cursor-grab items-center justify-center rounded-full active:cursor-grabbing ${ring}`}
          >
            <span className="h-1.5 w-10 rounded-full bg-gray-300 transition-[width,background-color] group-hover:w-12 group-hover:bg-gray-400 motion-reduce:transition-none dark:bg-gray-700 dark:group-hover:bg-gray-600" />
          </button>
          <div className="flex shrink-0 items-center justify-between px-5 pt-1 pb-3">
            <div>
              <h3 id={titleId} className={`text-lg font-semibold tracking-tight ${strong}`}>
                Your order
              </h3>
              <p className={`text-[13px] ${muted}`}>
                {count} items · {pickupNote}
              </p>
            </div>
            <button
              type="button"
              onClick={sheet.close}
              aria-label="Close sheet"
              className={`flex size-9 items-center justify-center rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 ${ring}`}
            >
              <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
          <div ref={sheet.bodyRef} className="min-h-0 flex-1 overflow-hidden overscroll-contain px-5 pb-56">
            <ul className="divide-y divide-gray-100 border-y border-gray-100 dark:divide-gray-800 dark:border-gray-800">
              {items.map((item) => (
                <li key={item.name} className="flex items-center gap-3 py-3">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-violet-50 text-xs font-semibold text-violet-800 tabular-nums dark:bg-violet-400/10 dark:text-violet-200">
                    {item.quantity}
                  </span>
                  <p className={`flex-1 text-sm ${strong}`}>{item.name}</p>
                  <p className={`text-sm tabular-nums ${strong}`}>{money(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>

            <p id={tipId} className={`mt-5 text-[13px] font-medium ${strong}`}>
              Tip the counter
            </p>
            <div role="radiogroup" aria-labelledby={tipId} className="mt-2 grid grid-cols-4 gap-2">
              {tipOptions.map((option) => (
                <button key={option} type="button" role="radio" aria-checked={tipPercent === option} onClick={() => setTipPercent(option)} className={tipChip}>
                  {option === 0 ? 'None' : `${option}%`}
                </button>
              ))}
            </div>

            <p className={`mt-5 text-[13px] font-medium ${strong}`}>Pay with</p>
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-gray-200 px-3.5 py-3 dark:border-gray-800">
              <span className="flex h-7 w-10 items-center justify-center rounded-md bg-gray-950 text-[10px] font-semibold tracking-wide text-white dark:bg-white dark:text-gray-950" aria-hidden="true">
                CARD
              </span>
              <p className={`flex-1 text-sm ${strong}`}>{cardLabel}</p>
              <p className={`text-[13px] ${muted}`}>{cardExpiry}</p>
            </div>

            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className={muted}>Subtotal</dt>
                <dd className={`tabular-nums ${strong}`}>{money(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className={muted}>Tax</dt>
                <dd className={`tabular-nums ${strong}`}>{money(tax)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className={muted}>Tip</dt>
                <dd className={`tabular-nums ${strong}`}>{money(tip)}</dd>
              </div>
            </dl>
            <p className={`mt-5 text-xs leading-5 ${muted}`}>
              Orders are made when you pay. If you are running late we hold hot drinks for ten minutes, then remake them on the house.
            </p>
            {children}
          </div>
          {/* The footer counter-moves so it stays on the frame's bottom edge at every stop */}
          <div
            ref={sheet.footerRef}
            className="absolute inset-x-0 bottom-24 border-t border-gray-100 bg-white/90 px-5 pt-3 pb-5 backdrop-blur will-change-transform dark:border-gray-800 dark:bg-gray-900/90"
          >
            <button
              type="button"
              onClick={() => {
                onPay?.(total)
                sheet.close()
              }}
              className={`flex h-12 w-full items-center justify-between rounded-full bg-violet-600 px-5 text-[15px] font-semibold text-white shadow-lg shadow-violet-600/25 focus-visible:ring-offset-2 dark:bg-violet-400 dark:text-gray-950 dark:shadow-violet-500/20 dark:focus-visible:ring-offset-gray-900 ${ring}`}
            >
              <span>Pay now</span>
              <span className="tabular-nums">{money(total)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
