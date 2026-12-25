import { useEffect, useRef, useState } from 'react'
import type { FormEvent, HTMLAttributes, ReactNode } from 'react'

export type WaitlistBenefit = { stat: string; unit?: string; title: string; body: string; wide?: boolean; accent?: boolean }
export type WaitlistStep = { title: string; body: string; visual: ReactNode }
export type WaitlistLaunchItem = { title: string; body: string }
export type WaitlistQuote = { quote: string; name: string; meta: string }
export type WaitlistFaq = { question: string; answer: string }
export type WaitlistProofStat = { value: string; label: string }

export type WaitlistLandingVariant1Props = Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit'> & {
  brand?: string
  headline?: string
  subhead?: string
  /** Starting count for the ticking "on the list" counter. */
  startCount?: number
  /** Founding price line, e.g. "$8". */
  foundingPrice?: string
  launchDate?: string
  ctaLabel?: string
  proof?: WaitlistProofStat[]
  benefits?: WaitlistBenefit[]
  steps?: WaitlistStep[]
  launchItems?: WaitlistLaunchItem[]
  founder?: { name: string; role: string; initials: string; note: string[] }
  quotes?: WaitlistQuote[]
  faqs?: WaitlistFaq[]
  /** Called with the email after it passes validation. */
  onJoin?: (email: string) => void
}

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-offset-gray-950'
const card = 'w-full max-w-sm rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900'
const row = 'flex items-center justify-between'
const muted = 'text-gray-700 dark:text-gray-300'
const ok = 'text-green-700 dark:text-green-400'

export const DEFAULT_PROOF: WaitlistProofStat[] = [
  { value: '11,000+', label: 'banks, cards and brokerages' },
  { value: '140', label: 'beta testers since June 2026' },
  { value: '0', label: 'ads, and your data is never sold' },
]

export const DEFAULT_BENEFITS: WaitlistBenefit[] = [
  { stat: '30 sec', title: 'A morning check you will actually do', body: "One number for what's safe to spend, one line for what changed overnight. Beta testers opened Northstar 5.2 days a week on average.", wide: true, accent: true },
  { stat: '$41', unit: '/mo', title: 'Forgotten subscriptions found', body: 'The average a beta tester found in their first week.' },
  { stat: '14 days', title: 'Bills seen ahead', body: 'Rent, insurance and card payments show up two weeks before they leave your account.' },
  { stat: '', title: 'Read-only, always', body: 'Northstar can see balances and transactions. It can never move money. Your bank login stays with your bank, and you can disconnect any account in one tap.', wide: true },
]

export const DEFAULT_STEPS: WaitlistStep[] = [
  {
    title: 'Connect your accounts once',
    body: 'Pick your bank, card and brokerage. Most people are set up in under a minute, and Northstar only ever gets read-only access.',
    visual: (
      <div className={card}>
        <p className="text-[13px] font-medium text-gray-900 dark:text-gray-100">Connecting accounts</p>
        <ul className="mt-3 space-y-2.5 text-[13px]">
          <li className={row}><span className={muted}>Harbor CU checking ····4821</span><span className={ok}>Connected</span></li>
          <li className={row}><span className={muted}>Fernway card ····1190</span><span className={ok}>Connected</span></li>
          <li className={row}><span className={muted}>Pillar brokerage</span><span className={ok}>Connected</span></li>
          <li className={row}><span className={muted}>Oakleaf 401(k)</span><span className="text-gray-500 dark:text-gray-400">Syncing…</span></li>
        </ul>
        <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-500 tabular-nums dark:border-gray-800 dark:text-gray-400">4 accounts in 38 seconds</p>
      </div>
    ),
  },
  {
    title: 'Read one page each morning',
    body: "What came in, what went out, and what's safe to spend after the bills you already owe. No charts to decode.",
    visual: (
      <div className={card}>
        <p className="text-[13px] text-gray-500 dark:text-gray-400">Since yesterday</p>
        <ul className="mt-3 space-y-2.5 text-[13px] tabular-nums">
          <li className="flex justify-between"><span className={muted}>Paycheck from Lumen Labs</span><span className={`font-medium ${ok}`}>+$2,940.00</span></li>
          <li className="flex justify-between"><span className={muted}>Groceries, 2 stores</span><span className="font-medium">−$86.31</span></li>
          <li className="flex justify-between"><span className={muted}>Brokerage</span><span className={`font-medium ${ok}`}>+$212.08</span></li>
        </ul>
        <div className="mt-4 rounded-lg bg-violet-50 px-3 py-2.5 dark:bg-violet-400/10">
          <p className="text-xs text-violet-700 dark:text-violet-300">Safe to spend this week</p>
          <p className="text-2xl font-semibold text-gray-950 tabular-nums dark:text-white">$412</p>
        </div>
      </div>
    ),
  },
  {
    title: 'Hear from it only when it matters',
    body: 'A big bill, a price hike, a low balance. Everything else waits for your morning page, so your phone stays quiet.',
    visual: (
      <div className="w-full max-w-sm space-y-2.5">
        <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs text-gray-500 dark:text-gray-400">Northstar · 8:02 AM</p>
          <p className="mt-1 text-[13px] text-gray-900 dark:text-gray-100">Rent of $1,850 leaves Friday. You're covered with $1,362 to spare.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs text-gray-500 dark:text-gray-400">Northstar · Tue</p>
          <p className="mt-1 text-[13px] text-gray-900 dark:text-gray-100">Brightbox TV went from $12.99 to $17.99 this month.</p>
        </div>
        <p className="pt-1 text-center text-xs text-gray-500 tabular-nums dark:text-gray-400">2 alerts this week. That's the average.</p>
      </div>
    ),
  },
]

export const DEFAULT_LAUNCH_ITEMS: WaitlistLaunchItem[] = [
  { title: 'The morning page', body: 'Every account, refreshed by 7 AM your time.' },
  { title: 'Safe-to-spend number', body: 'After bills, savings goals and pending charges.' },
  { title: 'Subscription finder', body: 'Every recurring charge, with its last price change.' },
  { title: 'Bill calendar', body: "Two weeks ahead, with a heads-up if you're short." },
  { title: 'iPhone, Android and web', body: 'One account, synced everywhere.' },
  { title: 'Export any time', body: 'CSV of every transaction. Your data leaves with you.' },
]

export const DEFAULT_FOUNDER = {
  name: 'Maya Okafor',
  role: 'Founder, previously payments at Lumen Labs',
  initials: 'MO',
  note: [
    'I built Northstar after a year of checking five banking apps every Sunday and still getting surprised by my own bills.',
    "I wanted one page that tells me where I stand, then leaves me alone. No budgeting homework, no ads for credit cards. If that sounds like you, I'd love to have you in the first wave.",
  ],
}

export const DEFAULT_QUOTES: WaitlistQuote[] = [
  { quote: 'Found $56 a month in subscriptions I forgot about. It paid for itself in the first week of the beta.', name: 'Jordan R.', meta: 'beta tester since July' },
  { quote: 'The first money app I open because I want to, not because I have to.', name: 'Aisha K.', meta: 'beta tester since June' },
]

export const DEFAULT_FAQS: WaitlistFaq[] = [
  { question: 'When do I get in?', answer: 'Invites go out in waves from March 2027, in the order people joined. Your confirmation email shows your place in line.' },
  { question: 'Is my bank login safe?', answer: "Northstar never sees or stores your bank password. Accounts connect through your bank's own sign-in, with read-only access that you can revoke at any time." },
  { question: 'What does "locked for life" mean?', answer: 'If you join from the waitlist, you pay $8 a month for as long as you keep your account, even if the public price goes up.' },
  { question: 'Can I cancel?', answer: 'Yes, in two taps from settings, and you can export everything first. Leaving the waitlist is one link in any email we send.' },
  { question: 'Which countries are supported?', answer: 'The US, the UK and Canada at launch. The EU follows later in 2027.' },
]

const fmt = (n: number) => n.toLocaleString('en-US')
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

function Star({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5 14.2 9.8 22.5 12l-8.3 2.2L12 22.5l-2.2-8.3L1.5 12l8.3-2.2L12 1.5Z" />
    </svg>
  )
}

function Check() {
  return (
    <svg className="mt-1 size-5 shrink-0 text-violet-600 dark:text-violet-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
    </svg>
  )
}

/**
 * Pre-launch waitlist landing page: email capture with a ticking counter and inline success state,
 * a scroll-driven three-step story (sticky visual, scrolling text), founder note, launch list and FAQ.
 */
export function WaitlistLandingVariant1({
  brand = 'Northstar',
  headline = 'All your money on one calm page.',
  subhead = 'Northstar pulls your bank, card and investment accounts into a single page that refreshes every morning. Check everything in 30 seconds, not six apps.',
  startCount = 2418,
  foundingPrice = '$8',
  launchDate = 'March 2027',
  ctaLabel = 'Get early access',
  proof = DEFAULT_PROOF,
  benefits = DEFAULT_BENEFITS,
  steps = DEFAULT_STEPS,
  launchItems = DEFAULT_LAUNCH_ITEMS,
  founder = DEFAULT_FOUNDER,
  quotes = DEFAULT_QUOTES,
  faqs = DEFAULT_FAQS,
  onJoin,
  className,
  ...props
}: WaitlistLandingVariant1Props) {
  const [count, setCount] = useState(startCount)
  const [joinedEmail, setJoinedEmail] = useState<string | null>(null)
  const [activeStep, setActiveStep] = useState(0)
  const stepRefs = useRef<(HTMLLIElement | null)[]>([])

  // One more person joins every 4 to 9 seconds until the visitor joins.
  useEffect(() => {
    if (joinedEmail || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setTimeout(() => setCount((c) => c + 1), 4000 + Math.random() * 5000)
    return () => window.clearTimeout(id)
  }, [count, joinedEmail])

  // The step crossing the middle of the viewport picks the sticky visual.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActiveStep(stepRefs.current.indexOf(e.target as HTMLLIElement))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    stepRefs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [steps.length])

  const join = (email: string) => {
    setCount((c) => c + 1)
    setJoinedEmail(email)
    onJoin?.(email)
  }

  return (
    <div className={`bg-white font-sans text-gray-900 antialiased dark:bg-gray-950 dark:text-gray-100 ${className ?? ''}`} {...props}>
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur dark:border-gray-900 dark:bg-gray-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <a href="#" className="flex items-center gap-2 text-[15px] font-semibold text-gray-900 dark:text-gray-100">
            <Star className="size-6 text-violet-600 dark:text-violet-400" />
            {brand}
          </a>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-7 text-sm text-gray-600 dark:text-gray-400">
              {[['#how', 'How it works'], ['#launch', 'At launch'], ['#founder', 'Founder note'], ['#faq', 'FAQ']].map(([href, label]) => (
                <li key={href}><a href={href} className="hover:text-gray-900 dark:hover:text-gray-100">{label}</a></li>
              ))}
            </ul>
          </nav>
          <a href="#join" className={`rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-100 dark:hover:bg-gray-900 ${ring}`}>Join the waitlist</a>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pt-16 lg:pb-20">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-gray-200 py-1 pr-3 pl-1 text-[13px] text-gray-600 dark:border-gray-800 dark:text-gray-400">
              <span className="flex -space-x-1" aria-hidden="true">
                <span className="grid size-7 place-items-center rounded-full bg-violet-100 text-[10px] font-semibold text-violet-700 ring-2 ring-white dark:bg-violet-400/20 dark:text-violet-300 dark:ring-gray-950">JR</span>
                <span className="grid size-7 place-items-center rounded-full bg-gray-200 text-[10px] font-semibold text-gray-700 ring-2 ring-white dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-950">AK</span>
                <span className="grid size-7 place-items-center rounded-full bg-violet-200 text-[10px] font-semibold text-violet-800 ring-2 ring-white dark:bg-violet-400/30 dark:text-violet-200 dark:ring-gray-950">LT</span>
              </span>
              <span><span className="font-semibold text-gray-900 tabular-nums dark:text-gray-100">{fmt(count)}</span> people on the list</span>
            </p>
            <h1 className="mt-5 text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-gray-950 sm:text-5xl lg:text-[56px] dark:text-white">{headline}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600 dark:text-gray-400">{subhead}</p>
            <JoinForm id="join" variant="hero" ctaLabel={ctaLabel} joinedEmail={joinedEmail} position={count} launchDate={launchDate} help={`Free to join, no card. Founding price ${foundingPrice}/mo, locked for life.`} onJoin={join} />
          </div>

          <div className="lg:col-span-6" role="img" aria-label={`Preview of the ${brand} page`}>
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-2 dark:border-gray-800 dark:bg-gray-900/60">
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center justify-between text-[13px] text-gray-500 dark:text-gray-400"><span>Good morning, Sam</span><span className="tabular-nums">Thu, Mar 4</span></div>
                <p className="mt-5 text-[13px] text-gray-500 dark:text-gray-400">Safe to spend this week</p>
                <p className="mt-1 text-4xl font-semibold tracking-tight text-gray-950 tabular-nums dark:text-white">$412</p>
                <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">After rent, 3 bills and your $300 savings goal</p>
                <svg className="mt-5 h-16 w-full" viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 52 L25 48 L50 50 L75 41 L100 44 L125 36 L150 38 L175 29 L200 31 L225 22 L250 24 L275 15 L300 12" fill="none" className="stroke-violet-600 dark:stroke-violet-400" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  <path d="M0 52 L25 48 L50 50 L75 41 L100 44 L125 36 L150 38 L175 29 L200 31 L225 22 L250 24 L275 15 L300 12 L300 64 L0 64Z" className="fill-violet-600/10 dark:fill-violet-400/10" />
                </svg>
                <div className="mt-1 flex justify-between text-xs text-gray-500 tabular-nums dark:text-gray-400"><span>Net worth, 12 months</span><span className="font-medium text-gray-900 dark:text-gray-100">$48,210 <span className="text-green-700 dark:text-green-400">+9.4%</span></span></div>
                <ul className="mt-5 divide-y divide-gray-100 border-t border-gray-100 text-sm dark:divide-gray-800 dark:border-gray-800">
                  <li className="flex items-center justify-between py-2.5"><span className={muted}>Harbor CU checking</span><span className="font-medium tabular-nums">$3,212.40</span></li>
                  <li className="flex items-center justify-between py-2.5"><span className={muted}>Fernway card</span><span className="font-medium tabular-nums">−$684.17</span></li>
                  <li className="flex items-center justify-between py-2.5"><span className={muted}>Pillar brokerage</span><span className="font-medium tabular-nums">$31,940.00</span></li>
                  <li className="flex items-center justify-between py-2.5"><span className={muted}>Rent leaves Friday</span><span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 tabular-nums dark:bg-gray-800 dark:text-gray-300">$1,850 · covered</span></li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section aria-label={`Why people trust ${brand}`} className="border-y border-gray-100 bg-gray-50 dark:border-gray-900 dark:bg-gray-900/40">
          <ul className="mx-auto grid max-w-6xl gap-4 px-4 py-6 text-sm text-gray-600 sm:grid-cols-3 sm:px-6 dark:text-gray-400">
            {proof.map((p) => (
              <li key={p.label} className="flex items-center gap-3"><span className="text-lg font-semibold text-gray-950 tabular-nums dark:text-white">{p.value}</span> {p.label}</li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-gray-950 sm:text-4xl dark:text-white">Know where you stand without opening a spreadsheet.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {benefits.map((b) => (
              <article key={b.title} className={`rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 ${b.wide ? 'md:col-span-2' : ''}`}>
                {b.stat ? (
                  <p className={`text-5xl font-semibold tracking-tight tabular-nums ${b.accent ? 'text-violet-600 dark:text-violet-400' : 'text-gray-950 dark:text-white'}`}>
                    {b.stat}
                    {b.unit && <span className="text-2xl text-gray-500 dark:text-gray-400">{b.unit}</span>}
                  </p>
                ) : (
                  <svg className="size-6 text-violet-600 dark:text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
                )}
                <h3 className="mt-4 text-lg font-semibold text-gray-950 dark:text-white">{b.title}</h3>
                <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-gray-600 dark:text-gray-400">{b.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-16 border-t border-gray-100 dark:border-gray-900">
          <div className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:pt-24">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-gray-950 sm:text-4xl dark:text-white">Three steps, then it runs on its own.</h2>
          </div>
          <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:pb-24">
            <div className="sticky top-16 z-10 bg-white pt-6 pb-4 lg:top-24 lg:self-start lg:bg-transparent lg:pt-12 dark:bg-gray-950 lg:dark:bg-transparent">
              <div className="relative h-64 overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 sm:h-80 lg:h-[420px] dark:border-gray-800 dark:bg-gray-900/60" aria-live="polite">
                <div className="absolute top-4 left-4 flex gap-1.5" aria-hidden="true">
                  {steps.map((s, i) => (
                    <span key={s.title} className={`h-1 w-6 rounded-full transition-colors ${i <= activeStep ? 'bg-violet-600 dark:bg-violet-400' : 'bg-gray-200 dark:bg-gray-800'}`} />
                  ))}
                </div>
                {steps.map((s, i) => (
                  <div key={s.title} aria-hidden={i !== activeStep} className={`absolute inset-0 flex items-center justify-center p-5 transition duration-500 motion-reduce:transition-none sm:p-8 ${i === activeStep ? 'opacity-100' : 'pointer-events-none translate-y-2 scale-[.98] opacity-0'}`}>
                    {s.visual}
                  </div>
                ))}
              </div>
            </div>
            <ol className="lg:pt-12">
              {steps.map((s, i) => (
                <li key={s.title} ref={(el) => { stepRefs.current[i] = el }} className={`flex min-h-[52vh] flex-col justify-center py-8 transition-opacity lg:min-h-[66vh] ${i === activeStep ? '' : 'opacity-40'}`}>
                  <p className="text-sm font-medium text-violet-600 tabular-nums dark:text-violet-400">Step {i + 1}</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight text-gray-950 dark:text-white">{s.title}</h3>
                  <p className="mt-3 max-w-md text-[17px] leading-relaxed text-gray-600 dark:text-gray-400">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="launch" className="scroll-mt-16 border-t border-gray-100 bg-gray-50 dark:border-gray-900 dark:bg-gray-900/40">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-semibold tracking-tight text-balance text-gray-950 sm:text-4xl dark:text-white">What you get at launch</h2>
              <p className="mt-4 text-[17px] leading-relaxed text-gray-600 dark:text-gray-400">Invites go out in waves from {launchDate}, in the order people joined.</p>
              <div className="mt-8 rounded-2xl border border-violet-200 bg-white p-6 dark:border-violet-400/30 dark:bg-gray-900">
                <p className="text-sm text-gray-600 dark:text-gray-400">Founding price</p>
                <p className="mt-1 text-4xl font-semibold tracking-tight text-gray-950 tabular-nums dark:text-white">{foundingPrice}<span className="text-lg font-normal text-gray-500 dark:text-gray-400">/mo, locked for life</span></p>
                <p className="mt-3 text-[15px] text-gray-600 dark:text-gray-400">Joining is free. You pay nothing until your invite arrives, and only if you stay. Cancel any time.</p>
              </div>
            </div>
            <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:col-span-7 lg:pt-2">
              {launchItems.map((item) => (
                <li key={item.title} className="flex gap-3"><Check /><div><p className="font-medium text-gray-950 dark:text-white">{item.title}</p><p className="mt-1 text-[15px] text-gray-600 dark:text-gray-400">{item.body}</p></div></li>
              ))}
            </ul>
          </div>
        </section>

        <section id="founder" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:px-6 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12">
            <figure className="lg:col-span-7">
              <blockquote className="space-y-4 text-xl leading-relaxed text-gray-800 dark:text-gray-200">
                {founder.note.map((p, i) => (
                  <p key={i} className={i > 0 ? 'text-[17px] text-gray-600 dark:text-gray-400' : undefined}>{p}</p>
                ))}
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700 dark:bg-violet-400/20 dark:text-violet-300" aria-hidden="true">{founder.initials}</span>
                <span><span className="block font-medium text-gray-950 dark:text-white">{founder.name}</span><span className="block text-sm text-gray-500 dark:text-gray-400">{founder.role}</span></span>
              </figcaption>
            </figure>
            <div className="grid content-start gap-4 lg:col-span-5">
              {quotes.map((q) => (
                <figure key={q.name} className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800">
                  <blockquote className="text-[15px] leading-relaxed text-gray-700 dark:text-gray-300">"{q.quote}"</blockquote>
                  <figcaption className="mt-3 text-sm text-gray-500 dark:text-gray-400">{q.name}, {q.meta}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-16 border-t border-gray-100 dark:border-gray-900">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 className="text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl dark:text-white">Questions</h2>
            <div className="mt-8 divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800">
              {faqs.map((f) => (
                <details key={f.question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium text-gray-950 dark:text-white [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <svg className="size-5 shrink-0 text-gray-400 transition-transform group-open:rotate-45" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 4a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2h-4v4a1 1 0 1 1-2 0v-4H5a1 1 0 1 1 0-2h4V5a1 1 0 0 1 1-1Z" /></svg>
                  </summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-gray-600 dark:text-gray-400">{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6 lg:pb-24">
          <div className="mx-auto max-w-6xl rounded-3xl bg-gray-950 px-6 py-14 text-center sm:px-12 sm:py-16 dark:border dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mx-auto max-w-xl text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">Get your calm page first.</h2>
            <p className="mx-auto mt-4 max-w-md text-[17px] text-gray-400"><span className="font-medium text-white tabular-nums">{fmt(count)}</span> people are already in line. Founding members keep {foundingPrice}/mo for life.</p>
            <JoinForm id="join-final" variant="final" ctaLabel={ctaLabel} joinedEmail={joinedEmail} position={count} launchDate={launchDate} help="Free to join, no card. Unsubscribe in one click." onJoin={join} />
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-100 dark:border-gray-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-gray-400">
          <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-gray-100">
            <Star className="size-5 text-violet-600 dark:text-violet-400" />
            {brand}
            <span className="font-normal text-gray-500 dark:text-gray-400">· Made in Toronto</span>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {['Privacy', 'Security', 'Terms', 'hello@northstar.money'].map((l) => (
              <li key={l}><a href="#" className="hover:text-gray-900 dark:hover:text-gray-100">{l}</a></li>
            ))}
          </ul>
          <p className="tabular-nums">&copy; 2026 Northstar Money Inc.</p>
        </div>
      </footer>
    </div>
  )
}

type JoinFormProps = {
  id: string
  variant: 'hero' | 'final'
  ctaLabel: string
  help: string
  joinedEmail: string | null
  position: number
  launchDate: string
  onJoin: (email: string) => void
}

function JoinForm({ id, variant, ctaLabel, help, joinedEmail, position, launchDate, onJoin }: JoinFormProps) {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const inputId = `${id}-email`
  const hero = variant === 'hero'

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!isEmail(value.trim())) {
      setInvalid(true)
      return
    }
    onJoin(value.trim())
  }

  if (joinedEmail) {
    return hero ? (
      <div id={id} role="status" className="mt-8 flex max-w-md items-start gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 dark:border-violet-400/30 dark:bg-violet-400/10">
        <svg className="mt-0.5 size-5 shrink-0 text-violet-600 dark:text-violet-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.7-9.3a1 1 0 0 0-1.4-1.4L9 10.6 7.7 9.3a1 1 0 0 0-1.4 1.4l2 2a1 1 0 0 0 1.4 0l4-4Z" clipRule="evenodd" /></svg>
        <p className="text-[15px] text-gray-900 dark:text-gray-100"><span className="font-semibold">You're #<span className="tabular-nums">{fmt(position)}</span>.</span> <span className="text-gray-600 dark:text-gray-300">We'll email <span className="font-medium text-gray-900 dark:text-gray-100">{joinedEmail}</span> when your invite is ready, starting {launchDate}.</span></p>
      </div>
    ) : (
      <div role="status" className="mx-auto mt-8 max-w-md rounded-xl border border-violet-400/30 bg-violet-400/10 p-4 text-center text-[15px] text-gray-100"><span className="font-semibold">You're #<span className="tabular-nums">{fmt(position)}</span>.</span> We'll email <span className="font-medium text-white">{joinedEmail}</span> when your invite is ready.</div>
    )
  }

  return (
    <form id={id} onSubmit={submit} noValidate className={hero ? 'mt-8 max-w-md scroll-mt-28' : 'mx-auto mt-8 max-w-md text-left'}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={inputId} className="sr-only">Email address</label>
        <input
          id={inputId}
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={value}
          aria-invalid={invalid || undefined}
          aria-describedby={`${inputId}-help`}
          onChange={(e) => { setValue(e.target.value); setInvalid(false) }}
          className={
            hero
              ? 'h-12 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3.5 text-[15px] text-gray-900 placeholder:text-gray-400 focus:border-violet-600 focus:ring-violet-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-violet-400 dark:focus:ring-violet-400'
              : 'h-12 min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-900 px-3.5 text-[15px] text-white placeholder:text-gray-500 focus:border-violet-400 focus:ring-violet-400 dark:bg-gray-950'
          }
        />
        <button
          type="submit"
          className={
            hero
              ? `h-12 rounded-lg bg-violet-600 px-5 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-violet-700 dark:bg-violet-400 dark:text-gray-950 dark:hover:bg-violet-300 ${ring}`
              : 'h-12 rounded-lg bg-violet-500 px-5 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none dark:bg-violet-400 dark:text-gray-950 dark:hover:bg-violet-300'
          }
        >
          {ctaLabel}
        </button>
      </div>
      <p id={`${inputId}-help`} className={`mt-3 text-[13px] ${hero ? '' : 'text-center'} ${invalid ? 'text-red-600' : hero ? 'text-gray-500 dark:text-gray-400' : 'text-gray-400'}`}>
        {invalid ? 'Enter an email like name@example.com.' : help}
      </p>
    </form>
  )
}
