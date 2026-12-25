import { useEffect, useRef, useState, type ReactNode } from 'react'

export type HoldToConfirmTone = 'brand' | 'neutral' | 'danger'

export type HoldToConfirmButtonProps = {
  /** Label at rest, for example "Hold to publish". */
  label: string
  /** Label shown once the hold completes. */
  doneLabel: string
  icon?: ReactNode
  /** brand: violet sweep. danger: red sweep. neutral: a ring that closes, then a violet fill. */
  tone?: HoldToConfirmTone
  /** Milliseconds the button must be held. */
  duration?: number
  /** Milliseconds the success state stays before the button is ready again. */
  resetAfter?: number
  onConfirm?: () => void
  describedBy?: string
  className?: string
}

export type HoldToConfirmAction = Omit<HoldToConfirmButtonProps, 'onConfirm' | 'describedBy' | 'className'> & {
  id: string
  title: string
  note: string
  doneNote: string
}

export type HoldToConfirmButtonVariant1DarkProps = {
  title?: string
  hint?: string
  actions?: HoldToConfirmAction[]
  onConfirm?: (id: string) => void
  className?: string
}

const STIFFNESS = 320 // release spring: fast, with one small bounce off zero
const DAMPING = 16

// --p runs 0 to 1 while the button is held. The fill layer is a full copy of the label, revealed left to right.
const CSS = `
.htc{--p:0;-webkit-touch-callout:none;touch-action:manipulation}
.htc-fill{clip-path:inset(0 calc((1 - var(--p)) * 100%) 0 0)}
.htc-ring{stroke-dasharray:50.27;stroke-dashoffset:calc((1 - var(--p)) * 50.27)}
.htc[data-state='done']{animation:htc-pop 420ms cubic-bezier(.2,1.4,.4,1)}
.htc[data-state='done'] .htc-check{animation:htc-draw 320ms ease-out 80ms both}
@keyframes htc-pop{40%{transform:scale(1.05)}}
@keyframes htc-draw{from{stroke-dashoffset:14}}
@media (prefers-reduced-motion:reduce){.htc[data-state='done'],.htc[data-state='done'] .htc-check{animation:none}}
`

const TONE: Record<HoldToConfirmTone, { base: string; fill: string }> = {
  brand: { base: 'bg-violet-500/15 text-violet-200 ring-violet-400/30 hover:bg-violet-500/25', fill: 'bg-violet-600' },
  danger: { base: 'bg-gray-800 text-red-400 ring-white/10 hover:bg-red-500/15', fill: 'bg-red-600' },
  neutral: {
    base: 'bg-gray-800 text-white ring-white/10 hover:bg-gray-700 data-[state=done]:bg-violet-600 data-[state=done]:text-white data-[state=done]:ring-violet-600',
    fill: '',
  },
}

const Tick = () => (
  <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path className="htc-check" d="m3.5 8.5 3 3 6-6.5" strokeDasharray="14" />
  </svg>
)

/**
 * One hold-to-confirm button. Press and hold (pointer, Space or Enter) fills it; letting go early
 * springs the fill back; holding to the end fires onConfirm, shows a success state and resets.
 */
export function HoldToConfirmButton({
  label,
  doneLabel,
  icon,
  tone = 'brand',
  duration = 1000,
  resetAfter = 2400,
  onConfirm,
  describedBy,
  className,
}: HoldToConfirmButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const [done, setDone] = useState(false)
  const [holding, setHolding] = useState(false)
  const state = useRef({ p: 0, v: 0, holding: false, done: false, raf: 0, last: 0, timer: 0 })
  const confirm = useRef(onConfirm)

  useEffect(() => {
    confirm.current = onConfirm
  })
  useEffect(() => {
    const s = state.current
    return () => {
      cancelAnimationFrame(s.raf)
      window.clearTimeout(s.timer)
    }
  }, [])

  const paint = () => ref.current?.style.setProperty('--p', Math.max(0, Math.min(1, state.current.p)).toFixed(4))
  const frame = (now: number) => {
    const s = state.current
    const dt = Math.min(now - s.last, 48) / 1000
    s.last = now
    s.raf = 0
    if (s.holding) {
      s.p += (dt * 1000) / duration
      if (s.p >= 1) {
        s.p = 1
        s.holding = false
        s.done = true
        paint()
        setHolding(false)
        setDone(true)
        confirm.current?.()
        s.timer = window.setTimeout(() => {
          s.done = false
          s.p = 0
          s.v = 0
          paint()
          setDone(false)
        }, resetAfter)
        return
      }
    } else {
      // Let go early: spring back to empty.
      s.v += (-STIFFNESS * s.p - DAMPING * s.v) * dt
      s.p += s.v * dt
      if (s.p < 0) {
        s.p = 0
        s.v = -s.v * 0.35
      }
      if (s.p < 0.002 && Math.abs(s.v) < 0.05) {
        s.p = 0
        s.v = 0
        return paint()
      }
    }
    paint()
    s.raf = requestAnimationFrame(frame)
  }
  const start = () => {
    const s = state.current
    if (s.done || s.holding) return
    s.holding = true
    s.v = 0
    setHolding(true)
    if (!s.raf) {
      s.last = performance.now()
      s.raf = requestAnimationFrame(frame)
    }
  }
  const release = () => {
    const s = state.current
    if (!s.holding) return
    s.holding = false
    setHolding(false)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.p = 0
      s.v = 0
      paint()
    }
  }
  const isKey = (key: string) => key === ' ' || key === 'Enter'

  const content = (
    <>
      {done ? <Tick /> : icon}
      <span>{done ? doneLabel : label}</span>
    </>
  )

  return (
    <button
      ref={ref}
      type="button"
      data-state={done ? 'done' : undefined}
      data-holding={holding ? '' : undefined}
      aria-describedby={describedBy}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start()
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      // Keyboard: hold Space or Enter. Key repeat is ignored; letting go or leaving the button cancels.
      onKeyDown={(e) => {
        if (!isKey(e.key)) return
        e.preventDefault()
        if (!e.repeat) start()
      }}
      onKeyUp={(e) => {
        if (isKey(e.key)) release()
      }}
      onBlur={release}
      className={`htc relative h-10 shrink-0 overflow-hidden rounded-lg px-4 text-sm font-medium ring-1 transition-[transform,background-color,color] duration-150 select-none ring-inset focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 data-[holding]:scale-[0.97] ${TONE[tone].base} ${className ?? ''}`}
    >
      <span className="flex items-center justify-center gap-2">
        {tone === 'neutral' && !done ? (
          <svg className="size-5 -rotate-90" viewBox="0 0 20 20" fill="none" strokeWidth="2" aria-hidden="true">
            <circle cx="10" cy="10" r="8" className="stroke-white/15" />
            <circle cx="10" cy="10" r="8" className="htc-ring stroke-violet-400" strokeLinecap="round" />
          </svg>
        ) : null}
        {content}
      </span>
      {tone !== 'neutral' ? (
        <span className={`htc-fill absolute inset-0 flex items-center justify-center gap-2 text-white ${TONE[tone].fill}`} aria-hidden="true">
          {content}
        </span>
      ) : null}
    </button>
  )
}

const ICON = { className: 'size-4', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const DEFAULT_ACTIONS: HoldToConfirmAction[] = [
  {
    id: 'publish',
    title: 'Publish release 2.4',
    note: 'Goes live for 12,480 people. You can roll back for 30 days.',
    doneNote: 'Published just now. Rollback stays open for 30 days.',
    label: 'Hold to publish',
    doneLabel: 'Published',
    tone: 'brand',
    icon: (
      <svg {...ICON}>
        <path d="M8 10.5V2.75M4.75 5.75 8 2.5l3.25 3.25M2.75 10.5v1.75a1 1 0 0 0 1 1h8.5a1 1 0 0 0 1-1V10.5" />
      </svg>
    ),
  },
  {
    id: 'pay',
    title: 'Pay the design invoice',
    note: '$1,250.00 to Halden Studio, arriving Dec 29.',
    doneNote: 'Sent. Reference TR-48213, arriving Dec 29.',
    label: 'Hold to send',
    doneLabel: 'Sent',
    tone: 'neutral',
  },
  {
    id: 'delete',
    title: 'Delete the staging workspace',
    note: 'Removes 14 projects and 3 seats. This cannot be undone.',
    doneNote: 'Deleted. 14 projects and 3 seats were removed.',
    label: 'Hold to delete',
    doneLabel: 'Deleted',
    tone: 'danger',
    duration: 1400,
    icon: (
      <svg {...ICON}>
        <path d="M2.75 4.25h10.5M6.25 4V2.75h3.5V4M4 4.25l.6 8.1a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.1M6.75 7v3.5M9.25 7v3.5" />
      </svg>
    ),
  },
]

/**
 * Copy-and-own Tailwind component. A settings-style card with three hold-to-confirm actions: a
 * violet sweep, a closing ring and a red sweep for the destructive one. Each row's note changes
 * when its action completes and is announced politely; the buttons reset on their own.
 */
export function HoldToConfirmButtonVariant1Dark({
  title = 'Release 2.4 · final steps',
  hint = "These can't be undone with a click, so each one takes a one-second hold.",
  actions = DEFAULT_ACTIONS,
  onConfirm,
  className,
}: HoldToConfirmButtonVariant1DarkProps) {
  const [confirmed, setConfirmed] = useState<string[]>([])
  const [announcement, setAnnouncement] = useState('')
  const hintId = 'hold-to-confirm-hint'

  return (
    <section className={`rounded-2xl border border-white/10 bg-gray-900 ${className ?? ''}`} aria-label={title}>
      <style>{CSS}</style>
      <header className="border-b border-white/10 px-5 py-4">
        <h2 className="text-sm font-medium text-white">{title}</h2>
        <p id={hintId} className="mt-0.5 text-[13px] text-gray-400">
          {hint}
        </p>
      </header>
      <ul className="divide-y divide-white/10" role="list">
        {actions.map(({ id, title: rowTitle, note, doneNote, resetAfter = 2400, ...button }) => (
          <li key={id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">{rowTitle}</p>
              <p className="mt-0.5 text-[13px]/5 text-gray-400 tabular-nums">{confirmed.includes(id) ? doneNote : note}</p>
            </div>
            <HoldToConfirmButton
              {...button}
              resetAfter={resetAfter}
              describedBy={hintId}
              className="w-full sm:w-44"
              onConfirm={() => {
                setConfirmed((ids) => [...ids, id])
                setAnnouncement(doneNote)
                onConfirm?.(id)
                window.setTimeout(() => setConfirmed((ids) => ids.filter((other) => other !== id)), resetAfter)
              }}
            />
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}

