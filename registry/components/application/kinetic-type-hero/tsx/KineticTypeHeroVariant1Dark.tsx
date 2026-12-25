import { useCallback, useEffect, useId, useRef, type CSSProperties } from 'react'

export type KineticTypeHeroLink = { label: string; href?: string; meta?: string }

export type KineticTypeHeroVariant1DarkProps = {
  eyebrow?: string
  /** Small slate label in the top corner, like a scene marker. */
  scene?: string
  /** Headline, one string per line. Each word animates in on its own. */
  headline?: string[]
  /** Milliseconds at which each word starts, in reading order. Uneven gaps give the line its rhythm. */
  beats?: number[]
  subheadline?: string
  primaryAction?: KineticTypeHeroLink
  secondaryAction?: KineticTypeHeroLink
  /** Five mesh colours (any CSS colour): top right, bottom right, bottom left, top left, centre. */
  colors?: [string, string, string, string, string]
  /** Replay when the hero scrolls back into view after leaving it completely. */
  replayOnReenter?: boolean
  className?: string
}

const DEFAULT_HEADLINE = ['Every word', 'lands on its', 'own beat.']
const DEFAULT_BEATS = [300, 430, 820, 930, 1040, 1480, 1860]
const DEFAULT_COLORS: KineticTypeHeroVariant1DarkProps['colors'] = ['#7c3aedb8', '#9333ea80', '#4338caa6', '#312e81cc', '#a78bfa40']

const BLOBS = [
  { place: 'top-[-30%] right-[-12%] size-[78%]', drift: 'kth-drift-a', time: '19s' },
  { place: 'right-[8%] bottom-[-38%] size-[70%]', drift: 'kth-drift-c', time: '23s' },
  { place: 'bottom-[-36%] left-[-18%] size-[72%]', drift: 'kth-drift-b', time: '27s' },
  { place: 'top-[-20%] left-[18%] size-[52%]', drift: 'kth-drift-b', time: '17s' },
  { place: 'top-[14%] right-[14%] size-[52%]', drift: 'kth-drift-a', time: '31s' },
]

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E\")"

// Mesh: five soft colour fields drifting on long, out-of-phase loops (transform only).
// Type: each word is a fixed-width box (set in play()) so the tracking change never reflows the line.
const CSS = `
.kth-blob{position:absolute;border-radius:50%;background:radial-gradient(closest-side,var(--c),transparent);animation:var(--drift) var(--t) ease-in-out infinite alternate;will-change:transform}
@keyframes kth-drift-a{to{transform:translate3d(-22%,18%,0) scale(1.18)}}
@keyframes kth-drift-b{to{transform:translate3d(26%,-14%,0) scale(.86)}}
@keyframes kth-drift-c{to{transform:translate3d(-16%,-24%,0) scale(1.12) rotate(24deg)}}
.kth-word{display:inline-block;white-space:nowrap}
.kth-word>span{display:inline-block}
.kth[data-play='pending'] :is(.kth-word>span,.kth-rise,.kth-mesh){opacity:0}
.kth[data-play='run'] .kth-word>span{animation:kth-word 1100ms cubic-bezier(.16,.84,.24,1) var(--d,0ms) both}
.kth[data-play='run'] .kth-rise{animation:kth-rise 900ms cubic-bezier(.16,.84,.24,1) var(--d,0ms) both}
.kth[data-play='run'] .kth-mesh{animation:kth-mesh 2400ms ease-out both}
@keyframes kth-word{from{opacity:0;filter:blur(.22em);transform:translate3d(0,.42em,0);letter-spacing:.06em}55%{opacity:1}}
@keyframes kth-rise{from{opacity:0;filter:blur(6px);transform:translate3d(0,14px,0)}}
@keyframes kth-mesh{from{opacity:0;transform:scale(1.18)}}
@media (prefers-reduced-motion:reduce){.kth-blob,.kth[data-play] :is(.kth-word>span,.kth-rise,.kth-mesh){animation:none;opacity:1}}
`

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
const two = (n: number) => String(n).padStart(2, '0')
/** Film-style timecode at 24 fps. */
const timecode = (ms: number) => `00:00:${two(Math.floor(ms / 1000))}:${two(Math.floor(((ms % 1000) / 1000) * 24))}`

/**
 * Copy-and-own Tailwind component. A hero that plays like a title sequence: the headline arrives
 * word by word (blur, rise and tracking settling in) over a slowly drifting mesh gradient, then
 * the subheadline and actions follow. A running timecode, a Replay button and replay on re-entry
 * are built in; Reduce Motion shows the finished frame over a still mesh.
 */
export function KineticTypeHeroVariant1Dark({
  eyebrow = 'New: scene timing',
  scene = 'SC 01 / Title',
  headline = DEFAULT_HEADLINE,
  beats = DEFAULT_BEATS,
  subheadline = 'Write the line, pick a rhythm, and ship a title sequence your launch deserves. No timeline, no keyframes.',
  primaryAction = { label: 'Start a sequence' },
  secondaryAction = { label: 'Watch the reel', meta: '0:42' },
  colors = DEFAULT_COLORS,
  replayOnReenter = true,
  className,
}: KineticTypeHeroVariant1DarkProps) {
  const titleId = useId()
  const rootRef = useRef<HTMLElement>(null)
  const clockRef = useRef<HTMLParagraphElement>(null)
  const timers = useRef({ raf: 0, done: 0 })

  const lines = headline.map((line) => line.split(' '))
  const count = lines.flat().length
  // Words without a beat of their own follow the last one at an even 130 ms.
  const beatAt = (i: number) => beats[i] ?? (beats[beats.length - 1] ?? 300) + (i - beats.length + 1) * 130
  const subAt = beatAt(count - 1) + 640
  const length = subAt + 180 + 920 // ms from the first frame to the last element settling

  const play = useCallback(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const words = Array.from(root.querySelectorAll<HTMLElement>('.kth-word'))
    window.clearTimeout(timers.current.done)
    cancelAnimationFrame(timers.current.raf)
    root.removeAttribute('data-play')
    // Lock every word to its settled width, then restart the keyframes.
    words.forEach((w) => (w.style.width = ''))
    words.forEach((w) => (w.style.width = `${w.getBoundingClientRect().width}px`))
    void root.offsetWidth
    root.setAttribute('data-play', 'run')
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(now - start, length)
      if (clockRef.current) clockRef.current.textContent = timecode(t)
      timers.current.raf = t < length ? requestAnimationFrame(tick) : 0
    }
    timers.current.raf = requestAnimationFrame(tick)
    timers.current.done = window.setTimeout(() => words.forEach((w) => (w.style.width = '')), length)
  }, [length])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    // Hold the blank first frame until the webfont is in, so widths are measured on the real glyphs.
    let opened = false
    const open = () => {
      if (opened) return
      opened = true
      play()
    }
    const fallback = window.setTimeout(open, 1200)
    document.fonts?.ready.then(open)

    let away = false
    const observer = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1].isIntersecting
      if (visible && away && replayOnReenter) play()
      away = !visible
    })
    observer.observe(root)
    const pending = timers.current
    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
      window.clearTimeout(pending.done)
      cancelAnimationFrame(pending.raf)
    }
  }, [play, replayOnReenter])

  let word = 0
  return (
    <section
      ref={rootRef}
      data-play="pending"
      className={`kth relative isolate mx-auto flex min-h-[600px] max-w-7xl flex-col overflow-hidden rounded-3xl bg-gray-950 p-6 ring-1 ring-white/10 sm:min-h-[660px] sm:p-10 lg:p-14 ${className ?? ''}`}
      aria-labelledby={titleId}
    >
      <style>{CSS}</style>
      <div className="kth-mesh absolute inset-0 -z-10" aria-hidden="true">
        {BLOBS.map((blob, i) => (
          <span
            key={blob.place}
            className={`kth-blob ${blob.place}`}
            style={{ '--c': colors?.[i], '--drift': blob.drift, '--t': blob.time } as CSSProperties}
          />
        ))}
        <span className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      </div>

      <div className="kth-rise flex items-center justify-between gap-4" style={delay(150)}>
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pr-3 pl-2.5 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-violet-400" aria-hidden="true" />
          {eyebrow}
        </p>
        <p className="font-mono text-xs text-gray-400" aria-hidden="true">
          {scene}
        </p>
      </div>

      <div className="mt-auto pt-16">
        <h1
          id={titleId}
          className="text-[clamp(2.75rem,9.2vw,7.5rem)] leading-[0.94] font-medium tracking-[-0.035em] text-white"
          aria-label={headline.join(' ')}
        >
          {lines.map((line, l) => (
            <span key={l} className="block" aria-hidden="true">
              {line.map((text, w) => {
                const i = word++
                // A full stop that closes the headline takes the accent colour.
                const stop = i === count - 1 && text.endsWith('.')
                return (
                  <span key={i}>
                    {w > 0 ? ' ' : null}
                    <span className="kth-word" style={delay(beatAt(i))}>
                      <span>
                        {stop ? text.slice(0, -1) : text}
                        {stop ? <span className="text-violet-400">.</span> : null}
                      </span>
                    </span>
                  </span>
                )
              })}
            </span>
          ))}
        </h1>
        <p className="kth-rise mt-6 max-w-md text-base/7 text-gray-300 sm:text-lg/8" style={delay(subAt)}>
          {subheadline}
        </p>
        <div className="kth-rise mt-7 flex flex-wrap items-center gap-x-6 gap-y-3" style={delay(subAt + 180)}>
          <a
            href={primaryAction.href ?? '#'}
            className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-medium text-gray-950 hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none"
          >
            {primaryAction.label}
          </a>
          <a
            href={secondaryAction.href ?? '#'}
            className="group inline-flex h-11 items-center gap-2 rounded-full text-sm font-medium text-white focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 transition group-hover:bg-white/20">
              <svg className="size-2.5" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <path d="M3 1.8v8.4a.6.6 0 0 0 .9.5l6.6-4.2a.6.6 0 0 0 0-1L3.9 1.3a.6.6 0 0 0-.9.5Z" />
              </svg>
            </span>
            {secondaryAction.label}
            {secondaryAction.meta ? <span className="font-mono text-xs font-normal text-gray-400 tabular-nums">{secondaryAction.meta}</span> : null}
          </a>
        </div>
      </div>

      <div className="kth-rise mt-10 flex items-center justify-between gap-4 border-t border-white/10 pt-4" style={delay(150)}>
        <p ref={clockRef} className="font-mono text-xs text-gray-400 tabular-nums" aria-hidden="true">
          {timecode(length)}
        </p>
        <button
          type="button"
          onClick={play}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-sm hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none motion-reduce:hidden"
        >
          <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77" />
            <path d="M2.75 2.5v2.75H5.5" />
          </svg>
          Replay
        </button>
      </div>
    </section>
  )
}
