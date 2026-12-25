import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

export type RunStep = { title: string; detail: string }
export type Benefit = { stat: string; title: string; body: string; wide?: boolean }
export type HowStep = { title: string; body: string }
export type Plan = { name: string; blurb: string; monthly: number; yearly: number; unit: string; features: string[]; cta: string; featured?: boolean }
export type Testimonial = { quote: string; name: string; role: string; initials: string; tone: 'amber' | 'sky' | 'emerald' | 'rose' }
export type Faq = { q: string; a: string }

export type AgentProductLandingVariant1DarkProps = {
  brandName?: string
  headline?: string
  subhead?: string
  ctaLabel?: string
  proofCount?: string
  rating?: string
  reviewCount?: string
  customers?: string[]
  runSteps?: RunStep[]
  draft?: { title: string; body: string }
  benefits?: Benefit[]
  howSteps?: HowStep[]
  plans?: Plan[]
  testimonials?: Testimonial[]
  faqs?: Faq[]
  onStart?: () => void
  onPublish?: (draft: { title: string; body: string }) => void
  className?: string
}

const DEFAULT_RUN_STEPS: RunStep[] = [
  { title: 'Read merged PR #2184', detail: '“Add SAML sign-in for Team workspaces” · 14 files · Dana Okafor' },
  { title: 'Matched roadmap item Enterprise SSO', detail: '94% match on title, labels and linked issue KST-412' },
  { title: 'Moved it from Building to Shipped', detail: '41 customers asked for this; they get the update when you publish' },
  { title: 'Drafted the changelog entry', detail: '' },
]

const DEFAULT_DRAFT = {
  title: 'SAML single sign-on for Team workspaces',
  body: 'Team workspaces can now sign in with any SAML 2.0 identity provider. Turn it on in Settings → Security, and new members join with their work account.',
}

const DEFAULT_CUSTOMERS = ['Northwind', 'Lumen', 'Copperline', 'Fieldnote', 'Harbor&Co', 'basalt']

const DEFAULT_BENEFITS: Benefit[] = [
  { stat: '4 hours', title: 'back every week, per product manager', body: 'You review a finished draft instead of a blank page and a list of 40 merged PRs.', wide: true },
  { stat: '90 sec', title: 'from merge to roadmap', body: 'The board moves when the code ships, so it is never a month out of date.' },
  { stat: '1 click', title: 'to approve, edit or skip', body: 'Kestrel drafts and a person publishes. Every entry has an owner.' },
  { stat: '38%', title: 'digest open rate', body: 'Customers get a monthly email of what shipped, with the things they asked for on top.' },
  { stat: '2 min', title: 'to connect', body: 'Link your Git host and issue tracker. Kestrel learns your roadmap from the items you already have.' },
]

const DEFAULT_HOW_STEPS: HowStep[] = [
  { title: 'Connect your repo and tracker', body: 'Kestrel reads PR titles, descriptions, labels and linked issues. It never stores your source code.' },
  { title: 'It matches each merge to the roadmap', body: "When a PR closes out an item, Kestrel moves the card and drafts a note in your team's voice." },
  { title: 'You approve, and it publishes', body: 'The entry goes to your changelog page, the customers who asked, and Slack.' },
]

const DEFAULT_PLANS: Plan[] = [
  { name: 'Free', blurb: 'For a side project or a first look.', monthly: 0, yearly: 0, unit: 'forever', features: ['1 roadmap, 1 repo', '30 agent runs a month', 'Public changelog page'], cta: 'Start free' },
  { name: 'Pro', blurb: 'For a product team shipping every week.', monthly: 29, yearly: 24, unit: 'per seat / month', features: ['Unlimited roadmaps and repos', 'Unlimited agent runs', 'Customer digest emails', 'Custom domain for your changelog'], cta: 'Start 14-day Pro trial', featured: true },
  { name: 'Team', blurb: 'For companies with several products.', monthly: 99, yearly: 82, unit: 'per seat / month', features: ['Everything in Pro', 'SAML SSO and audit log', 'Approval rules per product', 'Priority support, 4-hour reply'], cta: 'Talk to us about Team' },
]

const DEFAULT_TESTIMONIALS: Testimonial[] = [
  { quote: 'Our changelog went from once a quarter to every Friday. I approve the drafts on my phone between meetings.', name: 'Dana Okafor', role: 'Head of Product, Northwind', initials: 'DO', tone: 'amber' },
  { quote: 'Support stopped asking engineering whether a fix had shipped. The roadmap answers it, and it is always right.', name: 'Marco Ruiz', role: 'Support Lead, Copperline', initials: 'MR', tone: 'sky' },
  { quote: 'The digest email brought 212 churned accounts back to look at what changed. Eleven of them came back.', name: 'Jia Lin', role: 'Growth PM, Lumen', initials: 'JL', tone: 'emerald' },
]

const DEFAULT_FAQS: Faq[] = [
  { q: 'Can Kestrel publish something on its own?', a: 'Only if you turn that on. By default every draft waits for a person with approve rights. You can let small fixes auto-publish per label on the Team plan.' },
  { q: 'What does it read from my repository?', a: 'Pull request titles, descriptions, labels, linked issues and the list of changed files. Kestrel does not clone or store your source code.' },
  { q: 'How does it know which roadmap item a PR belongs to?', a: 'It uses linked issues first, then labels and wording. Under 80% confidence it asks you instead of guessing, and it learns from each correction.' },
  { q: 'Can I bring my existing changelog?', a: 'Yes. Import from Markdown files or an RSS feed, and Kestrel keeps your old URLs working.' },
  { q: 'What happens at the end of the Pro trial?', a: 'You move to Free unless you add a card. Your roadmap, changelog and history stay exactly where they are.' },
]

const TONES: Record<Testimonial['tone'], string> = {
  amber: 'bg-amber-500/15 text-amber-200',
  sky: 'bg-sky-500/15 text-sky-200',
  emerald: 'bg-emerald-500/15 text-emerald-200',
  rose: 'bg-rose-500/15 text-rose-200',
}

const CSS = `
.kst-glow { position: relative; isolation: isolate; }
.kst-glow::before, .kst-glow::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; transition: opacity 0.3s; }
.kst-glow::before { z-index: -1; background: radial-gradient(360px circle at var(--x, 50%) var(--y, -50%), rgb(167 139 250 / 0.08), transparent 65%); }
.kst-glow::after { padding: 1px; background: radial-gradient(240px circle at var(--x, 50%) var(--y, -50%), rgb(167 139 250 / 0.6), transparent 70%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
.kst-bento:hover .kst-glow::after { opacity: 1; }
.kst-glow:hover::before { opacity: 1; }
.kst-reveal { transition: opacity 0.6s ease, transform 0.6s ease; }
.kst-js .kst-reveal:not(.is-in) { opacity: 0; transform: translateY(16px); }
.kst-step { transition: opacity 0.35s ease; }
.kst-step[data-state='pending'] { opacity: 0.45; }
.kst-caret::after { content: ''; display: inline-block; width: 1px; height: 1em; margin-left: 1px; vertical-align: -2px; background: currentColor; animation: kst-blink 1s steps(1) infinite; }
@keyframes kst-blink { 50% { opacity: 0; } }
@keyframes kst-spin { to { transform: rotate(360deg); } }
.kst-spin { animation: kst-spin 0.9s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .kst-reveal, .kst-step, .kst-glow::before, .kst-glow::after { transition: none; }
  .kst-js .kst-reveal:not(.is-in) { opacity: 1; transform: none; }
  .kst-spin, .kst-caret::after { animation: none; }
}`

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'
const ringOffset = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none'

type StepState = 'pending' | 'running' | 'done'
type RunPhase = 'running' | 'waiting' | 'published'

function Logo({ size = 'size-7' }: { size?: string }) {
  return (
    <svg className={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" className="fill-violet-500" />
      <path d="M7 19.5 14 8l3.2 5.3L21 9.5l-4.4 10H13.8l1.6-3.6-1.4-2.3-3.3 5.9Z" fill="#fff" />
    </svg>
  )
}

function Check() {
  return (
    <svg className="mt-0.5 size-4 shrink-0 text-violet-400" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  )
}

function Dot({ state }: { state: StepState }) {
  if (state === 'pending') return <span className="size-2 rounded-full bg-gray-600" />
  if (state === 'running')
    return (
      <svg className="kst-spin size-4 text-violet-400" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity=".2" strokeWidth="2" />
        <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  return (
    <svg className="size-5 text-violet-400" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      <path d="m6.5 10.2 2.4 2.4 4.6-5" fill="none" stroke='#0e0e0f' strokeWidth='1.8' strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Copy-and-own Tailwind landing page for an AI agent product. The hero plays a scripted agent run
 * (steps tick, the changelog draft types itself, then waits for approval), the benefit bento has a
 * cursor-following glow, and the page includes tabs, a monthly/yearly price toggle and an FAQ.
 */
export function AgentProductLandingVariant1Dark({
  brandName = 'Kestrel',
  headline = 'The roadmap that updates itself from your pull requests',
  subhead = 'Kestrel reads every merged PR, moves the matching roadmap item and drafts the changelog entry. You approve it in one click and get back about 4 hours a week.',
  ctaLabel = 'Start free, no card',
  proofCount = '1,900 product teams',
  rating = '4.8/5',
  reviewCount = '312',
  customers = DEFAULT_CUSTOMERS,
  runSteps = DEFAULT_RUN_STEPS,
  draft = DEFAULT_DRAFT,
  benefits = DEFAULT_BENEFITS,
  howSteps = DEFAULT_HOW_STEPS,
  plans = DEFAULT_PLANS,
  testimonials = DEFAULT_TESTIMONIALS,
  faqs = DEFAULT_FAQS,
  onStart,
  onPublish,
  className = '',
}: AgentProductLandingVariant1DarkProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const bentoRef = useRef<HTMLDivElement>(null)
  const [states, setStates] = useState<StepState[]>(() => runSteps.map(() => 'pending'))
  const [typed, setTyped] = useState(0)
  const [phase, setPhase] = useState<RunPhase>('running')
  const [runKey, setRunKey] = useState(0)
  const [tab, setTab] = useState(0)
  const [yearly, setYearly] = useState(false)

  // Scroll-in reveals
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes = root.querySelectorAll('.kst-reveal')
    if (reduce || !('IntersectionObserver' in window)) return
    root.classList.add('kst-js')
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in')
          io.unobserve(e.target)
        }
      })
    }, { rootMargin: '0px 0px -10% 0px' })
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  // Scripted agent run: three steps tick, the draft types itself, then it waits for approval
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const last = runSteps.length - 1
    if (reduce) {
      setStates(runSteps.map(() => 'done'))
      setTyped(draft.body.length)
      setPhase('waiting')
      return
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))
    const mark = (i: number, s: StepState) => setStates((prev) => prev.map((v, j) => (j === i ? s : v)))
    setStates(runSteps.map(() => 'pending'))
    setTyped(0)
    setPhase('running')
    let t = 400
    for (let i = 0; i < last; i++) {
      later(() => mark(i, 'running'), t)
      later(() => mark(i, 'done'), t + 1000)
      t += 1200
    }
    later(() => mark(last, 'running'), t)
    for (let c = 1; c <= draft.body.length; c++) later(() => setTyped(c), t + 300 + c * 22)
    t += 300 + draft.body.length * 22 + 300
    later(() => {
      mark(last, 'done')
      setPhase('waiting')
    }, t)
    later(() => setRunKey((k) => k + 1), t + 7000)
    return () => timers.forEach(clearTimeout)
  }, [runKey, runSteps, draft.body])

  function publish() {
    if (phase === 'published') return setRunKey((k) => k + 1)
    setPhase('published')
    onPublish?.(draft)
  }

  function glow(e: ReactPointerEvent<HTMLDivElement>) {
    bentoRef.current?.querySelectorAll<HTMLElement>('.kst-glow').forEach((card) => {
      const r = card.getBoundingClientRect()
      card.style.setProperty('--x', `${e.clientX - r.left}px`)
      card.style.setProperty('--y', `${e.clientY - r.top}px`)
    })
  }

  const statusTone =
    phase === 'published' ? ['bg-emerald-500/10 text-emerald-300', 'bg-emerald-400', 'Published'] : phase === 'waiting' ? ['bg-amber-500/10 text-amber-300', 'bg-amber-400', 'Needs approval'] : ['bg-violet-400/10 text-violet-300', 'bg-violet-400', 'Running']
  const lastStep = runSteps.length - 1
  const tabs = ['Roadmap', 'Changelog', 'Customer digest']

  return (
    <div ref={rootRef} className={`dark bg-gray-950 font-sans text-gray-100 antialiased ${className}`}>
      <style>{CSS}</style>

      <header className="sticky top-0 z-40 border-b border-gray-800 bg-gray-950/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6" aria-label="Main">
          <a href="#" className="flex items-center gap-2 text-[15px] font-semibold text-gray-100">
            <Logo />
            {brandName}
          </a>
          <ul className="hidden items-center gap-6 text-sm text-gray-400 md:flex">
            <li><a href="#how" className="hover:text-gray-100">How it works</a></li>
            <li><a href="#product" className="hover:text-gray-100">Product</a></li>
            <li><a href="#pricing" className="hover:text-gray-100">Pricing</a></li>
            <li><a href="#faq" className="hover:text-gray-100">FAQ</a></li>
          </ul>
          <div className="ml-auto flex items-center gap-4">
            <a href="#" className="hidden text-sm text-gray-400 hover:text-gray-100 sm:block">Sign in</a>
            <a href="#start" onClick={onStart} className="rounded-lg bg-violet-400 px-3.5 py-2 text-sm font-medium text-gray-950 hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none">Start free</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1fr_31rem] lg:pt-16 lg:pb-20" aria-labelledby="kst-hero-title">
          <div>
            <h1 id="kst-hero-title" className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance text-gray-100 sm:text-5xl">{headline}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-gray-400">{subhead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#start" onClick={onStart} className="rounded-lg bg-violet-400 px-5 py-3 text-[15px] font-medium text-gray-950 shadow-sm hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none">{ctaLabel}</a>
              <a href="#how" className="text-[15px] font-medium text-gray-300 hover:text-gray-100">See how it works <span aria-hidden="true">→</span></a>
            </div>
            <div className="mt-8 flex items-center gap-3">
              <div className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                {testimonials.slice(0, 4).map((t) => (
                  <span key={t.name} className={`flex size-8 items-center justify-center rounded-full text-[11px] font-medium ring-2 ring-gray-950 ${TONES[t.tone]}`}>{t.initials}</span>
                ))}
              </div>
              <p className="text-sm text-gray-400"><span className="font-medium text-gray-100 tabular-nums">{proofCount}</span> ship with {brandName} · <span className="tabular-nums">{rating}</span> from <span className="tabular-nums">{reviewCount}</span> reviews</p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-800 bg-gray-900 shadow-sm" role="region" aria-label={`Example ${brandName} run`}>
            <div className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-100">Run on merge to <span className="font-mono text-[13px]">main</span></p>
                <p className="mt-0.5 truncate text-xs text-gray-400"><span className="font-mono">run_1284</span> · northwind/web · triggered 2:14 PM</p>
              </div>
              <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${statusTone[0]}`}>
                <span className={`size-1.5 rounded-full ${statusTone[1]}`} />
                {statusTone[2]}
              </span>
            </div>
            <ol className="space-y-4 px-4 py-4 text-[13px]">
              {runSteps.map((s, i) => (
                <li key={s.title} className="kst-step flex gap-3" data-state={states[i]}>
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center"><Dot state={states[i] ?? 'pending'} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-100">{s.title}</p>
                    {s.detail && <p className="mt-0.5 text-gray-400">{s.detail}</p>}
                    {i === lastStep && (
                      <div className="mt-2 rounded-lg border border-gray-800 bg-gray-800/40 p-3">
                        <p className="text-[13px] font-medium text-gray-100">{draft.title}</p>
                        <p className={`mt-1 min-h-[3.75rem] text-gray-400 ${states[i] === 'running' ? 'kst-caret' : ''}`}>{draft.body.slice(0, typed)}</p>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-800 px-4 py-3">
              <p className="text-xs text-gray-400" aria-live="polite">
                {phase === 'published' ? 'Published to northwind.app/changelog and sent to 41 customers.' : phase === 'waiting' ? 'Waiting for your approval. Nothing publishes without you.' : `${brandName} is working. Nothing publishes without you.`}
              </p>
              <div className="flex gap-2">
                <button type="button" className={`rounded-md border border-gray-800 px-3 py-1.5 text-[13px] font-medium text-gray-300 hover:bg-gray-900/50 ${ring}`}>Edit</button>
                <button type="button" onClick={publish} disabled={phase === 'running'} className="rounded-md bg-violet-400 px-3 py-1.5 text-[13px] font-medium text-gray-950 hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none disabled:opacity-40">
                  {phase === 'published' ? 'Run it again' : 'Approve and publish'}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-gray-800 bg-gray-900/50" aria-label="Customers">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-8 sm:px-6 md:flex-row md:justify-between">
            <p className="text-sm text-gray-400">Roadmaps at these teams update themselves</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[15px] font-semibold tracking-tight text-gray-500">
              {customers.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24" aria-labelledby="kst-benefits-title">
          <div className="kst-reveal max-w-2xl">
            <h2 id="kst-benefits-title" className="text-3xl font-semibold tracking-tight text-gray-100">Stop writing release notes by hand</h2>
            <p className="mt-3 text-lg text-gray-400">Your team already describes every change in its pull requests. {brandName} turns that into a roadmap your customers can trust.</p>
          </div>
          <div ref={bentoRef} onPointerMove={glow} className="kst-bento kst-reveal mt-10 grid gap-4 md:grid-cols-6">
            {benefits.map((b) => (
              <article key={b.title} className={`kst-glow rounded-xl border border-gray-800 bg-gray-900 p-6 ${b.wide ? 'md:col-span-4' : 'md:col-span-2'}`}>
                <p className="text-4xl font-semibold tracking-tight text-gray-100 tabular-nums">{b.stat}</p>
                <h3 className="mt-2 font-medium text-gray-100">{b.title}</h3>
                <p className="mt-1 max-w-md text-sm text-gray-400">{b.body}</p>
                {b.wide && (
                  <dl className="mt-6 space-y-3 text-[13px]">
                    <div>
                      <div className="flex justify-between text-gray-400"><dt>Release notes by hand</dt><dd className="tabular-nums">4h 10m / week</dd></div>
                      <div className="mt-1.5 h-2 rounded-full bg-gray-800"><div className="h-2 w-full rounded-full bg-gray-600" /></div>
                    </div>
                    <div>
                      <div className="flex justify-between text-gray-400"><dt>Reviewing {brandName} drafts</dt><dd className="font-medium text-violet-300 tabular-nums">12m / week</dd></div>
                      <div className="mt-1.5 h-2 rounded-full bg-gray-800"><div className="h-2 w-[5%] rounded-full bg-violet-400" /></div>
                    </div>
                  </dl>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-16 border-t border-gray-800 bg-gray-900/50" aria-labelledby="kst-how-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 id="kst-how-title" className="kst-reveal text-3xl font-semibold tracking-tight text-gray-100">How a merge becomes a release note</h2>
            <ol className="kst-reveal mt-10 grid gap-4 md:grid-cols-3">
              {howSteps.map((s, i) => (
                <li key={s.title} className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                  <svg className="size-6 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {i === 0 ? <><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="12" r="2.5" /><path d="M6 8.5v7M8.5 6h3a4 4 0 0 1 4 4v-.5" /></> : i === 1 ? <><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="10" rx="1.5" /><rect x="17" y="4" width="4" height="7" rx="1.5" /></> : <path d="M4 12.5 9 17.5 20 6.5" />}
                  </svg>
                  <h3 className="mt-4 font-medium text-gray-100">{s.title}</h3>
                  <p className="mt-1 text-sm text-gray-400">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="product" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:px-6 lg:py-24" aria-labelledby="kst-product-title">
          <div className="kst-reveal max-w-2xl">
            <h2 id="kst-product-title" className="text-3xl font-semibold tracking-tight text-gray-100">One merge, three places updated</h2>
            <p className="mt-3 text-lg text-gray-400">The same approved entry lands on your roadmap, your public changelog and your customers&apos; inbox.</p>
          </div>
          <div className="kst-reveal mt-10 rounded-xl border border-gray-800 bg-gray-900">
            <div role="tablist" aria-label="Where the update lands" className="flex gap-1 overflow-x-auto border-b border-gray-800 p-2">
              {tabs.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  id={`kst-t-${i}`}
                  aria-controls={`kst-p-${i}`}
                  aria-selected={tab === i}
                  tabIndex={tab === i ? 0 : -1}
                  onClick={() => setTab(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') setTab((i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length)
                  }}
                  className="rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap text-gray-400 hover:text-gray-100 aria-selected:bg-gray-800 aria-selected:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                >
                  {label}
                </button>
              ))}
            </div>
            <div id="kst-p-0" role="tabpanel" aria-labelledby="kst-t-0" hidden={tab !== 0} className="grid gap-4 p-4 sm:grid-cols-3 sm:p-6">
              {[
                ['Next', [['Usage-based billing', '28 requests'], ['Audit log export', '17 requests'], ['Mobile offline mode', '9 requests']]],
                ['Building', [['Custom domains', '2 of 3 PRs merged'], ['Bulk invite by CSV', '1 of 4 PRs merged']]],
                ['Shipped', [['Enterprise SSO', ''], ['Dark mode', 'Dec 9'], ['Slack threads sync', 'Nov 27']]],
              ].map(([col, cards]) => (
                <div key={col as string}>
                  <p className="flex items-center justify-between text-xs font-medium text-gray-400">{col as string} <span className="tabular-nums">{col === 'Shipped' ? 14 : (cards as string[][]).length}</span></p>
                  <ul className="mt-2 space-y-2 text-[13px]">
                    {(cards as string[][]).map(([name, meta]) =>
                      meta === '' ? (
                        <li key={name} className="rounded-lg border border-violet-400/40 bg-violet-400/10 p-3 ring-2 ring-violet-400/10"><p className="font-medium text-gray-100">{name}</p><p className="mt-1 text-xs text-violet-300">Moved by {brandName} · PR <span className="font-mono">#2184</span> · 2 min ago</p></li>
                      ) : (
                        <li key={name} className="rounded-lg border border-gray-800 p-3"><p className="font-medium text-gray-100">{name}</p><p className="mt-1 text-xs text-gray-400">{meta}</p></li>
                      ),
                    )}
                  </ul>
                </div>
              ))}
            </div>
            <div id="kst-p-1" role="tabpanel" aria-labelledby="kst-t-1" hidden={tab !== 1} className="p-4 sm:p-6">
              <div className="mx-auto max-w-2xl divide-y divide-gray-800">
                {[
                  ['Dec 22, 2026', 'New', draft.title, draft.body],
                  ['Dec 9, 2026', 'Improved', 'Dark mode follows your system', 'Pick Light, Dark or System in Preferences. Charts and exports keep their print colors.'],
                  ['Nov 27, 2026', 'Improved', 'Replies in Slack threads sync both ways', 'A reply in the thread shows up on the ticket within a few seconds, and the other way round.'],
                ].map(([date, kind, title, body]) => (
                  <article key={title} className="py-5 first:pt-0 last:pb-0">
                    <p className="text-xs text-gray-400">{date} · <span className={kind === 'New' ? 'text-violet-300' : ''}>{kind}</span></p>
                    <h3 className="mt-1 font-medium text-gray-100">{title}</h3>
                    <p className="mt-1 text-sm text-gray-400">{body}</p>
                  </article>
                ))}
              </div>
            </div>
            <div id="kst-p-2" role="tabpanel" aria-labelledby="kst-t-2" hidden={tab !== 2} className="p-4 sm:p-6">
              <div className="mx-auto max-w-lg rounded-lg border border-gray-800">
                <div className="border-b border-gray-800 px-4 py-3 text-[13px]">
                  <p className="text-gray-400">From <span className="text-gray-100">Northwind updates</span></p>
                  <p className="mt-0.5 font-medium text-gray-100">3 things you asked for shipped in December</p>
                </div>
                <div className="space-y-3 px-4 py-4 text-sm text-gray-400">
                  <p>Hi Priya, here is what changed since your last digest.</p>
                  <p><span className="font-medium text-gray-100">SAML single sign-on.</span> You asked for this on Oct 3. It is live for Team workspaces.</p>
                  <p><span className="font-medium text-gray-100">Dark mode.</span> Follows your system setting.</p>
                  <p><span className="font-medium text-gray-100">Slack threads sync.</span> Replies show up on both sides.</p>
                  <p className="pt-1 text-xs text-gray-400">Sent by {brandName} on behalf of Northwind · Unsubscribe</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-16 border-t border-gray-800 bg-gray-900/50" aria-labelledby="kst-pricing-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="kst-reveal flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <h2 id="kst-pricing-title" className="text-3xl font-semibold tracking-tight text-balance text-gray-100">Free for one roadmap. $29 when you need more.</h2>
                <p className="mt-3 text-lg text-gray-400">Only people who edit or approve are seats. Viewers and customers are free.</p>
              </div>
              <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-lg bg-gray-800 p-1 text-sm font-medium">
                <button type="button" role="radio" aria-checked={!yearly} onClick={() => setYearly(false)} className="rounded-md px-3 py-1.5 text-gray-400 aria-checked:bg-gray-900 aria-checked:text-gray-100 aria-checked:shadow-sm focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none">Monthly</button>
                <button type="button" role="radio" aria-checked={yearly} onClick={() => setYearly(true)} className="rounded-md px-3 py-1.5 text-gray-400 aria-checked:bg-gray-900 aria-checked:text-gray-100 aria-checked:shadow-sm focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none">Yearly <span className="text-violet-300">2 months free</span></button>
              </div>
            </div>
            <div className="kst-reveal mt-10 grid gap-4 lg:grid-cols-3">
              {plans.map((p) => {
                const price = yearly ? p.yearly : p.monthly
                return (
                  <article key={p.name} className={p.featured ? 'relative flex flex-col rounded-xl border-2 border-violet-400 bg-gray-900 p-6 shadow-sm' : 'flex flex-col rounded-xl border border-gray-800 bg-gray-900 p-6'}>
                    {p.featured && <p className="absolute -top-3 left-6 rounded-full bg-violet-400 px-2.5 py-0.5 text-xs font-medium text-gray-950">Most teams pick this</p>}
                    <h3 className="font-medium text-gray-100">{p.name}</h3>
                    <p className="mt-1 text-sm text-gray-400">{p.blurb}</p>
                    <p className="mt-6 flex items-baseline gap-1"><span className="text-4xl font-semibold tracking-tight text-gray-100 tabular-nums">${price}</span><span className="text-sm text-gray-400">{p.unit}</span></p>
                    <p className="mt-1 h-4 text-xs text-gray-400">{yearly && price > 0 ? `$${price * 12} billed once a year` : ''}</p>
                    <ul className="mt-5 space-y-2.5 text-sm text-gray-400">
                      {p.features.map((f) => <li key={f} className="flex gap-2"><Check />{f}</li>)}
                    </ul>
                    <a href="#start" onClick={onStart} className={p.featured ? `mt-8 rounded-lg bg-violet-400 px-4 py-2.5 text-center text-sm font-medium text-gray-950 hover:bg-violet-300 ${ringOffset}` : `mt-8 rounded-lg border border-gray-800 px-4 py-2.5 text-center text-sm font-medium text-gray-100 hover:bg-gray-900/50 ${ring}`}>{p.cta}</a>
                  </article>
                )
              })}
            </div>
            <p className="mt-6 text-center text-sm text-gray-400">No card needed for Free or the trial. Cancel any time, keep your changelog.</p>

            <div className="kst-reveal mt-16 grid gap-4 md:grid-cols-3" aria-label="What customers say">
              {testimonials.map((t) => (
                <figure key={t.name} className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                  <blockquote className="text-[15px] leading-relaxed text-gray-300">“{t.quote}”</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 text-sm">
                    <span className={`flex size-9 items-center justify-center rounded-full text-xs font-medium ${TONES[t.tone]}`} aria-hidden="true">{t.initials}</span>
                    <span><span className="block font-medium text-gray-100">{t.name}</span><span className="text-gray-400">{t.role}</span></span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-16 px-4 py-20 sm:px-6 lg:py-24" aria-labelledby="kst-faq-title">
          <h2 id="kst-faq-title" className="text-3xl font-semibold tracking-tight text-gray-100">Questions teams ask first</h2>
          <div className="mt-8 divide-y divide-gray-800 border-y border-gray-800">
            {faqs.map((f, i) => (
              <details key={f.q} className="group py-4" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-gray-100 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <svg className="size-4 shrink-0 text-gray-500 transition group-open:rotate-45" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-gray-400">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="start" className="px-4 pb-20 sm:px-6" aria-labelledby="kst-cta-title">
          <div className="mx-auto max-w-6xl rounded-2xl border border-gray-800 bg-gray-900 px-6 py-14 text-center sm:px-12">
            <h2 id="kst-cta-title" className="text-3xl font-semibold tracking-tight text-balance text-white">Let your next merge update the roadmap</h2>
            <p className="mx-auto mt-3 max-w-xl text-gray-500">Connect a repo in 2 minutes. Your first draft shows up after the next merged PR.</p>
            <a href="#" onClick={onStart} className="mt-8 inline-block rounded-lg bg-violet-400 px-5 py-3 text-[15px] font-medium text-gray-950 hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none">{ctaLabel}</a>
            <p className="mt-4 text-sm text-gray-400">Free forever for one roadmap. Cancel Pro any time.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 text-sm sm:px-6 md:flex-row md:justify-between">
          <div>
            <p className="flex items-center gap-2 font-semibold text-gray-100"><Logo size="size-6" />{brandName}</p>
            <p className="mt-2 max-w-xs text-gray-400">Roadmaps that write their own changelog.</p>
          </div>
          <nav className="grid grid-cols-2 gap-x-12 gap-y-2 sm:grid-cols-3" aria-label="Footer">
            {['How it works', 'Pricing', 'Changelog', 'Docs', 'Security', 'Privacy'].map((l) => (
              <a key={l} href="#" className="text-gray-400 hover:text-gray-100">{l}</a>
            ))}
          </nav>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-10 text-xs text-gray-400 sm:px-6">© 2026 {brandName} Labs, Inc.</p>
      </footer>
    </div>
  )
}
