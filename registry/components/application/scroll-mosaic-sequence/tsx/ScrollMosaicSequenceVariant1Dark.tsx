import { useEffect, useRef, useState, type ReactNode } from 'react'

export type ScrollMosaicStep = { label: string; title: ReactNode; body: string }
export type ScrollMosaicAction = { label: string; href?: string }

export type ScrollMosaicSequenceVariant1DarkProps = {
  /** The last step is the closing headline; it is the one that gets the actions. */
  steps?: ScrollMosaicStep[]
  primaryAction?: ScrollMosaicAction
  secondaryAction?: ScrollMosaicAction
  /** Number of frames in the image sequence. */
  frameCount?: number
  /** URL of frame `index` (1-based). Square images with a transparent background work on both themes. */
  frameSrc?: (index: number) => string
  /** Share of the scroll (0 to 1) at which the last frame is reached; the rest holds it under the closing step. */
  hold?: number
  /**
   * false (default): the section is its own fixed-height scroller, so it works inside cards, modals and iframes.
   * true: the section is four viewports tall and scrubs with the page scroll, for a full-width landing page.
   */
  pageScroll?: boolean
  className?: string
}

const DEFAULT_STEPS: ScrollMosaicStep[] = [
  { label: 'Loose parts', title: 'Start with pieces.', body: 'Buttons, tables, charts, toasts. Each one is useful on its own, and none of them are related yet.' },
  { label: 'Shared rules', title: 'Give them one grid.', body: 'The same spacing, radius and type scale pull every piece toward the same shape.' },
  { label: 'Tight fit', title: 'Watch the gaps close.', body: 'Glass sits flush against chrome, and nothing needs a wrapper to make it fit.' },
  {
    label: 'One system',
    title: (
      <>
        Many small pieces.
        <br />
        One system.
      </>
    ),
    body: 'Every component is cut to the same grid, so whatever you add next already belongs.',
  },
]

const defaultFrameSrc = (index: number) => `/examples/application/scroll-mosaic-sequence/frames/${String(index).padStart(4, '0')}.webp`
const FADE = 0.04 // share of the scroll a step takes to fade out, then the next takes to fade in
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const two = (n: number) => String(n).padStart(2, '0')

/**
 * Copy-and-own Tailwind component. A sticky stage that scrubs a pre-rendered image sequence on a
 * canvas as you scroll, while short copy steps fade through beside it and end on a headline with
 * actions. Frames preload in the background and the nearest loaded one is drawn, once per
 * animation frame. Without JavaScript or under Reduce Motion it is a plain stacked section that
 * shows the last frame.
 */
export function ScrollMosaicSequenceVariant1Dark({
  steps = DEFAULT_STEPS,
  primaryAction = { label: 'Browse the components' },
  secondaryAction = { label: 'Read the docs' },
  frameCount = 60,
  frameSrc = defaultFrameSrc,
  hold = 0.86,
  pageScroll = false,
  className,
}: ScrollMosaicSequenceVariant1DarkProps) {
  const rootRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)
  const last = steps.length - 1

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!root || !canvas || !ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const images: (HTMLImageElement | undefined)[] = []
    const ready = new Set<number>()
    const stepEls = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'))
    const bars = Array.from(root.querySelectorAll<HTMLElement>('[data-bar]'))
    const count = root.querySelector('[data-count]')
    const frameLabel = root.querySelector('[data-frame]')
    const hint = root.querySelector<HTMLElement>('[data-hint]')
    let drawn = -1
    let queued = 0
    let progress = 0
    let alive = true

    const schedule = () => {
      if (alive && !queued) queued = requestAnimationFrame(render)
    }
    const load = (i: number) => {
      if (images[i]) return
      const img = new Image()
      img.onload = () => {
        ready.add(i)
        schedule()
      }
      img.src = frameSrc(i + 1)
      images[i] = img
    }
    // The wanted frame, or the closest one that has finished loading.
    const nearest = (want: number) => {
      for (let d = 0; d < frameCount; d++) {
        if (ready.has(want - d)) return want - d
        if (ready.has(want + d)) return want + d
      }
      return -1
    }
    const size = () => {
      const px = Math.min(900, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2)))
      if (px && canvas.width !== px) {
        canvas.width = canvas.height = px
        drawn = -1
      }
    }
    function render() {
      queued = 0
      const want = reduced ? frameCount - 1 : Math.min(frameCount - 1, Math.round((progress / hold) * (frameCount - 1)))
      const i = nearest(want)
      const image = images[i]
      if (image && i !== drawn) {
        ctx!.clearRect(0, 0, canvas!.width, canvas!.height)
        ctx!.drawImage(image, 0, 0, canvas!.width, canvas!.height)
        drawn = i
      }
      if (reduced) return
      const active = Math.min(last, Math.floor((progress / hold) * last + 0.0001))
      stepEls.forEach((step, n) => {
        const a = (n / last) * hold
        const b = n === last ? 1 : ((n + 1) / last) * hold
        const enter = n === 0 ? 1 : clamp((progress - a) / FADE)
        const leave = n === last ? 0 : clamp((progress - b + FADE) / FADE)
        step.style.opacity = String(enter - leave)
        step.style.transform = `translate3d(0,${((1 - enter) * 16 - leave * 16).toFixed(1)}px,0)`
        step.style.pointerEvents = n === active ? '' : 'none'
        if (bars[n]) bars[n].style.scale = `${clamp((progress - a) / (b - a))} 1`
      })
      if (count) count.textContent = `${two(active + 1)} / ${two(steps.length)}`
      if (frameLabel) frameLabel.textContent = `frame ${two(Math.max(drawn, 0) + 1)} / ${frameCount}`
      if (hint) hint.style.opacity = progress > 0.02 ? '0' : '1'
    }
    const measure = () => {
      if (pageScroll) {
        const rect = root.getBoundingClientRect()
        const max = rect.height - window.innerHeight
        progress = max > 0 ? clamp(-rect.top / max) : 0
      } else {
        const max = root.scrollHeight - root.clientHeight
        progress = max > 0 ? clamp(root.scrollTop / max) : 0
      }
      schedule()
    }

    if (reduced) {
      // Reduce Motion: no scrubbing. Stacked copy, the finished frame, one image request.
      size()
      load(frameCount - 1)
      return () => {
        alive = false
        cancelAnimationFrame(queued)
      }
    }

    setLive(true)
    load(0)
    for (let i = 1; i < frameCount; i++) load(i)
    const onResize = () => {
      size()
      measure()
    }
    // Tabbing to a link in the closing step brings the sequence to its end so the link is on screen.
    const onFocus = (e: FocusEvent) => {
      if (!(e.target instanceof HTMLElement) || !e.target.closest('[data-step-end]')) return
      if (pageScroll) window.scrollTo({ top: window.scrollY + root.getBoundingClientRect().bottom - window.innerHeight })
      else root.scrollTop = root.scrollHeight
    }
    const scroller: HTMLElement | Window = pageScroll ? window : root
    scroller.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', onResize)
    root.addEventListener('focusin', onFocus)
    // The live layout lands on the next paint; measure again once it has.
    const first = requestAnimationFrame(onResize)
    return () => {
      alive = false
      cancelAnimationFrame(first)
      cancelAnimationFrame(queued)
      scroller.removeEventListener('scroll', measure)
      window.removeEventListener('resize', onResize)
      root.removeEventListener('focusin', onFocus)
    }
  }, [frameCount, frameSrc, hold, last, pageScroll, steps.length])

  const stage = pageScroll ? 'group-data-[live]:h-svh' : 'group-data-[live]:h-[600px] sm:group-data-[live]:h-[640px]'
  return (
    <section
      ref={rootRef}
      data-live={live ? '' : undefined}
      tabIndex={pageScroll ? undefined : 0}
      className={`group relative border-white/10 bg-gray-900 ${
        pageScroll
          ? 'border-y'
          : 'mx-auto max-w-6xl [scrollbar-width:none] rounded-3xl border focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none data-[live]:h-[600px] data-[live]:overflow-y-auto sm:data-[live]:h-[640px] [&::-webkit-scrollbar]:hidden'
      } ${className ?? ''}`}
      aria-label="Many small pieces, one system"
    >
      <div className={pageScroll ? 'group-data-[live]:h-[400svh]' : 'group-data-[live]:h-[400%]'}>
        <div
          className={`mx-auto flex max-w-6xl flex-col gap-2 p-6 group-data-[live]:sticky group-data-[live]:top-0 sm:p-10 lg:flex-row lg:items-center lg:gap-10 lg:p-14 ${stage}`}
        >
          <div className="relative mx-auto aspect-square w-full max-w-[240px] shrink-0 lg:order-2 lg:max-w-[500px]" aria-hidden="true">
            <span className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(129_140_248/0.22),transparent)]" />
            <canvas ref={canvasRef} width={900} height={900} className="relative size-full [mask-image:radial-gradient(closest-side,#000_84%,transparent)]" />
          </div>

          <div className="relative min-w-0 flex-1 group-data-[live]:min-h-0 lg:group-data-[live]:h-72 lg:group-data-[live]:w-1/2 lg:group-data-[live]:flex-none">
            {steps.map((step, n) => (
              <article
                key={step.label}
                data-step
                data-step-end={n === last ? '' : undefined}
                className="flex flex-col justify-center py-5 group-data-[live]:absolute group-data-[live]:inset-0 group-data-[live]:py-0"
              >
                <p className="font-mono text-xs text-gray-400">
                  {two(n + 1)} / {step.label}
                </p>
                <h3 className="mt-3 text-3xl font-medium tracking-tight text-white lg:text-5xl">{step.title}</h3>
                <p className="mt-3 max-w-sm text-sm/6 text-gray-400 lg:text-base/7">{step.body}</p>
                {n === last ? (
                  <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-6">
                    <a
                      href={primaryAction.href ?? '#'}
                      className="inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-medium text-gray-950 hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                    >
                      {primaryAction.label}
                    </a>
                    <a
                      href={secondaryAction.href ?? '#'}
                      className="rounded text-sm font-medium text-white underline decoration-gray-500 underline-offset-4 hover:decoration-white focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                    >
                      {secondaryAction.label}
                    </a>
                  </p>
                ) : null}
              </article>
            ))}
          </div>

          <div className="mt-auto hidden items-center justify-between gap-4 group-data-[live]:flex lg:absolute lg:inset-x-14 lg:bottom-10" aria-hidden="true">
            <p className="flex items-center gap-3 font-mono text-xs text-gray-400 tabular-nums">
              <span data-count className="whitespace-nowrap">
                01 / {two(steps.length)}
              </span>
              <span className="flex gap-1">
                {steps.map((step) => (
                  <span key={step.label} className="h-0.5 w-6 overflow-hidden rounded-full bg-gray-700">
                    <span data-bar className="block size-full origin-left scale-x-0 bg-white" />
                  </span>
                ))}
              </span>
              <span data-hint className="transition-opacity duration-300">
                Scroll
              </span>
            </p>
            <p data-frame className="hidden font-mono text-xs whitespace-nowrap text-gray-400 tabular-nums sm:block">
              frame 01 / {frameCount}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
