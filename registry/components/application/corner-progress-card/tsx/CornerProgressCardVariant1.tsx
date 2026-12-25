'use client'

/*
 * Corner progress card: scroll progress is drawn as a line that travels around the card's rounded border.
 * The path is rebuilt from the card's measured size and radius, so corners stay true at any width, and a
 * small head marks where the line has reached. Scroll-linked only; nothing animates on its own.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

export type CornerProgressSection = { heading: string; body: string }

export type CornerProgressCardVariant1Props = {
  kicker?: string
  title?: string
  /** Opening paragraph above the sections. */
  intro?: string
  sections?: CornerProgressSection[]
  /** Highlighted note after the last section. */
  takeaway?: string
  /** Replaces intro, sections and takeaway with your own scrollable content. */
  children?: ReactNode
  /** Whole minutes the content takes to read; drives the "min left" line. */
  readMinutes?: number
  /** 0..1 scroll position to open at. The preview uses it so the line is already on its way round. */
  initialProgress?: number
  nextLabel?: string
  nextHref?: string
  /** Called with 0..1 as the reader scrolls. */
  onProgress?: (progress: number) => void
  className?: string
}

export const DEFAULT_SECTIONS: CornerProgressSection[] = [
  { heading: '1. Page on symptoms, not causes', body: 'A full disk is a cause. Checkout failing is a symptom. Wake people for the second one. Causes belong on a dashboard someone reads with coffee, and most of them resolve before anyone would have noticed.' },
  { heading: '2. Every alert names its first step', body: 'If the alert cannot say what to check first, it is not ready to page a human. One line is enough: the graph to open, the command to run, or the person who owns the service.' },
  { heading: '3. Hand over in writing', body: 'Ten minutes every Monday. What fired, what is still wobbly, what you would watch. The incoming engineer reads it before their shift, not during their first incident.' },
  { heading: '4. Delete one alert a week', body: 'Alerts only ever get added. Make removal a ritual. Anything that fired and needed no action goes on the list, and the noisiest one on the list is gone by Friday.' },
  { heading: '5. Give the night back', body: 'Paged after midnight means a late start the next day, no questions and no ticket. People who know the sleep comes back answer faster and think more clearly when they do.' },
  { heading: '6. Review the quiet weeks too', body: 'A week with no pages is data. Ask what made it quiet and whether it was luck. The answer is usually one unglamorous fix that deserves to be copied to three other services.' },
]

export function CornerProgressCardVariant1({
  kicker = 'Field guide · 4 min read',
  title = 'A calm on-call rotation, in six habits',
  intro = 'Most on-call pain is not the 3 AM page. It is the week of bracing for it. These six habits come from two years of running a twelve-person rotation where the median engineer now gets paged less than once a shift.',
  sections = DEFAULT_SECTIONS,
  takeaway = 'Start with habit four. It costs nothing, and the first deleted alert is the one your team will thank you for.',
  children,
  readMinutes = 4,
  initialProgress = 0,
  nextLabel = 'Next guide',
  nextHref = '#',
  onProgress,
  className = '',
}: CornerProgressCardVariant1Props) {
  const cardReference = useRef<HTMLElement>(null)
  const scrollerReference = useRef<HTMLDivElement>(null)
  const lineReference = useRef<SVGPathElement>(null)
  const headReference = useRef<SVGCircleElement>(null)
  const progressCallback = useRef(onProgress)
  const [percent, setPercent] = useState(Math.round(initialProgress * 100))

  useEffect(() => {
    progressCallback.current = onProgress
  }, [onProgress])

  useEffect(() => {
    const card = cardReference.current
    const scroller = scrollerReference.current
    const line = lineReference.current
    const head = headReference.current
    if (!card || !scroller || !line || !head) {
      return undefined
    }
    let length = 0
    let frame = 0

    const update = () => {
      frame = 0
      const range = scroller.scrollHeight - scroller.clientHeight
      const progress = range > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / range)) : 1
      line.setAttribute('stroke-dashoffset', String(100 - progress * 100))
      line.style.opacity = progress < 0.003 ? '0' : '1'
      // The head rides the end of the line and tucks away once the loop closes
      const point = line.getPointAtLength(length * progress)
      head.setAttribute('cx', String(point.x))
      head.setAttribute('cy', String(point.y))
      head.style.opacity = progress < 0.003 || progress > 0.997 ? '0' : '1'
      setPercent(Math.round(progress * 100))
      progressCallback.current?.(progress)
    }

    // Clockwise from the top centre, along the middle of the 1px border
    const trace = () => {
      const inset = 0.5
      const width = card.offsetWidth - inset * 2
      const height = card.offsetHeight - inset * 2
      const radius = Math.max(0, parseFloat(getComputedStyle(card).borderTopLeftRadius) - inset)
      const left = inset
      const top = inset
      const right = left + width
      const bottom = top + height
      const arc = `A${radius} ${radius} 0 0 1 `
      line.setAttribute(
        'd',
        [
          `M${left + width / 2} ${top}`,
          `H${right - radius}`,
          `${arc}${right} ${top + radius}`,
          `V${bottom - radius}`,
          `${arc}${right - radius} ${bottom}`,
          `H${left + radius}`,
          `${arc}${left} ${bottom - radius}`,
          `V${top + radius}`,
          `${arc}${left + radius} ${top}`,
          `H${left + width / 2}`,
        ].join(' '),
      )
      length = line.getTotalLength()
      update()
    }

    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(update)
      }
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    const resizeObserver = new ResizeObserver(trace)
    resizeObserver.observe(card)
    scroller.scrollTop = (scroller.scrollHeight - scroller.clientHeight) * initialProgress
    trace()

    return () => {
      cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', onScroll)
      resizeObserver.disconnect()
    }
  }, [initialProgress])

  const isDone = percent === 100
  const minutesLeft = Math.ceil(readMinutes * (1 - percent / 100))
  const remaining = isDone ? 'You have read it all' : minutesLeft <= 1 ? 'Under a minute left' : `About ${minutesLeft} min left`

  return (
    <div className={`relative ${className}`}>
      <article
        ref={cardReference}
        className="flex h-[540px] flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
      >
        <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div>
            <p className="text-[13px] font-medium text-violet-700 dark:text-violet-300">{kicker}</p>
            <h2 className="mt-1.5 text-xl leading-snug font-semibold tracking-tight text-gray-950 dark:text-white">{title}</h2>
          </div>
          <p
            role="progressbar"
            aria-label="Reading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-0.5 inline-flex h-7 min-w-14 shrink-0 items-center justify-center gap-1 rounded-full bg-violet-50 px-2.5 text-[13px] font-semibold text-violet-800 tabular-nums dark:bg-violet-400/10 dark:text-violet-200"
          >
            {isDone ? (
              <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
            ) : null}
            <span>{isDone ? 'Done' : `${percent}%`}</span>
          </p>
        </header>

        {/* Focusable so arrow keys, Page Down and Space scroll it; the border line stands in for the scrollbar */}
        <div
          ref={scrollerReference}
          tabIndex={0}
          role="region"
          aria-label={`Article: ${title}`}
          className="min-h-0 flex-1 overflow-y-auto border-t border-gray-100 px-6 pt-5 pb-6 text-[15px] leading-7 text-gray-700 [scrollbar-width:none] focus-visible:outline-none dark:border-gray-800 dark:text-gray-300 [&::-webkit-scrollbar]:hidden"
        >
          {children ?? (
            <>
              <p>{intro}</p>
              {sections.map((section) => (
                <div key={section.heading}>
                  <h3 className="mt-6 text-base font-semibold text-gray-950 dark:text-white">{section.heading}</h3>
                  <p className="mt-1.5">{section.body}</p>
                </div>
              ))}
              {takeaway ? (
                <p className="mt-6 rounded-2xl bg-violet-50 px-4 py-3 text-sm leading-6 text-violet-900 dark:bg-violet-400/10 dark:text-violet-100">{takeaway}</p>
              ) : null}
            </>
          )}
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <p className="text-[13px] text-gray-600 tabular-nums dark:text-gray-400">{remaining}</p>
          <a
            href={nextHref}
            className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-gray-950 px-4 text-[13px] font-semibold text-white focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:bg-white dark:text-gray-950 dark:focus-visible:ring-offset-gray-900"
          >
            {nextLabel}
            <svg className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3.5 8h9M8.5 4l4 4-4 4" />
            </svg>
          </a>
        </footer>
      </article>

      {/* Progress line: one path around the card's border, starting at the top centre and wrapping each corner */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-violet-600 dark:text-violet-400" fill="none">
        <path
          ref={lineReference}
          pathLength={100}
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="100 100"
          strokeDashoffset="100"
          style={{ opacity: 0 }}
          className="dark:drop-shadow-[0_0_6px_rgb(167_139_250/0.7)]"
        />
        <circle ref={headReference} r="4.5" fill="currentColor" strokeWidth="2" style={{ opacity: 0 }} className="stroke-white dark:stroke-gray-900" />
      </svg>
    </div>
  )
}
