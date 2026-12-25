import { useState } from 'react'
import type { FormEvent, HTMLAttributes, PointerEvent, ReactNode } from 'react'

export type StudioProject = { client: string; summary: string; result: string; preview: ReactNode }
export type StudioService = { name: string; body: string; duration: string; stat: string }
export type StudioStep = { when: string; title: string; body: string }
export type StudioTestimonial = { quote: string; name: string; role: string; initials?: string }
export type StudioFaq = { question: string; answer: string }
export type StudioProjectRequest = { name: string; email: string; budget: string; message: string }

export type StudioLandingVariant1Props = Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit'> & {
  studio?: string
  headline?: string
  subhead?: string
  /** Stated plainly in the hero and the pricing section. */
  priceFrom?: string
  rating?: string
  clients?: string[]
  projects?: StudioProject[]
  services?: StudioService[]
  steps?: StudioStep[]
  testimonials?: StudioTestimonial[]
  faqs?: StudioFaq[]
  budgets?: string[]
  /** Called with the project request after every field passes validation. */
  onRequest?: (request: StudioProjectRequest) => void
}

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-offset-gray-950'
const h2 = 'font-semibold tracking-[-0.03em] text-gray-950 dark:text-white'
const body = 'text-gray-600 dark:text-gray-400'
const field = 'mt-1.5 w-full rounded-lg border bg-gray-900 px-3 text-[15px] text-white placeholder:text-gray-500 focus:border-violet-400 focus:ring-violet-400 dark:bg-gray-950'

export const DEFAULT_CLIENTS = ['halden', 'Ostro', 'kiln_', 'Tallow', 'Brightline', 'Mercer & Vale', 'FATHOM', 'ridgeway', 'Pellucid', 'corbel.']
const CLIENT_STYLES = [
  'text-2xl font-semibold tracking-tight',
  'text-xl font-bold tracking-[0.2em] uppercase',
  'font-mono text-xl font-semibold',
  'text-2xl font-light tracking-wide italic',
  'text-xl font-semibold',
  'text-xl font-medium tracking-tight',
  'text-2xl font-bold tracking-tighter',
  'text-xl font-normal tracking-[0.12em]',
  'text-xl font-semibold italic',
  'text-2xl font-medium tracking-tight',
]

export const DEFAULT_PROJECTS: StudioProject[] = [
  {
    client: 'Ostro',
    summary: 'Logistics platform · Brand and site',
    result: '2.3× trial signups',
    preview: (
      <div className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm dark:bg-stone-950">
        <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-[0.2em] text-stone-900 uppercase dark:text-stone-100">Ostro</span><span className="h-5 w-16 rounded bg-stone-900 dark:bg-stone-100" /></div>
        <p className="mt-auto max-w-[18ch] text-2xl leading-tight font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-100">Every pallet, every truck, one live map.</p>
        <div className="mt-5 grid grid-cols-4 gap-2"><span className="h-10 rounded bg-stone-200 dark:bg-stone-800" /><span className="h-10 rounded bg-stone-200 dark:bg-stone-800" /><span className="h-10 rounded bg-stone-200 dark:bg-stone-800" /><span className="h-10 rounded bg-amber-300/70 dark:bg-amber-400/40" /></div>
      </div>
    ),
  },
  {
    client: 'Kiln',
    summary: 'Developer tool · Site and docs',
    result: '+61% docs-to-signup',
    preview: (
      <div className="flex h-full flex-col rounded-lg border border-gray-800 bg-black p-5 font-mono">
        <div className="flex items-center justify-between text-xs text-gray-400"><span className="font-semibold text-white">kiln_</span><span>docs · pricing · login</span></div>
        <p className="mt-auto text-2xl leading-tight font-semibold tracking-tight text-white sm:text-3xl">Builds in 40s.<br />Not 14 minutes.</p>
        <div className="mt-5 rounded-md border border-gray-800 bg-gray-900 px-3 py-2 text-xs text-gray-400"><span className="text-violet-400">$</span> npx kiln init</div>
      </div>
    ),
  },
  {
    client: 'Tallow',
    summary: 'Health tech · Rebrand',
    result: '−34% bounce rate',
    preview: (
      <div className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm dark:bg-gray-950">
        <div className="flex items-center justify-between"><span className="text-sm font-light tracking-wide text-emerald-900 italic dark:text-emerald-200">Tallow</span><span className="h-5 w-20 rounded-full bg-emerald-800 dark:bg-emerald-300" /></div>
        <div className="mt-auto flex items-end justify-between gap-4">
          <p className="max-w-[14ch] text-2xl leading-tight font-semibold tracking-tight text-emerald-950 sm:text-3xl dark:text-emerald-50">Clinic scheduling patients like.</p>
          <span className="hidden size-16 shrink-0 rounded-full border-[6px] border-emerald-200 border-t-emerald-700 sm:block dark:border-emerald-900 dark:border-t-emerald-300" />
        </div>
      </div>
    ),
  },
  {
    client: 'Brightline',
    summary: 'Analytics · Product UI and site',
    result: '+44% demo requests',
    preview: (
      <div className="flex h-full flex-col rounded-lg bg-white p-5 shadow-sm dark:bg-gray-950">
        <div className="flex items-center justify-between"><span className="text-sm font-semibold text-gray-950 dark:text-white">Brightline</span><span className="flex gap-2"><span className="h-1.5 w-8 rounded bg-gray-200 dark:bg-gray-800" /><span className="h-1.5 w-8 rounded bg-gray-200 dark:bg-gray-800" /></span></div>
        <div className="mt-auto grid h-[40%] grid-cols-5 items-end gap-2">
          <span className="h-[35%] rounded-t bg-violet-200 dark:bg-violet-900" /><span className="h-[50%] rounded-t bg-violet-200 dark:bg-violet-900" /><span className="h-[45%] rounded-t bg-violet-200 dark:bg-violet-900" /><span className="h-[70%] rounded-t bg-violet-300 dark:bg-violet-700" /><span className="h-full rounded-t bg-violet-600 dark:bg-violet-400" />
        </div>
        <p className="mt-4 text-lg leading-tight font-semibold tracking-tight text-gray-950 sm:text-xl dark:text-white">Revenue reporting your board reads.</p>
      </div>
    ),
  },
]
const PROJECT_FRAMES = [
  'bg-stone-100 dark:bg-stone-900',
  'bg-gray-950',
  'bg-emerald-50 dark:bg-emerald-950/40',
  'bg-violet-50 dark:bg-violet-950/40',
]

export const DEFAULT_SERVICES: StudioService[] = [
  { name: 'Positioning and copy', body: 'Customer interviews, a one-line value proposition, and every word on the site.', duration: '2 weeks', stat: '14 interviews on average' },
  { name: 'Brand identity', body: 'Wordmark, type, color and a small set of rules your team can actually follow.', duration: '3 weeks', stat: '29 identities shipped' },
  { name: 'Marketing website', body: 'Home, product, pricing and the pages that close deals, designed around one action.', duration: '4–6 weeks', stat: '46 sites since 2019' },
  { name: 'Build and launch', body: 'Webflow or Next.js, a CMS your marketers can edit, and 30 days of fixes after launch.', duration: '2–3 weeks', stat: 'Lighthouse 95+ on every launch' },
]

export const DEFAULT_STEPS: StudioStep[] = [
  { when: 'Week 1', title: 'Discovery', body: 'We interview your customers and sales team, then agree on one message.' },
  { when: 'Weeks 2–3', title: 'Direction', body: 'Two visual directions on your real homepage copy. You pick one, we refine it.' },
  { when: 'Weeks 4–7', title: 'Design', body: 'Every page in Figma, reviewed live each Thursday. No surprise reveals.' },
  { when: 'Weeks 8–10', title: 'Build and launch', body: 'We build, test on real devices, launch, and train your team on the CMS.' },
]

export const DEFAULT_TESTIMONIALS: StudioTestimonial[] = [
  { quote: 'Quarry rewrote our homepage around what customers actually said in interviews. Demo requests went up 52% the first quarter, and our sales team stopped sending people a PDF.', name: 'Dana Whitfield', role: 'VP Marketing, Halden', initials: 'DW' },
  { quote: "Fixed price, weekly reviews, launched a day early. I'd hire them again tomorrow.", name: 'Tomás Reyes', role: 'Founder, Kiln' },
  { quote: 'Our marketers publish pages themselves now. That alone paid for the project.', name: 'Priya Nair', role: 'Head of Growth, Ostro' },
]

export const DEFAULT_FAQS: StudioFaq[] = [
  { question: 'Do you work with early-stage startups?', answer: 'Yes, from seed onward. A seed-stage launch site with positioning and a small identity usually sits near our $12k minimum.' },
  { question: 'How soon can you start?', answer: 'We take three projects at a time. Our next opening is the week of February 8, 2027.' },
  { question: 'Who owns the design files and code?', answer: 'You do, from the final payment. Figma files, the repo or Webflow project, fonts licensed in your name.' },
  { question: "What if we don't like the direction?", answer: 'You see two directions in week 2. If neither works, we do a third at no cost, or you can stop and pay only for discovery.' },
]

export const DEFAULT_BUDGETS = ['$12k–$20k', '$20k–$40k', '$40k–$80k', '$80k+', 'Not sure yet']

function Arrow() {
  return <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
}

/** Card that tilts toward the pointer (up to 7°) with a sheen that follows it. Static on touch and reduced motion. */
function TiltCard({ className, label, children }: { className?: string; label: string; children: ReactNode }) {
  const [t, setT] = useState<{ rx: number; ry: number; mx: number; my: number } | null>(null)
  const move = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const b = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - b.left) / b.width
    const py = (e.clientY - b.top) / b.height
    setT({ rx: (0.5 - py) * 10, ry: (px - 0.5) * 14, mx: px * 100, my: py * 100 })
  }
  return (
    <a
      href="#work"
      aria-label={label}
      onPointerMove={move}
      onPointerLeave={() => setT(null)}
      style={{ transform: `perspective(1000px) rotateX(${t?.rx ?? 0}deg) rotateY(${t?.ry ?? 0}deg)`, transition: t ? 'transform 80ms linear' : 'transform 500ms cubic-bezier(.2,.7,.2,1)' }}
      className={`group block rounded-2xl will-change-transform ${ring} ${className ?? ''}`}
    >
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
        style={{ opacity: t ? 1 : 0, background: t ? `radial-gradient(420px circle at ${t.mx}% ${t.my}%, rgb(255 255 255 / .22), transparent 45%)` : undefined }}
      />
    </a>
  )
}

/**
 * Agency landing page: editorial hero with a tilting featured project, client wordmark marquee,
 * selected-work grid of 3D tilt cards, numbered services, 4-step process, plain pricing,
 * testimonials, FAQ and a validated "Start a project" form.
 */
export function StudioLandingVariant1({
  studio = 'Quarry',
  headline = 'Brand and website design for B2B software teams.',
  subhead = 'We take you from fuzzy positioning to a launched site in 10 weeks. Our last 12 launches lifted demo requests by a median of 38%.',
  priceFrom = '$12k',
  rating = '4.9/5',
  clients = DEFAULT_CLIENTS,
  projects = DEFAULT_PROJECTS,
  services = DEFAULT_SERVICES,
  steps = DEFAULT_STEPS,
  testimonials = DEFAULT_TESTIMONIALS,
  faqs = DEFAULT_FAQS,
  budgets = DEFAULT_BUDGETS,
  onRequest,
  className,
  ...props
}: StudioLandingVariant1Props) {
  const [form, setForm] = useState<StudioProjectRequest>({ name: '', email: '', budget: '', message: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof StudioProjectRequest, boolean>>>({})
  const [sent, setSent] = useState<StudioProjectRequest | null>(null)

  const rules: Record<keyof StudioProjectRequest, (v: string) => boolean> = {
    name: (v) => v.length > 1,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
    budget: (v) => v !== '',
    message: (v) => v.length > 3,
  }
  const update = (key: keyof StudioProjectRequest, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: !rules[key](value.trim()) }))
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next = Object.fromEntries((Object.keys(rules) as (keyof StudioProjectRequest)[]).map((k) => [k, !rules[k](form[k].trim())]))
    setErrors(next)
    const firstBad = (Object.keys(next) as (keyof StudioProjectRequest)[]).find((k) => next[k])
    if (firstBad) {
      document.getElementById(`p-${firstBad}`)?.focus()
      return
    }
    setSent(form)
    onRequest?.(form)
  }
  const fieldClass = (key: keyof StudioProjectRequest) => `${field} ${errors[key] ? 'border-red-400' : 'border-gray-700'}`
  const err = (key: keyof StudioProjectRequest, text: string) =>
    errors[key] ? <p id={`p-${key}-err`} className="mt-1.5 text-[13px] text-red-400">{text}</p> : null

  const marquee = (hidden: boolean) =>
    clients.map((c, i) => (
      <span key={`${hidden ? 'b' : 'a'}-${c}`} aria-hidden={hidden || undefined} className={`${CLIENT_STYLES[i % CLIENT_STYLES.length]} ${hidden ? 'motion-reduce:hidden' : ''}`}>{c}</span>
    ))

  return (
    <div className={`bg-white font-sans text-gray-900 antialiased dark:bg-gray-950 dark:text-gray-100 ${className ?? ''}`} {...props}>
      <style>{'@keyframes studio-marquee{to{transform:translateX(-50%)}}'}</style>
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur dark:border-gray-900 dark:bg-gray-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight text-gray-950 dark:text-white">
            <svg className="size-6" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20 9.5 4h5L21 20H3Z" className="fill-gray-950 dark:fill-white" /><path d="M9.5 4h5l-2.5 6.5L9.5 4Z" className="fill-violet-600 dark:fill-violet-400" /></svg>
            {studio}
          </a>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-8 text-sm text-gray-600 dark:text-gray-400">
              {[['#work', 'Work'], ['#services', 'Services'], ['#process', 'Process'], ['#pricing', 'Pricing']].map(([href, label]) => (
                <li key={href}><a href={href} className="hover:text-gray-950 dark:hover:text-white">{label}</a></li>
              ))}
            </ul>
          </nav>
          <a href="#contact" className={`rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-950 hover:bg-gray-50 dark:border-gray-800 dark:text-white dark:hover:bg-gray-900 ${ring}`}>Start a project</a>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pt-16 lg:pb-16">
          <div className="lg:col-span-7">
            <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-0.035em] text-balance text-gray-950 sm:text-6xl lg:text-[76px] dark:text-white">{headline}</h1>
            <p className={`mt-6 max-w-xl text-lg leading-relaxed ${body}`}>{subhead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a href="#contact" className={`inline-flex h-12 items-center gap-2 rounded-lg bg-violet-600 px-6 text-[15px] font-semibold text-white hover:bg-violet-700 dark:bg-violet-400 dark:text-gray-950 dark:hover:bg-violet-300 ${ring}`}>Start a project <Arrow /></a>
              <p className={`text-sm ${body}`}>Projects from <span className="font-semibold text-gray-950 dark:text-white">{priceFrom}</span> · Reply within one business day</p>
            </div>
            <p className={`mt-8 flex items-center gap-3 text-sm ${body}`}>
              <span className="flex text-violet-600 dark:text-violet-400" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <svg key={i} className="size-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5Z" /></svg>
                ))}
              </span>
              <span><span className="font-semibold text-gray-950 tabular-nums dark:text-white">{rating}</span> from 31 client reviews · 46 sites shipped since 2019</span>
            </p>
          </div>

          <TiltCard className="relative lg:col-span-5" label="Featured project: Halden, a fintech marketing site, plus 52% demo requests">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 p-3 shadow-sm dark:border-gray-800">
              <div className="flex items-center gap-1.5 px-1 pb-3" aria-hidden="true"><span className="size-2 rounded-full bg-gray-700" /><span className="size-2 rounded-full bg-gray-700" /><span className="size-2 rounded-full bg-gray-700" /><span className="ml-3 h-4 flex-1 rounded bg-gray-800" /></div>
              <div className="rounded-lg bg-gray-900 p-6" aria-hidden="true">
                <div className="flex items-center justify-between"><span className="text-[13px] font-semibold tracking-tight text-white">halden</span><span className="flex gap-3"><span className="h-1.5 w-8 rounded bg-gray-700" /><span className="h-1.5 w-8 rounded bg-gray-700" /><span className="h-1.5 w-8 rounded bg-violet-400" /></span></div>
                <p className="mt-10 max-w-[16ch] text-[28px] leading-[1.05] font-semibold tracking-tight text-white">Close the books in two days, not ten.</p>
                <div className="mt-5 flex gap-2"><span className="h-7 w-24 rounded-md bg-violet-400" /><span className="h-7 w-20 rounded-md border border-gray-700" /></div>
                <div className="mt-8 grid grid-cols-3 gap-2">
                  <div className="h-16 rounded-md bg-gray-800" />
                  <div className="h-16 rounded-md bg-gray-800" />
                  <div className="flex h-16 items-end gap-1.5 rounded-md bg-gray-800 p-2.5"><span className="h-[35%] flex-1 rounded-sm bg-gray-600" /><span className="h-[60%] flex-1 rounded-sm bg-gray-600" /><span className="h-full flex-1 rounded-sm bg-violet-400" /></div>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-4 px-1">
              <p className={`text-sm ${body}`}><span className="font-medium text-gray-950 dark:text-white">Halden</span> · Fintech site, 9 weeks</p>
              <p className="text-sm font-semibold text-gray-950 tabular-nums dark:text-white">+52% demo requests</p>
            </div>
          </TiltCard>
        </section>

        <section aria-label="Clients" className="border-y border-gray-100 py-7 dark:border-gray-900">
          <p className="sr-only">Clients include {clients.join(', ')}.</p>
          <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]" aria-hidden="true">
            <div className="flex w-max items-center gap-16 pr-16 text-gray-400 hover:[animation-play-state:paused] motion-safe:animate-[studio-marquee_40s_linear_infinite] dark:text-gray-500">
              {marquee(false)}
              {marquee(true)}
            </div>
          </div>
        </section>

        <section id="work" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={`max-w-2xl text-4xl text-balance sm:text-5xl ${h2}`}>Selected work, with the numbers.</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Results measured 90 days after launch</p>
          </div>
          <div className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2">
            {projects.map((p, i) => (
              <TiltCard key={p.client} className="relative" label={`${p.client} case study`}>
                <div className={`relative aspect-[4/3] overflow-hidden rounded-2xl border border-gray-200 p-6 sm:p-8 dark:border-gray-800 ${PROJECT_FRAMES[i % PROJECT_FRAMES.length]}`} aria-hidden="true">{p.preview}</div>
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <div><h3 className="text-lg font-semibold text-gray-950 dark:text-white">{p.client}</h3><p className={`text-[15px] ${body}`}>{p.summary}</p></div>
                  <p className="shrink-0 text-right text-[15px] font-semibold text-gray-950 tabular-nums dark:text-white">{p.result}</p>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>

        <section id="services" className="scroll-mt-16 border-t border-gray-100 dark:border-gray-900">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
            <div className="lg:col-span-4">
              <h2 className={`text-4xl sm:text-5xl ${h2}`}>What we do</h2>
              <p className={`mt-4 max-w-sm text-[17px] leading-relaxed ${body}`}>Four services, usually booked together. One team carries your project from the first call to launch day.</p>
            </div>
            <ul className="divide-y divide-gray-200 border-y border-gray-200 lg:col-span-8 dark:divide-gray-800 dark:border-gray-800">
              {services.map((s) => (
                <li key={s.name} className="grid gap-2 py-6 sm:grid-cols-[1fr_auto] sm:gap-8">
                  <div><h3 className="text-xl font-semibold tracking-tight text-gray-950 dark:text-white">{s.name}</h3><p className={`mt-1.5 max-w-lg text-[15px] ${body}`}>{s.body}</p></div>
                  <p className="text-[15px] text-gray-500 tabular-nums sm:text-right dark:text-gray-400"><span className="block font-semibold text-gray-950 dark:text-white">{s.duration}</span>{s.stat}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="process" className="scroll-mt-16 bg-gray-50 dark:bg-gray-900/40">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <h2 className={`max-w-2xl text-4xl text-balance sm:text-5xl ${h2}`}>Ten weeks from first call to launch.</h2>
            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s) => (
                <li key={s.title} className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-sm font-medium text-violet-600 tabular-nums dark:text-violet-400">{s.when}</p>
                  <h3 className="mt-3 text-lg font-semibold text-gray-950 dark:text-white">{s.title}</h3>
                  <p className={`mt-2 text-[15px] leading-relaxed ${body}`}>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="pricing" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-5xl font-semibold tracking-[-0.035em] text-gray-950 sm:text-6xl dark:text-white">Projects from {priceFrom}.</h2>
              <p className={`mt-5 max-w-md text-[17px] leading-relaxed ${body}`}>Most land between $18k and $45k. You get a fixed price after a free 30-minute call, never an hourly meter. Half to start, half at launch.</p>
              <a href="#contact" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-semibold text-violet-700 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200">Get a fixed quote <Arrow /></a>
            </div>
            <div className="grid gap-4 lg:col-span-7">
              {testimonials.slice(0, 1).map((t) => (
                <figure key={t.name} className="rounded-2xl border border-gray-200 p-6 dark:border-gray-800">
                  <blockquote className="text-lg leading-relaxed text-gray-800 dark:text-gray-200">"{t.quote}"</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300" aria-hidden="true">{t.initials}</span><span className="text-sm"><span className="block font-medium text-gray-950 dark:text-white">{t.name}</span><span className="text-gray-500 dark:text-gray-400">{t.role}</span></span></figcaption>
                </figure>
              ))}
              <div className="grid gap-4 sm:grid-cols-2">
                {testimonials.slice(1).map((t) => (
                  <figure key={t.name} className="rounded-2xl border border-gray-200 p-6 dark:border-gray-800">
                    <blockquote className="text-[15px] leading-relaxed text-gray-700 dark:text-gray-300">"{t.quote}"</blockquote>
                    <figcaption className="mt-4 text-sm"><span className="block font-medium text-gray-950 dark:text-white">{t.name}</span><span className="text-gray-500 dark:text-gray-400">{t.role}</span></figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-gray-100 dark:border-gray-900">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
            <h2 className={`text-4xl sm:text-5xl lg:col-span-4 ${h2}`}>Questions</h2>
            <div className="divide-y divide-gray-200 border-y border-gray-200 lg:col-span-8 dark:divide-gray-800 dark:border-gray-800">
              {faqs.map((f) => (
                <details key={f.question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium text-gray-950 dark:text-white [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <svg className="size-5 shrink-0 text-gray-400 transition-transform group-open:rotate-45" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 4a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2h-4v4a1 1 0 1 1-2 0v-4H5a1 1 0 1 1 0-2h4V5a1 1 0 0 1 1-1Z" /></svg>
                  </summary>
                  <p className={`mt-3 max-w-2xl text-[15px] leading-relaxed ${body}`}>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-7xl scroll-mt-16 px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28">
          <div className="grid gap-10 rounded-3xl bg-gray-950 p-6 sm:p-10 lg:grid-cols-12 lg:gap-16 lg:p-14 dark:border dark:border-gray-800 dark:bg-gray-900">
            <div className="lg:col-span-5">
              <h2 className="text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">Start a project</h2>
              <p className="mt-4 max-w-sm text-[17px] leading-relaxed text-gray-400">Tell us where you are and what you need. You'll hear back from a partner, not a salesperson, within one business day.</p>
              <dl className="mt-8 space-y-4 text-[15px]">
                <div><dt className="text-gray-500">Email</dt><dd className="text-white">hello@quarry.studio</dd></div>
                <div><dt className="text-gray-500">Studio</dt><dd className="text-white">Rua da Boavista 71, Lisbon</dd></div>
                <div><dt className="text-gray-500">Next opening</dt><dd className="text-white">Week of February 8, 2027</dd></div>
              </dl>
            </div>
            <div className="lg:col-span-7">
              {sent ? (
                <div role="status" className="rounded-2xl border border-violet-400/30 bg-violet-400/10 p-6">
                  <p className="text-xl font-semibold text-white">Thanks, {sent.name.trim().split(' ')[0]}. It's in.</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-gray-300">A partner will reply to <span className="font-medium text-white">{sent.email}</span> by tomorrow with two times for a 30-minute call.</p>
                </div>
              ) : (
                <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="p-name" className="text-sm font-medium text-gray-300">Name</label>
                    <input id="p-name" autoComplete="name" value={form.name} onChange={(e) => update('name', e.target.value)} aria-invalid={errors.name || undefined} aria-describedby={errors.name ? 'p-name-err' : undefined} placeholder="Dana Whitfield" className={`h-11 ${fieldClass('name')}`} />
                    {err('name', 'Add your name.')}
                  </div>
                  <div>
                    <label htmlFor="p-email" className="text-sm font-medium text-gray-300">Work email</label>
                    <input id="p-email" type="email" autoComplete="email" value={form.email} onChange={(e) => update('email', e.target.value)} aria-invalid={errors.email || undefined} aria-describedby={errors.email ? 'p-email-err' : undefined} placeholder="dana@company.com" className={`h-11 ${fieldClass('email')}`} />
                    {err('email', 'Enter an email like name@company.com.')}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="p-budget" className="text-sm font-medium text-gray-300">Budget</label>
                    <select id="p-budget" value={form.budget} onChange={(e) => update('budget', e.target.value)} aria-invalid={errors.budget || undefined} aria-describedby={errors.budget ? 'p-budget-err' : undefined} className={`h-11 ${fieldClass('budget')}`}>
                      <option value="">Choose a range</option>
                      {budgets.map((b) => <option key={b}>{b}</option>)}
                    </select>
                    {err('budget', 'Pick a range, or "Not sure yet".')}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="p-message" className="text-sm font-medium text-gray-300">What do you need?</label>
                    <textarea id="p-message" rows={4} value={form.message} onChange={(e) => update('message', e.target.value)} aria-invalid={errors.message || undefined} aria-describedby={errors.message ? 'p-message-err' : undefined} placeholder="A new marketing site before our Series B in May." className={`py-2.5 ${fieldClass('message')}`} />
                    {err('message', 'A sentence or two is plenty.')}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                    <button type="submit" className="h-12 rounded-lg bg-violet-500 px-6 text-[15px] font-semibold text-white hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none dark:bg-violet-400 dark:text-gray-950 dark:hover:bg-violet-300">Send project details</button>
                    <p className="text-[13px] text-gray-500">Free 30-minute call. No commitment.</p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-100 dark:border-gray-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-gray-400">
          <p className="font-semibold text-gray-950 dark:text-white">{studio} Studio <span className="font-normal text-gray-500 dark:text-gray-400">· Lisbon, working with teams in 14 countries</span></p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {['Work', 'Journal', 'Careers', 'Privacy'].map((l) => (
              <li key={l}><a href={l === 'Work' ? '#work' : '#'} className="hover:text-gray-950 dark:hover:text-white">{l}</a></li>
            ))}
          </ul>
          <p className="tabular-nums">&copy; 2026 {studio} Studio Lda.</p>
        </div>
      </footer>
    </div>
  )
}
