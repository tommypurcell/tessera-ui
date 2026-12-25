import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes } from 'react'

export type CourseWeek = {
  title: string
  total: string
  lessons: [title: string, length: string][]
}
export type CourseTestimonial = {
  quote: string
  name: string
  initials: string
  shipped: string
  tone: 'amber' | 'sky' | 'emerald' | 'rose' | 'violet'
}
export type CourseFaq = { q: string; a: string }

export type CourseLandingVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The hero h1; each word animates in on its own. */
  headline?: string
  /** How many trailing headline words get the accent color. */
  highlightWords?: number
  subhead?: string
  price?: string
  rating?: string
  studentCount?: string
  appsShipped?: string
  seatsLeft?: number
  seatsTotal?: number
  /** Cohort start (ISO). Rolls forward by 6 weeks once it has passed. */
  cohortStart?: string
  instructorName?: string
  curriculum?: CourseWeek[]
  included?: string[]
  testimonials?: CourseTestimonial[]
  faqs?: CourseFaq[]
}

export const DEFAULT_CURRICULUM: CourseWeek[] = [
  {
    title: 'Swift from zero',
    total: '2h 12m',
    lessons: [
      ['Install Xcode and run your first line', '14:20'],
      ['Values, variables and types', '18:05'],
      ['If, switch and loops', '19:40'],
      ['Functions you can reuse', '17:55'],
      ['Structs: your own types', '21:10'],
      ['Optionals without the fear', '19:30'],
      ['Arrays, dictionaries and your first model', '21:20'],
    ],
  },
  {
    title: 'SwiftUI screens',
    total: '2h 36m',
    lessons: [
      ['Views, modifiers and previews', '18:15'],
      ['Stacks, spacing and alignment', '19:50'],
      ['State and bindings', '21:05'],
      ['Buttons, toggles and text fields', '18:30'],
      ['Lists that scroll and tap through', '18:42'],
      ['Navigation and detail screens', '20:10'],
      ['Sheets and forms', '19:25'],
      ['Colors, fonts and dark mode', '20:03'],
    ],
  },
  {
    title: 'Data that saves and syncs',
    total: '2h 41m',
    lessons: [
      ["Your app's data model", '19:40'],
      ['Saving with SwiftData', '21:30'],
      ['Editing and deleting', '18:55'],
      ['Search and sort', '19:10'],
      ['async/await in plain words', '20:45'],
      ['Loading JSON from a real API', '22:15'],
      ['Loading and error states', '18:20'],
      ['Photos and the camera', '20:25'],
    ],
  },
  {
    title: 'Polish and ship',
    total: '2h 19m',
    lessons: [
      ['Animations that feel native', '19:35'],
      ['Accessibility in one afternoon', '18:50'],
      ['App icon and launch screen', '17:40'],
      ['Testing on your own iPhone', '20:05'],
      ['Signing, certificates and App Store Connect', '21:15'],
      ['Upload to TestFlight', '19:20'],
      ['Screenshots, listing and what to build next', '22:35'],
    ],
  },
]

export const DEFAULT_INCLUDED = [
  '30 video lessons, 9h 48m, with notes and code',
  '4 weekly live code reviews with Maya',
  'Private student community, 1,860 members',
  'Finished project code for every single day',
  'Lifetime access and free updates',
]

export const DEFAULT_TESTIMONIALS: CourseTestimonial[] = [
  {
    quote:
      "I'm a nurse. I had never written code. On day 30 my shift-swap app was on TestFlight and 40 people on my floor use it now.",
    name: 'Jenna Lowe',
    initials: 'JL',
    shipped: 'Swapshift',
    tone: 'amber',
  },
  {
    quote:
      'I had started and quit three Swift courses. The 20-minute lessons are why I finished this one. I did them on the train.',
    name: 'Arjun Kapoor',
    initials: 'AK',
    shipped: 'Tide Log',
    tone: 'sky',
  },
  {
    quote:
      'The Thursday code reviews were worth the price alone. Maya caught a bug in my SwiftData model that would have cost me a week.',
    name: 'Rosa D\u00edaz',
    initials: 'RD',
    shipped: 'Pantry Pal, now on the App Store',
    tone: 'emerald',
  },
]

export const DEFAULT_FAQS: CourseFaq[] = [
  {
    q: 'I have never written code. Is this for me?',
    a: 'Yes, it was written for you. Day 1 starts with installing Xcode. About 70% of students had never coded before.',
  },
  {
    q: 'Do I need a Mac?',
    a: 'Yes, a Mac that runs the current version of Xcode. Any Apple silicon Mac works, including the base MacBook Air.',
  },
  {
    q: 'Do I have to pay Apple to ship?',
    a: "To put your app on TestFlight or the App Store you need Apple's Developer Program, which Apple charges for yearly. You can do days 1 to 27 without it and only join when you're ready to upload.",
  },
  {
    q: 'What if I fall behind?',
    a: 'Everyone does at some point. Lessons never expire, and you can join the live calls of any later cohort for free.',
  },
  {
    q: 'How does the refund work?',
    a: 'Email hello@shipswift.dev within 30 days of buying. You get the full $149 back within 5 business days.',
  },
]

const AVATAR_TONES: Record<CourseTestimonial['tone'], string> = {
  amber: 'bg-amber-400/25 text-amber-200',
  sky: 'bg-sky-400/25 text-sky-200',
  emerald: 'bg-emerald-400/25 text-emerald-200',
  rose: 'bg-rose-400/25 text-rose-200',
  violet: 'bg-violet-400/25 text-violet-200',
}

const K = 'text-fuchsia-400'
const T = 'text-sky-300'
const S = 'text-amber-300'
const CODE: [string, string][][] = [
  [
    [K, 'struct'],
    ['', ' '],
    [T, 'SessionList'],
    ['', ': '],
    [T, 'View'],
    ['', ' {'],
  ],
  [
    ['', '  '],
    [K, '@State private var'],
    ['', ' sessions = '],
    [T, 'Session'],
    ['', '.samples'],
  ],
  [],
  [
    ['', '  '],
    [K, 'var'],
    ['', ' body: '],
    [K, 'some'],
    ['', ' '],
    [T, 'View'],
    ['', ' {'],
  ],
  [
    ['', '    '],
    [T, 'NavigationStack'],
    ['', ' {'],
  ],
  [
    ['', '      '],
    [T, 'List'],
    ['', '(sessions) { session '],
    [K, 'in'],
  ],
  [
    ['', '        '],
    [T, 'NavigationLink'],
    ['', '(value: session) {'],
  ],
  [
    ['', '          '],
    [T, 'SessionRow'],
    ['', '(session: session)'],
  ],
  [['', '        }']],
  [['', '      }']],
  [
    ['', '      .navigationTitle('],
    [S, '"Sessions"'],
    ['', ')'],
  ],
  [['', '    }']],
  [['', '  }']],
  [['', '}']],
]

const SIX_WEEKS = 42 * 864e5
const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (t: number, opts: Intl.DateTimeFormatOptions) =>
  new Date(t).toLocaleDateString('en-US', { ...opts, timeZone: 'America/Los_Angeles' })

const CSS = `
  html { scroll-behavior: smooth; }
  @keyframes kt-in { from { opacity: 0; transform: translateY(0.45em); filter: blur(10px); } to { opacity: 1; transform: none; filter: blur(0); } }
  .kt-word { display: inline-block; opacity: 0; animation: kt-in .7s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: calc(var(--i) * 110ms + 120ms); }
  .kt-after { opacity: 0; animation: kt-in .7s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: calc(var(--i) * 110ms + 120ms); }
  @keyframes mesh-a { 50% { transform: translate(8%, 6%) scale(1.1); } }
  @keyframes mesh-b { 50% { transform: translate(-10%, 4%) scale(0.95); } }
  @keyframes mesh-c { 50% { transform: translate(4%, -8%) scale(1.08); } }
  .mesh-a { animation: mesh-a 18s ease-in-out infinite; }
  .mesh-b { animation: mesh-b 22s ease-in-out infinite; }
  .mesh-c { animation: mesh-c 26s ease-in-out infinite; }
  [data-js] [data-reveal] { opacity: 0; transform: translateY(12px); transition: opacity .6s ease, transform .6s ease; }
  [data-js] [data-reveal].is-in { opacity: 1; transform: none; }
  @keyframes caret { 50% { opacity: 0; } }
  .caret { animation: caret 1s steps(1) infinite; }
  @media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .kt-word, .kt-after { opacity: 1; animation: none; }
  .mesh-a, .mesh-b, .mesh-c, .caret { animation: none; }
  [data-js] [data-reveal] { opacity: 1; transform: none; transition: none; }
  }
`

/**
 * Copy-and-own landing page for a cohort course: kinetic-type hero over a drifting gradient mesh, a lesson-player
 * mock, outcome bento, a curriculum accordion, instructor card, price with guarantee and a live cohort countdown.
 */
export function CourseLandingVariant1Dark({
  headline = 'Ship your first iPhone app in 30 days',
  highlightWords = 2,
  subhead = 'A Swift and SwiftUI course for complete beginners. One 20-minute lesson a day, and on day 30 your own app is on TestFlight, ready for friends to install.',
  price = '$149',
  rating = '4.9',
  studentCount = '1,860',
  appsShipped = '412',
  seatsLeft = 38,
  seatsTotal = 120,
  cohortStart = '2027-01-12T17:00:00Z',
  instructorName = 'Maya Okafor',
  curriculum = DEFAULT_CURRICULUM,
  included = DEFAULT_INCLUDED,
  testimonials = DEFAULT_TESTIMONIALS,
  faqs = DEFAULT_FAQS,
  className,
  ...props
}: CourseLandingVariant1DarkProps) {
  const uid = useId().replace(/:/g, '')
  const words = headline.split(' ')
  const [open, setOpen] = useState<boolean[]>(() => curriculum.map((_, i) => i === 0))
  const allOpen = open.every(Boolean)
  const [now, setNow] = useState(() => new Date(cohortStart).getTime())
  const [js, setJs] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  let start = new Date(cohortStart).getTime()
  while (start < now) start += SIX_WEEKS
  const secs = Math.max(0, Math.floor((start - now) / 1000))
  const left = {
    d: Math.floor(secs / 86400),
    h: Math.floor((secs % 86400) / 3600),
    m: Math.floor((secs % 3600) / 60),
    s: secs % 60,
  }
  const cohortShort = fmt(start, { month: 'short', day: 'numeric' })
  const cohortLong = fmt(start, { weekday: 'long', month: 'long', day: 'numeric' })

  useEffect(() => {
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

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
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5.5 4.5-3.5 3.5 3.5 3.5M10.5 4.5l3.5 3.5-3.5 3.5" />
              </svg>
            </span>
            Ship Swift
          </a>
          <ul className="hidden flex-1 items-center gap-6 text-sm text-gray-400 md:flex">
            <li>
              <a href="#curriculum" className="hover:text-gray-100">
                Curriculum
              </a>
            </li>
            <li>
              <a href="#instructor" className="hover:text-gray-100">
                Instructor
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
            href="#pricing"
            className="ml-auto rounded-full bg-violet-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none md:ml-0"
          >
            Enroll for {price}
          </a>
        </nav>
      </header>

      <main id="main">
        <section className="relative isolate overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
            <div className="mesh-a absolute -top-40 left-[8%] size-[560px] rounded-full bg-violet-600/30 blur-[110px]"></div>
            <div className="mesh-b absolute -top-24 right-[4%] size-[480px] rounded-full bg-fuchsia-600/20 blur-[110px]"></div>
            <div className="mesh-c absolute top-56 left-[38%] size-[420px] rounded-full bg-sky-600/20 blur-[110px]"></div>
            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-gray-950"></div>
          </div>
          <div className="mx-auto max-w-6xl px-4 pt-14 text-center sm:px-6 lg:pt-20">
            <p
              className="kt-after inline-flex items-center gap-2 rounded-full border border-gray-800 bg-gray-900/70 px-3 py-1 text-sm text-gray-400"
              style={{ '--i': 0 } as CSSProperties}
            >
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
              <span>
                Next cohort starts {cohortShort} &middot;{' '}
                <span className="tabular-nums">{seatsLeft}</span> of {seatsTotal} seats left
              </span>
            </p>
            <h1 className="mx-auto mt-6 max-w-4xl text-[40px] leading-[1.05] font-semibold tracking-tight text-balance text-gray-100 sm:text-6xl lg:text-7xl">
              {words.map((word, i) => (
                <span key={`${word}-${i}`}>
                  <span
                    className={
                      i >= words.length - highlightWords ? 'kt-word text-violet-400' : 'kt-word'
                    }
                    style={{ '--i': i + 1 } as CSSProperties}
                  >
                    {word}
                  </span>
                  {i < words.length - 1 ? ' ' : null}
                </span>
              ))}
            </h1>
            <p
              className="kt-after mx-auto mt-6 max-w-2xl text-lg text-pretty text-gray-400 sm:text-xl"
              style={{ '--i': words.length + 1 } as CSSProperties}
            >
              {subhead}
            </p>
            <div
              className="kt-after mt-8 flex flex-col items-center gap-3"
              style={{ '--i': words.length + 2 } as CSSProperties}
            >
              <a
                href="#pricing"
                className="inline-flex items-center gap-2 rounded-full bg-violet-500 px-7 py-3.5 text-base font-medium text-white transition hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
              >
                Start Day 1 today for {price}
                <svg
                  className="size-4"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </a>
              <p className="text-sm text-gray-400">
                30-day money-back guarantee &middot; lifetime access &middot;{' '}
                <a
                  href="#curriculum"
                  className="text-gray-300 underline decoration-gray-600 underline-offset-4 hover:text-gray-100"
                >
                  see all 30 lessons
                </a>
              </p>
            </div>
            <div
              className="kt-after mt-8 flex flex-wrap items-center justify-center gap-3"
              style={{ '--i': words.length + 3 } as CSSProperties}
            >
              <div className="flex -space-x-1.5" aria-hidden="true">
                <span className="grid size-8 place-items-center rounded-full bg-amber-400/25 text-[11px] font-semibold text-amber-200 ring-2 ring-gray-950">
                  JL
                </span>
                <span className="grid size-8 place-items-center rounded-full bg-sky-400/25 text-[11px] font-semibold text-sky-200 ring-2 ring-gray-950">
                  AK
                </span>
                <span className="grid size-8 place-items-center rounded-full bg-emerald-400/25 text-[11px] font-semibold text-emerald-200 ring-2 ring-gray-950">
                  RD
                </span>
                <span className="grid size-8 place-items-center rounded-full bg-rose-400/25 text-[11px] font-semibold text-rose-200 ring-2 ring-gray-950">
                  SN
                </span>
                <span className="grid size-8 place-items-center rounded-full bg-violet-400/25 text-[11px] font-semibold text-violet-200 ring-2 ring-gray-950">
                  TM
                </span>
              </div>
              <p className="text-sm text-gray-400">
                <span className="font-semibold text-gray-100 tabular-nums">{rating}</span>{' '}
                <span className="text-amber-500" aria-hidden="true">
                  &#9733;
                </span>{' '}
                from <span className="tabular-nums">{studentCount}</span> students,{' '}
                <span className="tabular-nums">{appsShipped}</span> apps shipped
              </p>
            </div>
          </div>

          <div
            className="mx-auto mt-14 max-w-5xl px-4 pb-20 sm:px-6 lg:pb-24"
            aria-label="Preview of the Day 12 lesson"
            role="img"
          >
            <div
              className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]"
              aria-hidden="true"
            >
              <div className="flex items-center gap-3 border-b border-gray-800 px-4 py-3">
                <span className="flex gap-1.5">
                  <span className="size-3 rounded-full bg-gray-700"></span>
                  <span className="size-3 rounded-full bg-gray-700"></span>
                  <span className="size-3 rounded-full bg-gray-700"></span>
                </span>
                <p className="min-w-0 flex-1 truncate text-sm text-gray-400">
                  <span className="font-medium text-gray-100">Day 12</span> &middot; Lists that
                  scroll and tap through
                </p>
                <span className="hidden rounded-full bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300 sm:inline">
                  Week 2 &middot; SwiftUI
                </span>
              </div>
              <div className="grid md:grid-cols-[1fr_260px]">
                <div className="min-w-0 bg-gray-950 p-5 font-mono text-[12.5px] leading-6 text-zinc-300 sm:text-[13px]">
                  <div className="overflow-x-auto whitespace-pre">
                    {CODE.map((line, n) => (
                      <div key={n}>
                        <span className="text-zinc-500">{String(n + 1).padEnd(2, ' ')}</span>{' '}
                        {line.map(([tone, text], k) =>
                          tone ? (
                            <span key={k} className={tone}>
                              {text}
                            </span>
                          ) : (
                            <span key={k}>{text}</span>
                          ),
                        )}
                        {n === 10 ? (
                          <span className="caret ml-px inline-block h-4 w-[2px] translate-y-0.5 bg-violet-500/60" />
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="hidden items-center justify-center bg-gray-800/60 p-5 md:flex">
                  <div className="w-[200px] rounded-[34px] border-[6px] border-gray-700 bg-gray-900 p-3 pt-5">
                    <span className="mx-auto block h-4 w-16 rounded-full bg-black"></span>
                    <p className="mt-4 text-[20px] font-semibold text-gray-100">Sessions</p>
                    <ul className="mt-2 divide-y divide-gray-800 text-[12px]">
                      <li className="flex items-center justify-between py-2">
                        <span>
                          <span className="block font-medium text-gray-100">Malibu Point</span>
                          <span className="text-gray-400">3&ndash;4 ft &middot; 1h 40m</span>
                        </span>
                        <span className="text-gray-600">&rsaquo;</span>
                      </li>
                      <li className="flex items-center justify-between py-2">
                        <span>
                          <span className="block font-medium text-gray-100">Rincon</span>
                          <span className="text-gray-400">4&ndash;5 ft &middot; 2h 05m</span>
                        </span>
                        <span className="text-gray-600">&rsaquo;</span>
                      </li>
                      <li className="flex items-center justify-between py-2">
                        <span>
                          <span className="block font-medium text-gray-100">Leo Carrillo</span>
                          <span className="text-gray-400">2&ndash;3 ft &middot; 55m</span>
                        </span>
                        <span className="text-gray-600">&rsaquo;</span>
                      </li>
                      <li className="flex items-center justify-between py-2">
                        <span>
                          <span className="block font-medium text-gray-100">County Line</span>
                          <span className="text-gray-400">3 ft &middot; 1h 10m</span>
                        </span>
                        <span className="text-gray-600">&rsaquo;</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 border-t border-gray-800 px-4 py-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-500 text-white">
                  <svg className="size-3.5" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M4 2.5v11l9-5.5-9-5.5Z" />
                  </svg>
                </span>
                <div className="h-1.5 flex-1 rounded-full bg-gray-700">
                  <div className="h-1.5 w-[42%] rounded-full bg-violet-500"></div>
                </div>
                <span className="text-xs text-gray-400 tabular-nums">7:52 / 18:42</span>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Course results" className="border-y border-gray-800 bg-gray-900/40">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4">
            <div className="text-center">
              <dt className="text-sm text-gray-400">Students</dt>
              <dd className="mt-1 text-3xl font-semibold tracking-tight text-gray-100 tabular-nums">
                1,860
              </dd>
            </div>
            <div className="text-center">
              <dt className="text-sm text-gray-400">Apps on the App Store</dt>
              <dd className="mt-1 text-3xl font-semibold tracking-tight text-gray-100 tabular-nums">
                412
              </dd>
            </div>
            <div className="text-center">
              <dt className="text-sm text-gray-400">Finished all 30 days</dt>
              <dd className="mt-1 text-3xl font-semibold tracking-tight text-gray-100 tabular-nums">
                86%
              </dd>
            </div>
            <div className="text-center">
              <dt className="text-sm text-gray-400">Average rating</dt>
              <dd className="mt-1 text-3xl font-semibold tracking-tight text-gray-100 tabular-nums">
                4.9 / 5
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-gray-100 sm:text-4xl">
              What you can build by the end of each week
            </h2>
            <p className="mt-4 max-w-xl text-lg text-gray-400">
              You build one real app the whole month, a piece a day. No toy exercises you throw
              away.
            </p>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              <div data-reveal className="rounded-3xl border border-gray-800 bg-gray-900 p-6">
                <p className="text-sm font-medium text-violet-400">Day 7</p>
                <h3 className="mt-2 text-lg font-semibold text-gray-100">
                  Read and write Swift on your own
                </h3>
                <p className="mt-2 text-gray-400">
                  Variables, functions, structs and optionals, written by you in a playground that
                  runs as you type.
                </p>
              </div>
              <div data-reveal className="rounded-3xl border border-gray-800 bg-gray-900 p-6">
                <p className="text-sm font-medium text-violet-400">Day 14</p>
                <h3 className="mt-2 text-lg font-semibold text-gray-100">
                  Lay out any screen in SwiftUI
                </h3>
                <p className="mt-2 text-gray-400">
                  Stacks, lists, navigation and forms. You rebuild three screens from apps you
                  already use.
                </p>
              </div>
              <div data-reveal className="rounded-3xl border border-gray-800 bg-gray-900 p-6">
                <p className="text-sm font-medium text-violet-400">Day 21</p>
                <h3 className="mt-2 text-lg font-semibold text-gray-100">
                  Save data and load it from the web
                </h3>
                <p className="mt-2 text-gray-400">
                  SwiftData for what the user saves, async/await for a real weather API. Your app
                  now remembers.
                </p>
              </div>
              <div
                data-reveal
                className="rounded-3xl border border-violet-500/30 bg-violet-500/10 p-6 md:col-span-2"
              >
                <p className="text-sm font-medium text-violet-300">Day 30</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-gray-100">
                  Your app is on TestFlight
                </h3>
                <p className="mt-2 max-w-lg text-gray-300">
                  Icon, screenshots, signing and upload, step by step. Send the link to five friends
                  and watch them install something you made.
                </p>
              </div>
              <div data-reveal className="rounded-3xl border border-gray-800 bg-gray-900 p-6">
                <p className="text-5xl font-semibold tracking-tight text-gray-100 tabular-nums">
                  20 <span className="text-2xl text-gray-400">min</span>
                </p>
                <h3 className="mt-3 text-lg font-semibold text-gray-100">
                  A day, before or after work
                </h3>
                <p className="mt-2 text-gray-400">
                  Every lesson is short on purpose. Most students study at lunch.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-gray-900/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl">
              How each day works
            </h2>
            <ol className="mt-12 grid gap-8 md:grid-cols-3">
              <li data-reveal>
                <span className="grid size-10 place-items-center rounded-full bg-violet-500 text-sm font-semibold text-white tabular-nums">
                  1
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-100">
                  Watch a 20-minute lesson
                </h3>
                <p className="mt-2 text-gray-400">
                  Screen and voice only, at 1x or 1.5x. Every line of code is on screen and in the
                  notes.
                </p>
              </li>
              <li data-reveal>
                <span className="grid size-10 place-items-center rounded-full bg-violet-500 text-sm font-semibold text-white tabular-nums">
                  2
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-100">Build the day's piece</h3>
                <p className="mt-2 text-gray-400">
                  Add one feature to your app. Stuck for more than 15 minutes? The finished code for
                  every day is one click away.
                </p>
              </li>
              <li data-reveal>
                <span className="grid size-10 place-items-center rounded-full bg-violet-500 text-sm font-semibold text-white tabular-nums">
                  3
                </span>
                <h3 className="mt-5 text-lg font-semibold text-gray-100">
                  Get feedback every Thursday
                </h3>
                <p className="mt-2 text-gray-400">
                  A live 60-minute call where Maya reviews student code. Recorded if you can't make
                  it.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section id="curriculum" className="scroll-mt-16">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:py-24">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl">
                The curriculum
              </h2>
              <p className="mt-4 text-lg text-gray-400">
                4 weeks, 30 lessons, 9 hours 48 minutes of video. Every lesson ends with something
                that runs.
              </p>
              <button
                type="button"
                onClick={() => setOpen(curriculum.map(() => !allOpen))}
                className="mt-6 text-sm font-medium text-violet-300 underline decoration-violet-500/50 underline-offset-4 hover:text-violet-200 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
              >
                {allOpen ? 'Collapse all weeks' : 'Expand all weeks'}
              </button>
            </div>
            <div className="divide-y divide-gray-800 overflow-hidden rounded-2xl border border-gray-800">
              {curriculum.map((week, w) => {
                const lessonStart = curriculum
                  .slice(0, w)
                  .reduce((sum, wk) => sum + wk.lessons.length, 0)
                return (
                  <div key={week.title}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={open[w]}
                        aria-controls={`${uid}-wk${w}`}
                        id={`${uid}-wk${w}-btn`}
                        onClick={() => setOpen((prev) => prev.map((v, j) => (j === w ? !v : v)))}
                        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none focus-visible:ring-inset"
                      >
                        <span className="w-14 shrink-0 text-sm font-medium text-violet-400">
                          Week {w + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-gray-100">{week.title}</span>
                          <span className="block text-sm text-gray-400 tabular-nums">
                            {week.lessons.length} lessons &middot; {week.total}
                          </span>
                        </span>
                        <svg
                          className={`size-5 shrink-0 text-gray-500 transition ${open[w] ? 'rotate-180' : ''}`}
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m5 8 5 5 5-5" />
                        </svg>
                      </button>
                    </h3>
                    <ol
                      id={`${uid}-wk${w}`}
                      role="region"
                      aria-labelledby={`${uid}-wk${w}-btn`}
                      hidden={!open[w]}
                      className="space-y-1 px-5 pb-5 text-sm"
                    >
                      {week.lessons.map(([title, length], n) => (
                        <li
                          key={title}
                          className="flex justify-between gap-4 rounded-lg px-3 py-2 odd:bg-gray-800/60"
                        >
                          <span className="text-gray-300">
                            <span className="mr-2 text-gray-500 tabular-nums">
                              {lessonStart + n + 1}
                            </span>
                            {title}
                          </span>
                          <span className="text-gray-400 tabular-nums">{length}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section id="instructor" className="scroll-mt-16 bg-gray-900/40">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div
              data-reveal
              className="grid items-center gap-8 rounded-3xl border border-gray-800 bg-gray-900 p-6 sm:p-10 md:grid-cols-[auto_1fr]"
            >
              <div
                className="grid size-32 place-items-center rounded-full bg-[conic-gradient(from_200deg,#c4b5fd,#f0abfc,#bae6fd,#c4b5fd)] text-4xl font-semibold text-violet-950 sm:size-40"
                aria-hidden="true"
              >
                MO
              </div>
              <div>
                <h2 className="text-sm font-medium text-violet-400">Your instructor</h2>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-gray-100">
                  {instructorName}
                </p>
                <p className="mt-3 max-w-2xl text-gray-400">
                  Maya has built iPhone apps for 9 years, most recently as a senior iOS engineer on
                  a travel app with 2 million users. She started coding at 27 with no CS degree, so
                  she remembers exactly which parts are confusing, and she teaches those slowly.
                </p>
                <dl className="mt-6 grid max-w-lg grid-cols-3 gap-4">
                  <div>
                    <dt className="text-xs text-gray-400">Years in iOS</dt>
                    <dd className="text-2xl font-semibold text-gray-100 tabular-nums">9</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-400">Apps shipped</dt>
                    <dd className="text-2xl font-semibold text-gray-100 tabular-nums">14</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-400">Students taught</dt>
                    <dd className="text-2xl font-semibold text-gray-100 tabular-nums">1,860</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-gray-100 sm:text-4xl">
                  One price. Everything included.
                </h2>
                <p className="mt-4 text-lg text-gray-400">
                  Pay once, keep the course forever, including every update for new Xcode versions.
                </p>
                <div className="mt-8 rounded-2xl border border-gray-800 p-5">
                  <p className="text-sm text-gray-400">
                    Next cohort starts{' '}
                    <span className="font-medium text-gray-100">{cohortLong}</span>
                  </p>
                  <div
                    className="mt-3 grid grid-cols-4 gap-2 text-center"
                    role="timer"
                    aria-live="off"
                  >
                    <div className="rounded-xl bg-gray-800/60 py-3">
                      <p className="text-2xl font-semibold text-gray-100 tabular-nums sm:text-3xl">
                        {left.d}
                      </p>
                      <p className="text-xs text-gray-400">days</p>
                    </div>
                    <div className="rounded-xl bg-gray-800/60 py-3">
                      <p className="text-2xl font-semibold text-gray-100 tabular-nums sm:text-3xl">
                        {pad(left.h)}
                      </p>
                      <p className="text-xs text-gray-400">hours</p>
                    </div>
                    <div className="rounded-xl bg-gray-800/60 py-3">
                      <p className="text-2xl font-semibold text-gray-100 tabular-nums sm:text-3xl">
                        {pad(left.m)}
                      </p>
                      <p className="text-xs text-gray-400">min</p>
                    </div>
                    <div className="rounded-xl bg-gray-800/60 py-3">
                      <p className="text-2xl font-semibold text-gray-100 tabular-nums sm:text-3xl">
                        {pad(left.s)}
                      </p>
                      <p className="text-xs text-gray-400">sec</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-gray-400">
                    Live calls start with the cohort. Lessons unlock the day you enroll.
                  </p>
                </div>
              </div>
              <div className="rounded-3xl border-2 border-violet-400 bg-gray-900 p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-lg font-semibold text-gray-100">Ship Swift in 30 days</h3>
                  <span className="text-sm text-gray-400">one-time</span>
                </div>
                <p className="mt-4 text-6xl font-semibold tracking-tight text-gray-100 tabular-nums">
                  {price}
                </p>
                <ul className="mt-6 space-y-3 text-gray-300">
                  {included.map((item) => (
                    <li key={item} className="flex gap-3">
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
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="#"
                  className="mt-8 flex items-center justify-center gap-2 rounded-full bg-violet-500 px-6 py-4 text-base font-medium text-white transition hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  Start Day 1 today for {price}
                </a>
                <div className="mt-5 flex gap-3 rounded-2xl bg-gray-800/60 p-4">
                  <svg
                    className="size-6 shrink-0 text-emerald-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.3 7.5 9.5 4.4-1.2 7.5-5.1 7.5-9.5V6L12 3Z" />
                    <path d="m9 12 2 2 4-4" strokeLinecap="round" />
                  </svg>
                  <p className="text-sm text-gray-400">
                    <span className="font-medium text-gray-100">30-day money-back guarantee.</span>{' '}
                    Do the first week. If it's not for you, email us within 30 days and you get all{' '}
                    {price} back. No form, no questions.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-16">
              <h2 className="text-xl font-semibold text-gray-100">Students who shipped</h2>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {testimonials.map((t) => (
                  <li
                    key={t.name}
                    data-reveal
                    className="flex flex-col rounded-3xl border border-gray-800 bg-gray-900 p-6"
                  >
                    <blockquote className="flex-1 text-gray-300">
                      &ldquo;{t.quote}&rdquo;
                    </blockquote>
                    <div className="mt-6 flex items-center gap-3">
                      <span
                        className={`grid size-10 place-items-center rounded-full text-sm font-semibold ${AVATAR_TONES[t.tone]}`}
                        aria-hidden="true"
                      >
                        {t.initials}
                      </span>
                      <p className="text-sm">
                        <span className="block font-medium text-gray-100">{t.name}</span>
                        <span className="text-gray-400">Shipped: {t.shipped}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-16 bg-gray-900/40">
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

        <section className="px-4 py-20 sm:px-6 lg:py-24">
          <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-gray-800 bg-gray-900 px-6 py-16 text-center sm:px-12">
            <div
              className="absolute -top-24 left-1/2 -z-10 size-[420px] -translate-x-1/2 rounded-full bg-violet-600/40 blur-[100px]"
              aria-hidden="true"
            ></div>
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance text-white sm:text-5xl">
              Thirty days from now, your app could be on your phone
            </h2>
            <p className="mx-auto mt-4 max-w-md text-white/60">
              {price} once. Full refund for 30 days if it isn't for you.
            </p>
            <a
              href="#pricing"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-base font-medium text-gray-900 transition hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
            >
              Start Day 1 today for {price}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-gray-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-semibold text-gray-100">Ship Swift</span> &copy; 2026 Okafor
            Learning LLC
          </p>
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
                Refund policy
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-gray-100">
                hello@shipswift.dev
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  )
}
