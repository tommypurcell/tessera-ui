import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type TourTarget = 'project' | 'search' | 'metrics' | 'integrations' | 'invite'

export type TourStep = {
  target: TourTarget
  title: string
  body: string
}

export type OnboardingTourVariant1DarkProps = {
  steps?: TourStep[]
  /** Zero-based step the tour opens on. Steps before it count as done. */
  initialStep?: number
  onComplete?: () => void
  onSkip?: (stepsLeft: number) => void
  className?: string
}

type Box = { x: number; y: number; w: number; h: number }
type Mode = 'tour' | 'done' | 'closed'

const DEFAULT_STEPS: TourStep[] = [
  { target: 'project', title: 'Create your first project', body: 'Projects group issues, docs and metrics for one product or team.' },
  { target: 'search', title: 'Find anything with ⌘K', body: 'Jump to any project, issue or setting without leaving the keyboard.' },
  { target: 'metrics', title: 'Track what matters', body: 'Pin up to three metrics here. They refresh every five minutes.' },
  { target: 'integrations', title: 'Connect your tools', body: 'Bring in GitHub, Slack and Linear so updates land in one place.' },
  { target: 'invite', title: 'Invite your team', body: 'Teammates join with your workspace domain, no admin approval needed.' },
]

const focusRing = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none'
const BAR_HEIGHTS = [28, 40, 34, 52, 46, 58, 50, 66, 60, 72, 64, 78]

/**
 * Copy-and-own Tailwind component. Product tour over a mocked app frame: an SVG-mask spotlight
 * glides between targets, a callout offers Back / Next / Skip, the last step shows a checklist,
 * and a launcher pill reopens the tour with the steps left.
 */
export function OnboardingTourVariant1Dark({ steps = DEFAULT_STEPS, initialStep = 1, onComplete, onSkip, className }: OnboardingTourVariant1DarkProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const calloutRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<Box | null>(null)
  const rafRef = useRef(0)
  const [step, setStep] = useState(initialStep)
  const [seen, setSeen] = useState<Set<number>>(() => new Set(Array.from({ length: initialStep + 1 }, (_, n) => n)))
  const [mode, setMode] = useState<Mode>('tour')
  const [box, setBox] = useState<Box>({ x: 0, y: 0, w: 0, h: 0 })
  const [pos, setPos] = useState({ left: 8, top: 8 })

  const left = steps.length - seen.size

  const glide = useCallback((to: Box) => {
    cancelAnimationFrame(rafRef.current)
    const from = boxRef.current
    if (!from) {
      boxRef.current = to
      setBox(to)
      return
    }
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = Math.min((now - t0) / 320, 1)
      const e = 1 - Math.pow(1 - k, 3)
      const next = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e }
      boxRef.current = next
      setBox(next)
      if (k < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const layout = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    if (mode === 'done') {
      glide({ x: root.clientWidth / 2, y: root.clientHeight / 2, w: 0, h: 0 })
      return
    }
    if (mode !== 'tour') return
    const target = root.querySelector<HTMLElement>(`[data-target="${steps[step].target}"]`)
    const callout = calloutRef.current
    if (!target || !callout) return
    const a = root.getBoundingClientRect()
    const b = target.getBoundingClientRect()
    const r = { x: b.left - a.left - 6, y: b.top - a.top - 6, w: b.width + 12, h: b.height + 12 }
    glide(r)
    const W = root.clientWidth
    const H = root.clientHeight
    const cw = callout.offsetWidth
    const ch = callout.offsetHeight
    let top = r.y + r.h + 10 + ch < H ? r.y + r.h + 10 : Math.max(8, r.y - ch - 10)
    let leftPx = Math.min(Math.max(8, r.x + r.w / 2 - cw / 2), W - cw - 8)
    if (r.x + r.w < W * 0.3 && r.h > 60) {
      leftPx = r.x + r.w + 10
      top = Math.min(r.y, H - ch - 8)
    }
    setPos({ left: leftPx, top })
  }, [glide, mode, step, steps])

  useLayoutEffect(() => {
    layout()
  }, [layout])

  useEffect(() => {
    const onResize = () => {
      boxRef.current = null
      layout()
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(rafRef.current)
    }
  }, [layout])

  const go = (n: number) => {
    if (n >= steps.length) {
      setMode('done')
      onComplete?.()
      return
    }
    const next = Math.max(0, n)
    setStep(next)
    setSeen((prev) => new Set(prev).add(next))
  }
  const skip = () => {
    setMode('closed')
    onSkip?.(left)
  }
  const reopen = () => {
    const next = steps.findIndex((_, n) => !seen.has(n))
    boxRef.current = null
    setMode('tour')
    go(next === -1 ? 0 : next)
  }

  const current = steps[step]
  const boxAttrs = { x: box.x, y: box.y, width: Math.max(box.w, 0), height: Math.max(box.h, 0) }

  return (
    <div
      ref={rootRef}
      onKeyDown={(e) => {
        if (mode !== 'tour') return
        if (e.key === 'Escape') skip()
        else if (e.key === 'ArrowRight') go(step + 1)
        else if (e.key === 'ArrowLeft') go(step - 1)
      }}
      className={`relative h-[480px] overflow-hidden rounded-xl border border-gray-800 bg-gray-900 select-none ${className ?? ''}`}
    >
      <div className="flex h-full">
        <aside className="flex w-12 shrink-0 flex-col gap-1 border-r border-gray-800 bg-gray-800/40 p-2 sm:w-48">
          <div className="mb-2 flex items-center gap-2 px-1 py-1">
            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-gray-100 text-[11px] font-medium text-gray-900">N</span>
            <span className="hidden text-[13px] font-medium text-gray-100 sm:inline">Northwind</span>
          </div>
          <button type="button" data-target="project" className="mb-2 flex items-center justify-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900 px-2 py-1.5 text-[13px] text-gray-300 sm:justify-start">
            <svg className="size-3.5 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M8 3v10M3 8h10" />
            </svg>
            <span className="hidden sm:inline">New project</span>
          </button>
          <div className="flex items-center gap-2 rounded-md bg-gray-700/60 px-2 py-1.5">
            <span className="size-3.5 shrink-0 rounded bg-gray-400" />
            <span className="hidden h-2 w-14 rounded bg-gray-400 sm:block" />
          </div>
          {[16, 10].map((w) => (
            <div key={w} className="flex items-center gap-2 px-2 py-1.5">
              <span className="size-3.5 shrink-0 rounded bg-gray-600" />
              <span className={`hidden h-2 rounded bg-gray-700 sm:block ${w === 16 ? 'w-16' : 'w-10'}`} />
            </div>
          ))}
          <div data-target="integrations" className="flex items-center gap-2 rounded-md px-2 py-1.5">
            <span className="size-3.5 shrink-0 rounded bg-gray-600" />
            <span className="hidden text-[13px] text-gray-400 sm:inline">Integrations</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1.5">
            <span className="size-3.5 shrink-0 rounded bg-gray-600" />
            <span className="hidden h-2 w-12 rounded bg-gray-700 sm:block" />
          </div>
          <div className="mt-auto flex items-center gap-2 px-1 py-1">
            <span className="size-6 shrink-0 rounded-full bg-gray-600" />
            <span className="hidden h-2 w-20 rounded bg-gray-700 sm:block" />
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-gray-800 px-3">
            <span className="hidden h-2 w-24 rounded bg-gray-700 sm:block" />
            <div data-target="search" className="flex h-8 items-center gap-2 rounded-lg border border-gray-800 bg-gray-900 px-2 text-[13px] text-gray-500 sm:ml-4 sm:w-56">
              <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
              <span className="hidden flex-1 sm:inline">Search</span>
              <kbd className="hidden rounded border border-gray-800 px-1 font-mono text-[11px] text-gray-400 sm:inline">⌘K</kbd>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button type="button" data-target="invite" className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-[13px] font-medium text-gray-900">
                Invite
              </button>
              <span className="size-7 rounded-full bg-gray-700" />
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-4">
            <div className="h-3 w-32 rounded bg-gray-700" />
            <div data-target="metrics" className="grid grid-cols-3 gap-2 sm:gap-3">
              {['w-14', 'w-10', 'w-16'].map((w) => (
                <div key={w} className="space-y-2 rounded-lg border border-gray-800 p-2.5 sm:p-3">
                  <div className="h-2 w-10 rounded bg-gray-700" />
                  <div className={`h-4 rounded bg-gray-600 ${w}`} />
                </div>
              ))}
            </div>
            <div className="flex flex-1 items-end gap-2 rounded-lg border border-gray-800 p-3">
              {BAR_HEIGHTS.map((h, n) => (
                <div key={n} className="flex-1 rounded-sm bg-gray-800" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded bg-gray-800" />
              <div className="h-2.5 w-4/5 rounded bg-gray-800" />
            </div>
          </div>
        </div>
      </div>

      <svg className="pointer-events-none absolute inset-0 size-full transition-opacity duration-200" style={{ opacity: mode === 'closed' ? 0 : 1 }} aria-hidden="true">
        <defs>
          <mask id="onboarding-tour-mask">
            <rect width="100%" height="100%" fill="white" />
            <rect {...boxAttrs} rx="10" fill="black" />
          </mask>
        </defs>
        <rect width="100%" height="100%" className="fill-black/60" mask="url(#onboarding-tour-mask)" />
        <rect {...boxAttrs} rx="10" fill="none" className="stroke-blue-500" strokeWidth="2" />
      </svg>

      {mode === 'tour' && (
        <div
          ref={calloutRef}
          role="dialog"
          aria-labelledby="onboarding-tour-title"
          style={{ left: pos.left, top: pos.top }}
          className="absolute z-10 w-72 max-w-[calc(100%-16px)] rounded-xl border border-gray-800 bg-gray-900 p-4 shadow-none transition-[left,top,opacity] duration-300 ease-out"
        >
          <div className="flex items-center justify-between">
            <span aria-live="polite" className="text-xs text-gray-400 tabular-nums">
              Step {step + 1} of {steps.length}
            </span>
            <div className="flex gap-1">
              {steps.map((s, n) => (
                <span key={s.target} className={`h-1 rounded-full transition-all ${n === step ? 'w-4 bg-blue-500' : 'w-1 bg-gray-600'}`} />
              ))}
            </div>
          </div>
          <h3 id="onboarding-tour-title" className="mt-2 text-sm font-medium text-gray-100">
            {current.title}
          </h3>
          <p className="mt-1 text-[13px] text-gray-400">{current.body}</p>
          <div className="mt-4 flex items-center justify-between">
            <button type="button" onClick={skip} className="rounded-md px-1 text-[13px] text-gray-400 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
              Skip tour
            </button>
            <div className="flex gap-2">
              <button type="button" disabled={step === 0} onClick={() => go(step - 1)} className={`rounded-lg border border-gray-800 px-2.5 py-1 text-[13px] font-medium text-gray-300 hover:bg-gray-800/40 disabled:opacity-40 ${focusRing}`}>
                Back
              </button>
              <button type="button" onClick={() => go(step + 1)} className={`rounded-lg bg-blue-500 px-2.5 py-1 text-[13px] font-medium text-white hover:bg-blue-400 ${focusRing}`}>
                {step === steps.length - 1 ? 'Finish' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 'done' && (
        <div className="absolute inset-0 z-10 grid place-items-center p-4">
          <div role="dialog" aria-labelledby="onboarding-tour-done" className="w-80 max-w-full rounded-xl border border-gray-800 bg-gray-900 p-5 shadow-none">
            <span className="grid size-8 place-items-center rounded-full bg-green-500/10 text-green-400">
              <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
            </span>
            <h3 id="onboarding-tour-done" className="mt-3 text-sm font-medium text-gray-100">
              You&apos;re set
            </h3>
            <p className="mt-1 text-[13px] text-gray-400">Northwind is ready for your team. You can replay this tour from Help.</p>
            <ul className="mt-4 space-y-2 border-t border-gray-800 pt-4">
              {steps.map((s, n) => (
                <li key={s.target} className={`flex items-center gap-2 text-[13px] ${seen.has(n) ? 'text-gray-300' : 'text-gray-500'}`}>
                  <span className={`grid size-4 place-items-center rounded-full ${seen.has(n) ? 'bg-green-400 text-white' : 'border border-gray-700'}`}>
                    {seen.has(n) && (
                      <svg className="size-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    )}
                  </span>
                  {s.title}
                </li>
              ))}
            </ul>
            <button type="button" autoFocus onClick={() => setMode('closed')} className={`mt-5 w-full rounded-lg bg-blue-500 py-1.5 text-[13px] font-medium text-white hover:bg-blue-400 ${focusRing}`}>
              Start building
            </button>
          </div>
        </div>
      )}

      {mode === 'closed' && (
        <button
          type="button"
          aria-expanded={false}
          onClick={reopen}
          className={`absolute right-3 bottom-3 z-10 flex items-center gap-2 rounded-full border border-gray-800 bg-gray-900 py-1.5 pr-3 pl-2 text-[13px] font-medium text-gray-100 shadow-none hover:bg-gray-800/40 ${focusRing}`}
        >
          <svg className="size-5 -rotate-90" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8" fill="none" className="stroke-gray-800" strokeWidth="2.5" />
            <circle cx="10" cy="10" r="8" fill="none" className="stroke-blue-500" strokeWidth="2.5" strokeDasharray="50.27" strokeDashoffset={((50.27 * left) / steps.length).toFixed(2)} strokeLinecap="round" />
          </svg>
          {left ? `Finish setup · ${left} left` : 'Replay tour'}
        </button>
      )}
    </div>
  )
}
