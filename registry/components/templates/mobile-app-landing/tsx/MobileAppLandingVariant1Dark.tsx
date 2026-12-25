import { useEffect, useRef, useState } from 'react'
import type { HTMLAttributes } from 'react'

export type LoopHabit = {
  name: string
  streak: number
  tone: 'sky' | 'amber' | 'emerald' | 'violet' | 'rose'
  icon: 'drop' | 'book' | 'walk' | 'clock' | 'stretch'
}
export type LoopTestimonial = {
  quote: string
  name: string
  detail: string
  stars?: number
  source?: string
}
export type LoopFaq = { q: string; a: string }
export type LoopPress = { name: string; className: string }

export type MobileAppLandingVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  brandName?: string
  headline?: string
  subhead?: string
  priceMonthly?: string
  priceYearly?: string
  rating?: string
  ratingCount?: string
  /** Streak counts include today for habits listed in initiallyChecked. */
  habits?: LoopHabit[]
  /** Which habits start checked in the hero phone; the scripted demo checks the rest. */
  initiallyChecked?: boolean[]
  testimonials?: LoopTestimonial[]
  faqs?: LoopFaq[]
  press?: LoopPress[]
  /** Run the hero demo (habits check themselves off) once on mount. Skipped with reduced motion. */
  autoplay?: boolean
}

export const DEFAULT_HABITS: LoopHabit[] = [
  { name: 'Drink water', streak: 23, tone: 'sky', icon: 'drop' },
  { name: 'Read 10 pages', streak: 41, tone: 'amber', icon: 'book' },
  { name: 'Walk 6,000 steps', streak: 12, tone: 'emerald', icon: 'walk' },
  { name: 'Meditate 5 min', streak: 7, tone: 'violet', icon: 'clock' },
  { name: 'Stretch', streak: 3, tone: 'rose', icon: 'stretch' },
]

export const DEFAULT_TESTIMONIALS: LoopTestimonial[] = [
  {
    quote:
      'I have tried six habit apps. Loop is the first one I still open in month three, because it takes no effort.',
    name: 'Priya Raman',
    detail: '94-day reading streak',
    stars: 5,
  },
  {
    quote:
      'The streak freeze is the whole reason. I got the flu in week five and my 31 days were still there when I got back.',
    name: 'Marcus Bell',
    detail: '6:00 AM runner',
    stars: 5,
  },
  {
    quote:
      'Loop does less than every other habit tracker we tested, and that is exactly why it works.',
    name: 'Best simple habit app',
    detail: 'Nov 2026',
    source: 'The Daily Byte',
  },
]

export const DEFAULT_FAQS: LoopFaq[] = [
  {
    q: 'Is Loop really free?',
    a: 'Yes. Three habits, streaks, a reminder and the widget are free with no time limit. Plus unlocks unlimited habits and the extras for $4.99 a month.',
  },
  {
    q: 'How do I cancel Plus?',
    a: 'In your App Store or Google Play subscriptions, in two taps. You keep Plus until the end of the month you paid for, and your habits stay either way.',
  },
  {
    q: 'Where is my data stored?',
    a: 'On your phone, backed up to your own iCloud or Google Drive. Loop has no servers that hold your habits, so there is nothing for us to lose or sell.',
  },
  {
    q: 'Can I move from another habit app?',
    a: 'Yes. Import a CSV with a date and habit name per row, and Loop rebuilds your streaks from it.',
  },
  {
    q: 'Which phones does it run on?',
    a: 'iPhone with iOS 17 or later and Android 10 or later. The watch app needs an Apple Watch or a Wear OS watch.',
  },
]

export const DEFAULT_PRESS: LoopPress[] = [
  { name: 'The Daily Byte', className: 'text-[17px] font-semibold tracking-tight' },
  { name: 'Pocketwise', className: 'font-mono text-[15px] tracking-widest uppercase' },
  { name: 'Appfolio Weekly', className: 'text-[17px] font-medium italic' },
  { name: 'Kinfolk Tech', className: 'text-[16px] font-semibold tracking-[0.2em] uppercase' },
  { name: 'habit/lab', className: 'text-[17px] font-semibold' },
]

const TONES: Record<LoopHabit['tone'], string> = {
  sky: 'bg-sky-500/15 text-sky-400',
  amber: 'bg-amber-500/15 text-amber-400',
  emerald: 'bg-emerald-500/15 text-emerald-400',
  violet: 'bg-violet-500/20 text-violet-400',
  rose: 'bg-rose-500/15 text-rose-400',
}

const ICONS: Record<LoopHabit['icon'], string> = {
  drop: 'M8 2s4.5 4.6 4.5 8a4.5 4.5 0 0 1-9 0C3.5 6.6 8 2 8 2Z',
  book: 'M2.5 3.5h4A1.5 1.5 0 0 1 8 5v8a1.5 1.5 0 0 0-1.5-1.5h-4v-8Zm11 0h-4A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5h4v-8Z',
  walk: 'M9 1.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5M6 14l2-4.5 2 1.5v3M5 8l2.5-2.5L10 7l2 1',
  clock: 'M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11M8 5v3l2 1.5',
  stretch: 'M3 13c1.5-4 3.5-6 10-10M5 6.5c1.5.5 3 2 3.5 3.5',
}

const CSS = `
  html { scroll-behavior: smooth; }
  .phone-screen { position: absolute; left: 2.9985%; top: 1.4979%; width: 93.853%; height: 97.004%; overflow: hidden; -webkit-mask-image: url(/ios/frame/screen-mask.png); mask-image: url(/ios/frame/screen-mask.png); -webkit-mask-size: 100% 100%; mask-size: 100% 100%; }
  @keyframes loop-marquee { to { transform: translateX(-50%); } }
  .loop-track { animation: loop-marquee 48s linear infinite; }
  .loop-strip:hover .loop-track, .loop-strip:focus-within .loop-track { animation-play-state: paused; }
  [data-js] [data-reveal] { opacity: 0; transform: translateY(12px); transition: opacity .6s ease, transform .6s ease; }
  [data-js] [data-reveal].is-in { opacity: 1; transform: none; }
  @keyframes loop-pop { 50% { transform: scale(1.18); } }
  .loop-pop { animation: loop-pop .32s ease; }
  @media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .loop-track { animation: none; }
  .loop-strip { overflow-x: auto; }
  [data-js] [data-reveal] { opacity: 1; transform: none; transition: none; }
  .loop-pop { animation: none; }
  }
`

const strip = (
  <>
    <li className="w-[200px] shrink-0">
      <div className="relative aspect-[667/1402] w-[300px] [zoom:0.6667]">
        <div className="phone-screen bg-black">
          <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
          <div className="px-5 pt-16">
            <p className="text-[28px] font-semibold text-gray-100">Today</p>
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-3 rounded-2xl bg-gray-900 p-3">
                <span className="size-9 rounded-xl bg-sky-500/15"></span>
                <span className="flex-1 text-[14px] font-medium text-gray-100">Drink water</span>
                <span className="size-7 rounded-full bg-violet-500"></span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-gray-900 p-3">
                <span className="size-9 rounded-xl bg-amber-500/15"></span>
                <span className="flex-1 text-[14px] font-medium text-gray-100">Read 10 pages</span>
                <span className="size-7 rounded-full bg-violet-500"></span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-gray-900 p-3">
                <span className="size-9 rounded-xl bg-emerald-500/15"></span>
                <span className="flex-1 text-[14px] font-medium text-gray-100">Walk</span>
                <span className="size-7 rounded-full border-2 border-gray-700"></span>
              </div>
            </div>
          </div>
        </div>
        <img
          src="/ios/frame/iphone.png"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <p className="mt-3 text-sm font-medium text-gray-100">Today</p>
      <p className="text-sm text-gray-400">Every habit, one tap each</p>
    </li>
    <li className="w-[200px] shrink-0">
      <div className="relative aspect-[667/1402] w-[300px] [zoom:0.6667]">
        <div className="phone-screen bg-gray-950">
          <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
          <div className="px-5 pt-16">
            <p className="text-[13px] text-gray-400">Read 10 pages</p>
            <p className="text-[40px] font-semibold text-gray-100 tabular-nums">41 days</p>
            <div className="mt-4 grid grid-cols-7 gap-[5px]">
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500/60"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-400/25"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500/60"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-gray-700"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
              <span className="aspect-square rounded bg-violet-500/60"></span>
              <span className="aspect-square rounded bg-violet-500"></span>
            </div>
          </div>
        </div>
        <img
          src="/ios/frame/iphone.png"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <p className="mt-3 text-sm font-medium text-gray-100">Streaks</p>
      <p className="text-sm text-gray-400">A calendar you'll want to fill</p>
    </li>
    <li className="w-[200px] shrink-0">
      <div className="relative aspect-[667/1402] w-[300px] [zoom:0.6667]">
        <div className="phone-screen bg-[linear-gradient(160deg,#4c1d95,#1e1b4b)]">
          <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
          <p className="pt-20 text-center text-[64px] leading-none font-semibold text-white tabular-nums">
            7:30
          </p>
          <p className="mt-1 text-center text-[14px] text-white/70">Friday, December 25</p>
          <div className="mx-4 mt-10 rounded-2xl bg-gray-950/80 p-3 backdrop-blur">
            <p className="text-[11px] font-medium text-gray-400">LOOP &middot; now</p>
            <p className="mt-1 text-[14px] font-medium text-gray-100">Time to read 10 pages</p>
            <p className="text-[13px] text-gray-400">Day 42 is one tap away.</p>
          </div>
        </div>
        <img
          src="/ios/frame/iphone.png"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <p className="mt-3 text-sm font-medium text-gray-100">One reminder</p>
      <p className="text-sm text-gray-400">At the time you pick</p>
    </li>
    <li className="w-[200px] shrink-0">
      <div className="relative aspect-[667/1402] w-[300px] [zoom:0.6667]">
        <div className="phone-screen bg-[linear-gradient(160deg,#4c1d95,#2e1065)]">
          <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
          <div className="mx-5 mt-20 grid grid-cols-2 gap-4">
            <div className="col-span-2 rounded-3xl bg-gray-900 p-4">
              <p className="text-[12px] text-gray-400">Loop</p>
              <p className="text-[22px] font-semibold text-gray-100 tabular-nums">3 of 5 done</p>
              <div className="mt-3 flex gap-2">
                <span className="size-8 rounded-full bg-violet-500"></span>
                <span className="size-8 rounded-full bg-violet-500"></span>
                <span className="size-8 rounded-full bg-violet-500"></span>
                <span className="size-8 rounded-full border-2 border-gray-700"></span>
                <span className="size-8 rounded-full border-2 border-gray-700"></span>
              </div>
            </div>
            <span className="aspect-square rounded-[18px] bg-gray-900/70"></span>
            <span className="aspect-square rounded-[18px] bg-gray-900/70"></span>
          </div>
        </div>
        <img
          src="/ios/frame/iphone.png"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <p className="mt-3 text-sm font-medium text-gray-100">Widgets</p>
      <p className="text-sm text-gray-400">Check in without opening Loop</p>
    </li>
    <li className="w-[200px] shrink-0">
      <div className="relative aspect-[667/1402] w-[300px] [zoom:0.6667]">
        <div className="phone-screen bg-gray-950">
          <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
          <div className="px-5 pt-16">
            <p className="text-[13px] text-gray-400">Week of Dec 14</p>
            <p className="text-[26px] font-semibold text-gray-100">Your week</p>
            <p className="mt-6 text-[56px] leading-none font-semibold text-violet-400 tabular-nums">
              86%
            </p>
            <p className="mt-1 text-[13px] text-gray-400">of check-ins done, up 9%</p>
            <div className="mt-6 space-y-3 text-[13px]">
              <div className="flex justify-between">
                <span className="text-gray-400">Best habit</span>
                <span className="font-medium text-gray-100">Read</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Needs help</span>
                <span className="font-medium text-gray-100">Stretch</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Longest streak</span>
                <span className="font-medium text-gray-100 tabular-nums">41 days</span>
              </div>
            </div>
          </div>
        </div>
        <img
          src="/ios/frame/iphone.png"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <p className="mt-3 text-sm font-medium text-gray-100">Weekly review</p>
      <p className="text-sm text-gray-400">One screen, every Sunday</p>
    </li>
    <li className="w-[200px] shrink-0">
      <div className="relative aspect-[667/1402] w-[300px] [zoom:0.6667]">
        <div className="phone-screen bg-gray-700">
          <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
          <div className="absolute inset-x-0 bottom-0 h-[72%] rounded-t-[28px] bg-gray-900 px-5 pt-5">
            <span className="mx-auto block h-1 w-10 rounded-full bg-gray-600"></span>
            <p className="mt-4 text-[22px] font-semibold text-gray-100">New habit</p>
            <div className="mt-4 rounded-xl border border-gray-800 px-3 py-2.5 text-[14px] text-gray-100">
              Floss
            </div>
            <p className="mt-4 text-[12px] font-medium text-gray-400">Remind me at</p>
            <div className="mt-2 rounded-xl bg-gray-800 px-3 py-2.5 text-[14px] text-gray-100 tabular-nums">
              9:45 PM
            </div>
            <div className="mt-6 rounded-xl bg-violet-500 py-3 text-center text-[14px] font-medium text-white">
              Add habit
            </div>
          </div>
        </div>
        <img
          src="/ios/frame/iphone.png"
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <p className="mt-3 text-sm font-medium text-gray-100">Add a habit</p>
      <p className="text-sm text-gray-400">Two fields and you're done</p>
    </li>
  </>
)

/**
 * Copy-and-own landing page for a consumer mobile app: two iPhone frames with a tappable Today screen,
 * store badges, rating proof, bento benefits, a marquee of app screens, pricing, reviews, FAQ and a final CTA.
 * The iPhone bezel is /ios/frame/iphone.png with the screen clipped by /ios/frame/screen-mask.png.
 */
export function MobileAppLandingVariant1Dark({
  brandName = 'Loop',
  headline = 'Build habits that stick with one tap a day',
  subhead = 'Loop is a habit tracker for iPhone and Android. Check off a habit in under two seconds, watch your streak grow, and get one gentle reminder at the time you choose.',
  priceMonthly = '$4.99',
  priceYearly = '$39.99',
  rating = '4.8',
  ratingCount = '12,400',
  habits = DEFAULT_HABITS,
  initiallyChecked = [true, true, false, false, false],
  testimonials = DEFAULT_TESTIMONIALS,
  faqs = DEFAULT_FAQS,
  press = DEFAULT_PRESS,
  autoplay = true,
  className,
  ...props
}: MobileAppLandingVariant1DarkProps) {
  const [checked, setChecked] = useState<boolean[]>(() =>
    habits.map((_, i) => Boolean(initiallyChecked[i])),
  )
  const [live, setLive] = useState('')
  const [js, setJs] = useState(false)
  const touched = useRef(false)
  const root = useRef<HTMLDivElement>(null)
  const done = checked.filter(Boolean).length

  const toggle = (i: number, silent = false) => {
    setChecked((prev) => {
      const next = prev.map((v, j) => (j === i ? !v : v))
      if (!silent) {
        const count = next.filter(Boolean).length
        setLive(
          `${habits[i].name} ${next[i] ? 'checked off' : 'unchecked'}. ${count} of ${habits.length} done.`,
        )
      }
      return next
    })
  }

  // Scripted demo: the unchecked habits check themselves off one by one, unless the visitor taps first.
  useEffect(() => {
    if (!autoplay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timers = checked
      .map((on, i) => (on ? -1 : i))
      .filter((i) => i >= 0)
      .map((i, n) =>
        window.setTimeout(
          () => {
            if (!touched.current) setChecked((prev) => prev.map((v, j) => (j === i ? true : v)))
          },
          1400 + n * 1100,
        ),
      )
    return () => timers.forEach(window.clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay])

  // Scroll-in reveals.
  useEffect(() => {
    const el = root.current
    if (!el || !('IntersectionObserver' in window)) return undefined
    setJs(true)
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }),
      { rootMargin: '0px 0px -8% 0px' },
    )
    el.querySelectorAll('[data-reveal]').forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={root}
      data-js={js || undefined}
      className={['bg-gray-950 text-gray-100', className].filter(Boolean).join(' ')}
      {...props}
    >
      <style>{CSS}</style>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-gray-900 focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-gray-800/70 bg-gray-950/80 backdrop-blur">
        <nav
          className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6"
          aria-label="Main"
        >
          <a href="#" className="flex items-center gap-2 text-[15px] font-semibold text-gray-100">
            <span
              className="grid size-8 place-items-center rounded-[10px] bg-violet-500 text-white"
              aria-hidden="true"
            >
              <svg
                className="size-4"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
              >
                <path d="M12.5 8a4.5 4.5 0 1 1-1.32-3.18" />
                <path d="M12.8 2.6v2.6h-2.6" />
              </svg>
            </span>
            {brandName}
          </a>
          <ul className="hidden flex-1 items-center gap-6 text-sm text-gray-400 md:flex">
            <li>
              <a href="#benefits" className="hover:text-gray-100">
                Why Loop
              </a>
            </li>
            <li>
              <a href="#how" className="hover:text-gray-100">
                How it works
              </a>
            </li>
            <li>
              <a href="#pricing" className="hover:text-gray-100">
                Pricing
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-gray-100">
                FAQ
              </a>
            </li>
          </ul>
          <a
            href="#download"
            className="ml-auto rounded-full bg-violet-400 px-4 py-2 text-sm font-medium text-gray-950 transition hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none md:ml-0"
          >
            Download free
          </a>
        </nav>
      </header>

      <main id="main">
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(60%_60%_at_75%_30%,rgba(167,139,250,0.16),transparent_70%)]"
            aria-hidden="true"
          ></div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pt-16 lg:pb-20">
            <div>
              <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-balance text-gray-100 sm:text-5xl lg:text-[56px] lg:leading-[1.05]">
                {headline}
              </h1>
              <p className="mt-5 max-w-lg text-lg text-pretty text-gray-400">{subhead}</p>

              <div id="download" className="mt-8 flex scroll-mt-24 flex-wrap items-center gap-3">
                <a
                  href="#"
                  className="inline-flex items-center gap-3 rounded-2xl bg-violet-400 py-3 pr-6 pl-4 text-gray-950 transition hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  <svg
                    className="size-7 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    aria-hidden="true"
                  >
                    <rect x="6" y="2.5" width="12" height="19" rx="3" />
                    <path d="M10.5 18.5h3" strokeLinecap="round" />
                  </svg>
                  <span className="flex flex-col leading-tight">
                    <span className="text-xs opacity-80">Download free on the</span>
                    <span className="text-lg font-semibold">App Store</span>
                  </span>
                </a>
                <a
                  href="#"
                  className="inline-flex items-center gap-3 rounded-2xl border border-gray-700 bg-gray-900 py-3 pr-6 pl-4 text-gray-100 transition hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  <svg
                    className="size-7 shrink-0 text-gray-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    aria-hidden="true"
                  >
                    <path d="M6 3.5v17l13-8.5L6 3.5Z" strokeLinejoin="round" />
                  </svg>
                  <span className="flex flex-col leading-tight">
                    <span className="text-xs text-gray-400">Get it on</span>
                    <span className="text-lg font-semibold">Google Play</span>
                  </span>
                </a>
              </div>
              <p className="mt-3 text-sm text-gray-400">
                Free for 3 habits, no account needed. Plus is {priceMonthly}/mo, cancel any time.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-800 pt-6">
                <div className="flex items-center gap-2">
                  <span className="flex text-amber-500" aria-hidden="true">
                    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 1.8l2.47 5.1 5.6.78-4.07 3.93.98 5.57L10 14.5l-4.98 2.68.98-5.57L1.93 7.68l5.6-.78L10 1.8z" />
                    </svg>
                    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 1.8l2.47 5.1 5.6.78-4.07 3.93.98 5.57L10 14.5l-4.98 2.68.98-5.57L1.93 7.68l5.6-.78L10 1.8z" />
                    </svg>
                    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 1.8l2.47 5.1 5.6.78-4.07 3.93.98 5.57L10 14.5l-4.98 2.68.98-5.57L1.93 7.68l5.6-.78L10 1.8z" />
                    </svg>
                    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 1.8l2.47 5.1 5.6.78-4.07 3.93.98 5.57L10 14.5l-4.98 2.68.98-5.57L1.93 7.68l5.6-.78L10 1.8z" />
                    </svg>
                    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 1.8l2.47 5.1 5.6.78-4.07 3.93.98 5.57L10 14.5l-4.98 2.68.98-5.57L1.93 7.68l5.6-.78L10 1.8z" />
                    </svg>
                  </span>
                  <p className="text-sm text-gray-400">
                    <span className="font-semibold text-gray-100 tabular-nums">{rating}</span> from{' '}
                    <span className="tabular-nums">{ratingCount}</span> ratings
                  </p>
                </div>
                <p className="text-sm text-gray-400">
                  <span className="font-semibold text-gray-100 tabular-nums">1.2M</span> check-ins
                  this week
                </p>
              </div>
            </div>

            <div className="relative mx-auto flex h-[470px] w-full max-w-[360px] justify-center sm:h-[620px] sm:max-w-[520px] lg:mx-0 lg:ml-auto lg:h-[600px]">
              <div
                className="absolute top-6 left-0 w-[300px] origin-top-left -rotate-6 [zoom:0.7] sm:left-6 sm:[zoom:0.88]"
                aria-hidden="true"
              >
                <div className="relative aspect-[667/1402] w-[300px]">
                  <div className="phone-screen bg-gray-950">
                    <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
                    <div className="flex items-center justify-between px-7 pt-[14px] text-[12px] font-semibold text-gray-100 tabular-nums">
                      <span>9:41</span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-3 rounded-[2px] bg-gray-100"></span>
                        <span className="h-2.5 w-5 rounded-[3px] border border-gray-700 p-px">
                          <span className="block h-full w-3/4 rounded-[1px] bg-gray-100"></span>
                        </span>
                      </span>
                    </div>
                    <div className="px-5 pt-7">
                      <p className="text-[12px] text-gray-400">Read 10 pages</p>
                      <p className="mt-1 text-[34px] leading-none font-semibold text-gray-100 tabular-nums">
                        41 <span className="text-[15px] font-medium text-gray-400">day streak</span>
                      </p>
                      <p className="mt-2 text-[12px] text-gray-400">
                        Best: 58 days &middot; 92% this year
                      </p>
                      <div className="mt-5 rounded-2xl bg-gray-800/60 p-3">
                        <p className="mb-2 text-[11px] font-medium text-gray-400">December</p>
                        <div className="grid grid-cols-7 gap-[5px]">
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500/60"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-400/25"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500/60"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-gray-700"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500/60"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-violet-500"></span>
                          <span className="aspect-square rounded-[4px] bg-gray-700"></span>
                          <span className="aspect-square rounded-[4px] bg-gray-700"></span>
                          <span className="aspect-square rounded-[4px] bg-gray-700"></span>
                          <span className="aspect-square rounded-[4px] bg-gray-700"></span>
                        </div>
                      </div>
                      <p className="mt-5 text-[11px] font-medium text-gray-400">Last 7 days</p>
                      <div className="mt-2 flex h-[88px] items-end gap-2">
                        <span
                          className="flex-1 rounded-t-md bg-violet-400/25"
                          style={{ height: '60%' }}
                        ></span>
                        <span
                          className="flex-1 rounded-t-md bg-violet-400/25"
                          style={{ height: '80%' }}
                        ></span>
                        <span
                          className="flex-1 rounded-t-md bg-violet-400/25"
                          style={{ height: '100%' }}
                        ></span>
                        <span
                          className="flex-1 rounded-t-md bg-violet-400/25"
                          style={{ height: '70%' }}
                        ></span>
                        <span
                          className="flex-1 rounded-t-md bg-violet-400/25"
                          style={{ height: '90%' }}
                        ></span>
                        <span
                          className="flex-1 rounded-t-md bg-violet-400/25"
                          style={{ height: '100%' }}
                        ></span>
                        <span
                          className="flex-1 rounded-t-md bg-violet-500"
                          style={{ height: '80%' }}
                        ></span>
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-gray-500">
                        <span>F</span>
                        <span>S</span>
                        <span>S</span>
                        <span>M</span>
                        <span>T</span>
                        <span>W</span>
                        <span>T</span>
                      </div>
                    </div>
                  </div>
                  <img
                    src="/ios/frame/iphone.png"
                    alt=""
                    className="pointer-events-none absolute inset-0 size-full select-none"
                  />
                </div>
              </div>

              <div className="absolute top-0 right-0 w-[300px] origin-top-right rotate-3 [zoom:0.7] sm:right-4 sm:[zoom:0.94]">
                <div className="relative aspect-[667/1402] w-[300px] drop-shadow-[0_24px_40px_rgba(0,0,0,0.5)]">
                  <div
                    className="phone-screen bg-black"
                    onPointerDown={() => {
                      touched.current = true
                    }}
                  >
                    <div className="absolute top-[10px] left-1/2 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black"></div>
                    <div
                      className="flex items-center justify-between px-7 pt-[14px] text-[12px] font-semibold text-gray-100 tabular-nums"
                      aria-hidden="true"
                    >
                      <span>9:41</span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-3 rounded-[2px] bg-gray-100"></span>
                        <span className="h-2.5 w-5 rounded-[3px] border border-gray-700 p-px">
                          <span className="block h-full w-3/4 rounded-[1px] bg-gray-100"></span>
                        </span>
                      </span>
                    </div>
                    <div className="flex items-end justify-between px-5 pt-7">
                      <div>
                        <p className="text-[12px] text-gray-400">Thursday, Dec 24</p>
                        <p className="text-[28px] leading-tight font-semibold text-gray-100">
                          Today
                        </p>
                      </div>
                      <div
                        className="relative size-12"
                        role="img"
                        aria-label={`${done} of ${habits.length} habits done today`}
                      >
                        <svg className="size-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                          <circle
                            cx="24"
                            cy="24"
                            r="20"
                            fill="none"
                            strokeWidth="5"
                            className="stroke-gray-700"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r="20"
                            fill="none"
                            strokeWidth="5"
                            strokeLinecap="round"
                            className="stroke-violet-400 transition-[stroke-dashoffset] duration-500"
                            strokeDasharray="125.66"
                            strokeDashoffset={125.66 * (1 - done / Math.max(1, habits.length))}
                          />
                        </svg>
                        <span className="absolute inset-0 grid place-items-center text-[12px] font-semibold text-gray-100 tabular-nums">
                          {done}/{habits.length}
                        </span>
                      </div>
                    </div>
                    <ul className="mt-4 space-y-2 px-4" aria-label="Today's habits">
                      {habits.map((habit, i) => (
                        <li key={habit.name}>
                          <button
                            type="button"
                            aria-pressed={checked[i]}
                            onClick={() => {
                              touched.current = true
                              toggle(i)
                            }}
                            className="group flex w-full items-center gap-3 rounded-2xl bg-gray-900 p-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                          >
                            <span
                              className={`grid size-9 place-items-center rounded-xl ${TONES[habit.tone]}`}
                              aria-hidden="true"
                            >
                              <svg
                                className="size-4"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d={ICONS[habit.icon]} />
                              </svg>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[14px] font-medium text-gray-100">
                                {habit.name}
                              </span>
                              <span className="block text-[11px] text-gray-400 tabular-nums">
                                {habit.streak +
                                  (checked[i] ? 1 : 0) -
                                  (initiallyChecked[i] ? 1 : 0)}{' '}
                                day streak
                              </span>
                            </span>
                            <span
                              className={`grid size-7 place-items-center rounded-full border-2 ${checked[i] ? 'border-violet-400 bg-violet-500 text-white' : 'border-gray-700 text-transparent'}`}
                            >
                              <svg
                                className="size-3.5"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="m3.5 8.5 3 3 6-7" />
                              </svg>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 px-5 text-[11px] text-gray-500">
                      Tap a habit to check it off
                    </p>
                    <div
                      className="absolute inset-x-0 bottom-0 flex justify-around border-t border-gray-800 bg-gray-900/90 pt-2 pb-6 text-[10px] text-gray-500"
                      aria-hidden="true"
                    >
                      <span className="flex flex-col items-center gap-1 text-violet-400">
                        <svg
                          className="size-5"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                        >
                          <circle cx="10" cy="10" r="7" />
                          <path d="m7 10 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Today
                      </span>
                      <span className="flex flex-col items-center gap-1">
                        <svg
                          className="size-5"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                        >
                          <path d="M4 16V9m6 7V4m6 12v-5" />
                        </svg>
                        Stats
                      </span>
                      <span className="flex flex-col items-center gap-1">
                        <svg
                          className="size-5"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                        >
                          <circle cx="10" cy="10" r="2.5" />
                          <path d="M10 2.5v2m0 11v2m7.5-7.5h-2m-11 0h-2" strokeLinecap="round" />
                        </svg>
                        Settings
                      </span>
                    </div>
                  </div>
                  <img
                    src="/ios/frame/iphone.png"
                    alt=""
                    className="pointer-events-none absolute inset-0 size-full select-none"
                  />
                </div>
              </div>
              <p className="sr-only" aria-live="polite">
                {live}
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Press" className="border-y border-gray-800 bg-gray-900/40">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6 sm:flex-row sm:justify-between sm:px-6">
            <p className="text-sm text-gray-400">Written up in</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-gray-500">
              {press.map((p) => (
                <li key={p.name} className={p.className}>
                  {p.name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="benefits" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-gray-100 sm:text-4xl">
              Stick with the habits you already said you wanted
            </h2>
            <p className="mt-4 max-w-xl text-lg text-gray-400">
              Most habit apps ask for a lot every day. Loop asks for one tap, so you keep showing up
              after week two.
            </p>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              <div
                data-reveal
                className="rounded-3xl border border-gray-800 bg-gray-900 p-6 md:col-span-2"
              >
                <p className="text-5xl font-semibold tracking-tight text-violet-400 tabular-nums">
                  2 sec
                </p>
                <h3 className="mt-4 text-lg font-semibold text-gray-100">
                  Check in from your lock screen
                </h3>
                <p className="mt-2 max-w-md text-gray-400">
                  Tap the widget and you are done. No opening the app, no forms, no rating your mood
                  on a scale of one to ten.
                </p>
                <div className="mt-6 flex flex-wrap gap-2" aria-hidden="true">
                  <span className="inline-flex items-center gap-2 rounded-full bg-gray-800 px-3 py-1.5 text-sm text-gray-300">
                    <span className="size-2 rounded-full bg-violet-500"></span>Water 6/8
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-gray-800 px-3 py-1.5 text-sm text-gray-300">
                    <span className="size-2 rounded-full bg-violet-500"></span>Read ✓
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-gray-800 px-3 py-1.5 text-sm text-gray-300">
                    <span className="size-2 rounded-full bg-gray-600"></span>Walk 3,120
                  </span>
                </div>
              </div>
              <div data-reveal className="rounded-3xl border border-gray-800 bg-gray-900 p-6">
                <p className="text-5xl font-semibold tracking-tight text-violet-400 tabular-nums">
                  64%
                </p>
                <h3 className="mt-4 text-lg font-semibold text-gray-100">Still going at day 30</h3>
                <p className="mt-2 text-gray-400">
                  Of people who set a reminder time in their first week, 64% still check in a month
                  later.
                </p>
              </div>
              <div data-reveal className="rounded-3xl border border-gray-800 bg-gray-900 p-6">
                <p className="text-5xl font-semibold tracking-tight text-violet-400 tabular-nums">
                  1 / wk
                </p>
                <h3 className="mt-4 text-lg font-semibold text-gray-100">
                  A sick day won't reset 40 days
                </h3>
                <p className="mt-2 text-gray-400">
                  Every streak gets one freeze day a week. Miss a day and the streak waits for you.
                </p>
              </div>
              <div
                data-reveal
                className="rounded-3xl border border-gray-800 bg-gray-900 p-6 md:col-span-2"
              >
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <p className="text-5xl font-semibold tracking-tight text-violet-400 tabular-nums">
                      0
                    </p>
                    <h3 className="mt-4 text-lg font-semibold text-gray-100">
                      Accounts, ads or trackers
                    </h3>
                    <p className="mt-2 max-w-md text-gray-400">
                      Your habits live on your phone and in your own iCloud or Google Drive backup.
                      We never see them.
                    </p>
                  </div>
                  <div
                    className="rounded-2xl bg-gray-800/60 p-4 text-sm sm:w-64"
                    aria-hidden="true"
                  >
                    <p className="font-medium text-gray-100">Backup</p>
                    <p className="mt-1 text-gray-400">Last synced 2 min ago</p>
                    <div className="mt-3 h-1.5 rounded-full bg-gray-700">
                      <div className="h-1.5 w-full rounded-full bg-violet-500"></div>
                    </div>
                    <p className="mt-2 text-xs text-gray-400 tabular-nums">
                      214 check-ins &middot; 38 KB
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-16 bg-gray-900/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl">
              Set up in under a minute
            </h2>
            <ol className="mt-12 grid gap-8 md:grid-cols-3">
              <li data-reveal>
                <span className="grid size-10 place-items-center rounded-full bg-violet-500 text-sm font-semibold text-white tabular-nums">
                  1
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-100">Pick a habit</h3>
                <p className="mt-2 text-gray-400">
                  Start from 40 common habits or type your own. Loop suggests a small first goal,
                  like 2 pages instead of 20.
                </p>
              </li>
              <li data-reveal>
                <span className="grid size-10 place-items-center rounded-full bg-violet-500 text-sm font-semibold text-white tabular-nums">
                  2
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-100">
                  Choose one reminder time
                </h3>
                <p className="mt-2 text-gray-400">
                  One nudge at the time you pick. If you already checked in, Loop stays quiet.
                </p>
              </li>
              <li data-reveal>
                <span className="grid size-10 place-items-center rounded-full bg-violet-500 text-sm font-semibold text-white tabular-nums">
                  3
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-100">Tap once a day</h3>
                <p className="mt-2 text-gray-400">
                  Check off from the app, a widget or your watch. Sunday night you get a one-screen
                  weekly review.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section aria-labelledby="inside-title">
          <div className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:pt-24">
            <h2
              id="inside-title"
              className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl"
            >
              Everything you need, nothing you'll skip
            </h2>
            <p className="mt-4 max-w-xl text-lg text-gray-400">
              Six screens. That is the whole app.
            </p>
          </div>
          <div className="loop-strip mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="loop-track flex w-max pb-4">
              <ul className="flex gap-6 pr-6 pl-3">{strip}</ul>
              <ul className="flex gap-6 pr-6 pl-3 motion-reduce:hidden" aria-hidden="true">
                {strip}
              </ul>
            </div>
          </div>
          <div className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:pb-24">
            <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              <li className="flex gap-3">
                <svg
                  className="mt-0.5 size-5 shrink-0 text-violet-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <p className="text-gray-400">
                  <span className="font-medium text-gray-100">Counts, not just checks.</span> 8
                  glasses, 6,000 steps, 20 minutes.
                </p>
              </li>
              <li className="flex gap-3">
                <svg
                  className="mt-0.5 size-5 shrink-0 text-violet-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <p className="text-gray-400">
                  <span className="font-medium text-gray-100">Apple Health and Google Fit.</span>{' '}
                  Steps and workouts check themselves off.
                </p>
              </li>
              <li className="flex gap-3">
                <svg
                  className="mt-0.5 size-5 shrink-0 text-violet-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <p className="text-gray-400">
                  <span className="font-medium text-gray-100">Watch app.</span> Check in from your
                  wrist in one tap.
                </p>
              </li>
              <li className="flex gap-3">
                <svg
                  className="mt-0.5 size-5 shrink-0 text-violet-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <p className="text-gray-400">
                  <span className="font-medium text-gray-100">Weekdays only.</span> Or every other
                  day, or 3 times a week.
                </p>
              </li>
              <li className="flex gap-3">
                <svg
                  className="mt-0.5 size-5 shrink-0 text-violet-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <p className="text-gray-400">
                  <span className="font-medium text-gray-100">CSV export.</span> Your data, in a
                  spreadsheet, any time.
                </p>
              </li>
              <li className="flex gap-3">
                <svg
                  className="mt-0.5 size-5 shrink-0 text-violet-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <p className="text-gray-400">
                  <span className="font-medium text-gray-100">Dark mode and big text.</span> Follows
                  your phone's settings.
                </p>
              </li>
            </ul>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-16 bg-gray-900/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl">
                Free for 3 habits. {priceMonthly} a month for everything.
              </h2>
              <p className="mt-4 text-lg text-gray-400">
                No account, no card to start. Upgrade inside the app when you want more.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:max-w-4xl">
              <div className="flex flex-col rounded-3xl border border-gray-800 bg-gray-900 p-8">
                <h3 className="text-lg font-semibold text-gray-100">Free</h3>
                <p className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-semibold tracking-tight text-gray-100 tabular-nums">
                    $0
                  </span>
                  <span className="text-gray-400">forever</span>
                </p>
                <p className="mt-3 text-gray-400">For your first few habits.</p>
                <ul className="mt-6 flex-1 space-y-3 text-sm text-gray-300">
                  <li className="flex gap-2">
                    <svg
                      className="size-5 shrink-0 text-gray-500"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 10.5 3 3 7-7" />
                    </svg>
                    Up to 3 habits
                  </li>
                  <li className="flex gap-2">
                    <svg
                      className="size-5 shrink-0 text-gray-500"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 10.5 3 3 7-7" />
                    </svg>
                    Streaks and one daily reminder
                  </li>
                  <li className="flex gap-2">
                    <svg
                      className="size-5 shrink-0 text-gray-500"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 10.5 3 3 7-7" />
                    </svg>
                    Lock screen widget
                  </li>
                </ul>
                <a
                  href="#download"
                  className="mt-8 rounded-full border border-gray-700 px-5 py-3 text-center text-sm font-medium text-gray-100 transition hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  Download free
                </a>
              </div>
              <div className="flex flex-col rounded-3xl border-2 border-violet-400 bg-gray-900 p-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-100">Plus</h3>
                  <span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300">
                    Most picked
                  </span>
                </div>
                <p className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-semibold tracking-tight text-gray-100 tabular-nums">
                    {priceMonthly}
                  </span>
                  <span className="text-gray-400">/ month</span>
                </p>
                <p className="mt-3 text-gray-400">
                  Or {priceYearly} a year if you switch later in Settings.
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-sm text-gray-300">
                  <li className="flex gap-2">
                    <svg
                      className="size-5 shrink-0 text-violet-400"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 10.5 3 3 7-7" />
                    </svg>
                    Unlimited habits and counts
                  </li>
                  <li className="flex gap-2">
                    <svg
                      className="size-5 shrink-0 text-violet-400"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 10.5 3 3 7-7" />
                    </svg>
                    Streak freezes, weekly review
                  </li>
                  <li className="flex gap-2">
                    <svg
                      className="size-5 shrink-0 text-violet-400"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 10.5 3 3 7-7" />
                    </svg>
                    Health sync, watch app, CSV export
                  </li>
                </ul>
                <a
                  href="#download"
                  className="mt-8 rounded-full bg-violet-400 px-5 py-3 text-center text-sm font-medium text-gray-950 transition hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  Try Plus free for 7 days
                </a>
                <p className="mt-3 text-center text-xs text-gray-400">
                  Cancel any time in your App Store or Play settings.
                </p>
              </div>
            </div>

            <div className="mt-16">
              <h2 className="text-xl font-semibold text-gray-100">What people say after a month</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {testimonials.map((t) => (
                  <li
                    key={t.name}
                    data-reveal
                    className="rounded-3xl border border-gray-800 bg-gray-900 p-6"
                  >
                    {t.stars ? (
                      <p className="flex text-amber-500" aria-label={`${t.stars} out of 5 stars`}>
                        {Array.from({ length: t.stars }, (_, i) => (
                          <svg
                            key={i}
                            className="size-4"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M10 1.8l2.47 5.1 5.6.78-4.07 3.93.98 5.57L10 14.5l-4.98 2.68.98-5.57L1.93 7.68l5.6-.78L10 1.8z" />
                          </svg>
                        ))}
                      </p>
                    ) : (
                      <p className="text-sm font-semibold tracking-tight text-gray-500">
                        {t.source}
                      </p>
                    )}
                    <blockquote className="mt-4 text-gray-300">&ldquo;{t.quote}&rdquo;</blockquote>
                    <p className="mt-5 text-sm">
                      <span className="font-medium text-gray-100">{t.name}</span>{' '}
                      <span className="text-gray-400">&middot; {t.detail}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-16">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_2fr] lg:py-24">
            <h2 className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl">
              Questions
            </h2>
            <div className="divide-y divide-gray-800 border-y border-gray-800">
              {faqs.map((f, i) => (
                <details key={f.q} className="group py-5" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-gray-100 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <svg
                      className="size-5 shrink-0 text-gray-500 transition group-open:rotate-45"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M10 4v12M4 10h12" />
                    </svg>
                  </summary>
                  <p className="mt-3 text-gray-400">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6 lg:pb-24">
          <div className="mx-auto max-w-6xl rounded-[32px] border border-gray-800 bg-gray-900 px-6 py-16 text-center sm:px-12">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
              Your first streak starts with one tap
            </h2>
            <p className="mx-auto mt-4 max-w-md text-white/60">
              Free for 3 habits. Takes less than a minute to set up.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="#"
                className="inline-flex items-center gap-3 rounded-2xl bg-violet-400 py-3 pr-6 pl-4 text-gray-950 transition hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
              >
                <svg
                  className="size-7 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  aria-hidden="true"
                >
                  <rect x="6" y="2.5" width="12" height="19" rx="3" />
                  <path d="M10.5 18.5h3" strokeLinecap="round" />
                </svg>
                <span className="flex flex-col text-left leading-tight">
                  <span className="text-xs opacity-80">Download free on the</span>
                  <span className="text-lg font-semibold">App Store</span>
                </span>
              </a>
              <a
                href="#"
                className="inline-flex items-center gap-3 rounded-2xl border border-white/20 py-3 pr-6 pl-4 text-white transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
              >
                <svg
                  className="size-7 shrink-0 text-white/60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  aria-hidden="true"
                >
                  <path d="M6 3.5v17l13-8.5L6 3.5Z" strokeLinejoin="round" />
                </svg>
                <span className="flex flex-col text-left leading-tight">
                  <span className="text-xs text-white/60">Get it on</span>
                  <span className="text-lg font-semibold">Google Play</span>
                </span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-gray-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-gray-100">
            <span
              className="grid size-6 place-items-center rounded-md bg-violet-500 text-white"
              aria-hidden="true"
            >
              <svg
                className="size-3"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <path d="M12.5 8a4.5 4.5 0 1 1-1.32-3.18" />
                <path d="M12.8 2.6v2.6h-2.6" />
              </svg>
            </span>
            {brandName}{' '}
            <span className="font-normal text-gray-400">&copy; 2026 {brandName} Labs</span>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <a href="#" className="hover:text-gray-100">
                Privacy
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-gray-100">
                Terms
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-gray-100">
                Press kit
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-gray-100">
                hello@loop.app
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  )
}
