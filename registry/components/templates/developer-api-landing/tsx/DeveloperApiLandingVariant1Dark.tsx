import { Fragment, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export type Snippet = { id: string; label: string; install: string; code: string }
export type Benefit = { stat: string; title: string; body: string; wide?: boolean }
export type HowStep = { title: string; body: string; api: string }
export type Percentile = { label: string; ms: number }
export type Stat = { label: string; value: string }
export type PriceTier = { label: string; upTo: number | null; per10k: number }
export type Testimonial = { quote: string; name: string; role: string; initials: string; tone: 'amber' | 'sky' | 'emerald' | 'rose' }
export type Faq = { q: string; a: string }
export type Delivery = { id: number; event: string; host: string; state: 'ok' | 'fail' | 'retried'; ms: number }

export type DeveloperApiLandingVariant1DarkProps = {
  brandName?: string
  headline?: string
  subhead?: string
  ctaLabel?: string
  freeEvents?: number
  snippets?: Snippet[]
  proof?: Stat[]
  customers?: string[]
  events?: string[]
  hosts?: string[]
  benefits?: Benefit[]
  howSteps?: HowStep[]
  percentiles?: Percentile[]
  stats?: Stat[]
  tiers?: PriceTier[]
  testimonials?: Testimonial[]
  faqs?: Faq[]
  onStart?: () => void
  className?: string
}

const DEFAULT_SNIPPETS: Snippet[] = [
  {
    id: 'curl',
    label: 'curl',
    install: 'No SDK needed. Any HTTP client works.',
    code: `curl https://api.relay.dev/v1/events \\
  -H "Authorization: Bearer $RELAY_KEY" \\
  -d type="invoice.paid" \\
  -d endpoint="ep_8KqT2" \\
  -d 'data[invoice]=in_4821' \\
  -d 'data[amount]=4900'`,
  },
  {
    id: 'ts',
    label: 'TypeScript',
    install: 'npm i @relaydev/node',
    code: `import { Relay } from '@relaydev/node'

const relay = new Relay(process.env.RELAY_KEY)

await relay.events.send({
  type: 'invoice.paid',
  endpoint: 'ep_8KqT2',
  data: { invoice: 'in_4821', amount: 4900 },
})`,
  },
  {
    id: 'py',
    label: 'Python',
    install: 'pip install relaydev',
    code: `from relay import Relay

relay = Relay(os.environ["RELAY_KEY"])

relay.events.send(
    type="invoice.paid",
    endpoint="ep_8KqT2",
    data={"invoice": "in_4821", "amount": 4900},
)`,
  },
]

const DEFAULT_PROOF: Stat[] = [
  { label: 'Delivered in November', value: '4.1 billion' },
  { label: 'Teams sending', value: '2,300' },
  { label: 'p99 delivery', value: '412 ms' },
]

const DEFAULT_CUSTOMERS = ['Ledgerly', 'Parcelport', 'shipwright', 'Tallyhoe', 'Ondeck', 'Brightloop']
const DEFAULT_EVENTS = ['invoice.paid', 'order.created', 'charge.refunded', 'user.signed_up', 'shipment.delivered', 'subscription.renewed', 'payout.sent']
const DEFAULT_HOSTS = ['api.ledgerly.io', 'hooks.parcelport.com', 'shipwright.dev', 'ondeck.app', 'brightloop.co', 'tallyhoe.com']

const DEFAULT_BENEFITS: Benefit[] = [
  { stat: '72 hours', title: 'of automatic retries', body: 'Twelve attempts with exponential backoff. When the endpoint comes back, the queue drains in order.', wide: true },
  { stat: 'Signed', title: 'with HMAC-SHA256', body: 'Every payload carries a signature and timestamp. Customers verify it in three lines with our SDKs.' },
  { stat: '1 click', title: 'to replay', body: 'Resend one event or every event in a time range, from the dashboard or the API.' },
  { stat: '30 days', title: 'of searchable logs', body: 'Request, response and timing for every attempt. Support answers “did you send it?” in seconds.' },
  { stat: '1 line', title: 'to embed the customer portal', body: 'Your customers add endpoints, rotate secrets and read their own logs inside your app.' },
]

const DEFAULT_HOW_STEPS: HowStep[] = [
  { title: 'Create an endpoint per customer', body: 'One API call, or let customers add their own in the embedded portal.', api: 'POST /v1/endpoints' },
  { title: 'Send events when things happen', body: 'Relay accepts the event in under 20 ms and returns, so your request path stays fast.', api: 'POST /v1/events' },
  { title: 'Relay delivers, retries and logs', body: "You get an alert only when an endpoint has failed for an hour, with the customer's name on it.", api: 'event.delivered · event.failed' },
]

const DEFAULT_PERCENTILES: Percentile[] = [
  { label: 'p50', ms: 84 },
  { label: 'p90', ms: 196 },
  { label: 'p99', ms: 412 },
  { label: 'p99.9', ms: 905 },
]

const DEFAULT_STATS: Stat[] = [
  { label: 'First attempt succeeds', value: '98.7%' },
  { label: 'Delivered within 72 h', value: '99.995%' },
  { label: 'Peak throughput', value: '52k/s' },
  { label: 'API uptime, 90 days', value: '99.99%' },
]

const DEFAULT_TIERS: PriceTier[] = [
  { label: 'First 50,000', upTo: 50000, per10k: 0 },
  { label: '50,001 to 10 million', upTo: 10000000, per10k: 0.5 },
  { label: 'Over 10 million', upTo: null, per10k: 0.3 },
]

const DEFAULT_TESTIMONIALS: Testimonial[] = [
  { quote: 'We deleted 3,000 lines of retry code and a Redis cluster. Webhook support tickets went from 40 a month to 2.', name: 'Sofia Petrova', role: 'Staff Engineer, Ledgerly', initials: 'SP', tone: 'sky' },
  { quote: "A customer's server was down for six hours on Black Friday. Every order event arrived when it came back.", name: 'Tomás Navarro', role: 'CTO, Parcelport', initials: 'TN', tone: 'amber' },
  { quote: 'The embedded portal let us ship webhooks to 900 customers in one sprint instead of a quarter.', name: 'Aisha Haddad', role: 'Platform Lead, Ondeck', initials: 'AH', tone: 'emerald' },
]

const DEFAULT_FAQS: Faq[] = [
  { q: 'What counts as an event?', a: 'One message to one endpoint. Sending invoice.paid to three endpoints is three events. Retries and replays you trigger within 30 days are free.' },
  { q: 'What happens if Relay itself is down?', a: 'The SDKs buffer events locally for up to 15 minutes and resend them. Our status page shows every incident and its write-up from 2024 on.' },
  { q: 'Where is my data stored?', a: 'In the US by default, or the EU on Scale. Payloads are encrypted at rest and deleted when the log retention period ends.' },
  { q: 'Can we move over from our own queue gradually?', a: 'Yes. Send one event type through Relay first, keep the rest on your system, and import existing endpoints with their signing secrets.' },
  { q: 'Which languages have SDKs?', a: 'TypeScript, Python, Go, Ruby, PHP, Java and .NET. Everything else uses the REST API and an OpenAPI spec.' },
]

const STOPS = [10000, 50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000, 25000000, 50000000, 100000000]

const TONES: Record<Testimonial['tone'], string> = {
  amber: 'bg-amber-500/15 text-amber-200',
  sky: 'bg-sky-500/15 text-sky-200',
  emerald: 'bg-emerald-500/15 text-emerald-200',
  rose: 'bg-rose-500/15 text-rose-200',
}

const CSS = `
.rly-reveal { transition: opacity 0.6s ease, transform 0.6s ease; }
.rly-js .rly-reveal:not(.is-in) { opacity: 0; transform: translateY(16px); }
@keyframes rly-in { from { opacity: 0; transform: translateY(-8px); background-color: rgb(167 139 250 / 0.08); } to { opacity: 1; transform: none; background-color: transparent; } }
.rly-new { animation: rly-in 0.5s ease-out; }
@keyframes rly-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.rly-pulse { animation: rly-pulse 1.6s ease-in-out infinite; }
.rly-range { -webkit-appearance: none; appearance: none; height: 6px; border-radius: 9999px; background: linear-gradient(to right, #a78bfa var(--p, 45%), #353536 var(--p, 45%)); }
.rly-range::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; border-radius: 9999px; background: #151516; border: 2px solid #a78bfa; box-shadow: 0 1px 2px rgb(0 0 0 / 0.15); cursor: pointer; }
.rly-range::-moz-range-thumb { width: 16px; height: 16px; border-radius: 9999px; background: #151516; border: 2px solid #a78bfa; cursor: pointer; }
.rly-range:focus-visible { outline: 2px solid #a78bfa; outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) {
  .rly-reveal { transition: none; }
  .rly-js .rly-reveal:not(.is-in) { opacity: 1; transform: none; }
  .rly-new, .rly-pulse { animation: none; }
}`

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'
const KEYWORDS = /^(import|from|const|new|await|curl)$/

/** Tiny highlighter: strings, numbers and a few keywords. */
function highlight(code: string): ReactNode[] {
  return code.split(/("[^"]*"|'[^']*'|\b\d+\b|\b[a-z]+\b)/g).map((part, i) => {
    if (/^["']/.test(part)) return <span key={i} className="text-emerald-300">{part}</span>
    if (/^\d+$/.test(part)) return <span key={i} className="text-amber-300">{part}</span>
    if (KEYWORDS.test(part)) return <span key={i} className="text-violet-300">{part}</span>
    return <Fragment key={i}>{part}</Fragment>
  })
}

function Logo({ size = 'size-7' }: { size?: string }) {
  return (
    <svg className={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" className="fill-violet-500" />
      <path d="M8 9.5h7.5a3.5 3.5 0 0 1 0 7H12m0 0 2.5-2.5M12 16.5l2.5 2.5M8 19h4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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

const fmt = (n: number) => n.toLocaleString('en-US')
const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`

/**
 * Copy-and-own Tailwind landing page for a developer API. The hero has language tabs with copy
 * buttons and an install line, next to a live deliveries ticker (pause-able, with a failed delivery
 * that gets retried). Below: benchmarks, a usage-based pricing calculator slider, testimonials and FAQ.
 */
export function DeveloperApiLandingVariant1Dark({
  brandName = 'Relay',
  headline = 'Webhook delivery your customers can count on',
  subhead = 'Send an event with one API call. Relay signs it, delivers it, retries failures for 72 hours and lets your customers replay anything they missed.',
  ctaLabel = 'Get an API key, free',
  freeEvents = 50000,
  snippets = DEFAULT_SNIPPETS,
  proof = DEFAULT_PROOF,
  customers = DEFAULT_CUSTOMERS,
  events = DEFAULT_EVENTS,
  hosts = DEFAULT_HOSTS,
  benefits = DEFAULT_BENEFITS,
  howSteps = DEFAULT_HOW_STEPS,
  percentiles = DEFAULT_PERCENTILES,
  stats = DEFAULT_STATS,
  tiers = DEFAULT_TIERS,
  testimonials = DEFAULT_TESTIMONIALS,
  faqs = DEFAULT_FAQS,
  onStart,
  className = '',
}: DeveloperApiLandingVariant1DarkProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [lang, setLang] = useState(1)
  const [copied, setCopied] = useState<'code' | 'install' | null>(null)
  const [rows, setRows] = useState<Delivery[]>([])
  const [count, setCount] = useState(1204388)
  const [paused, setPaused] = useState(false)
  const [reduce, setReduce] = useState(false)
  const [stop, setStop] = useState(5)
  const state = useRef({ tick: 0, id: 0, retry: null as null | { event: string; host: string; at: number } })

  const snippet = snippets[lang] ?? snippets[0]
  const events$ = STOPS[stop]
  const cost = tiers.reduce((sum, t, i) => {
    const from = i === 0 ? 0 : (tiers[i - 1].upTo ?? 0)
    const to = t.upTo ?? Infinity
    return sum + (Math.max(0, Math.min(events$, to) - from) / 10000) * t.per10k
  }, 0)
  const tierIndex = tiers.findIndex((t) => t.upTo === null || events$ <= t.upTo)
  const freeLabel = fmt(freeEvents)

  useEffect(() => {
    const root = rootRef.current
    const r = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduce(r)
    if (!root || r || !('IntersectionObserver' in window)) return
    root.classList.add('rly-js')
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in')
          io.unobserve(e.target)
        }
      })
    }, { rootMargin: '0px 0px -10% 0px' })
    root.querySelectorAll('.rly-reveal').forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  // Deliveries ticker: a 200 most ticks, a 503 every ninth tick, retried and delivered four ticks later
  useEffect(() => {
    const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]
    function next(): Delivery {
      const s = state.current
      s.tick++
      s.id++
      if (s.retry && s.tick - s.retry.at >= 4) {
        const r = s.retry
        s.retry = null
        return { id: s.id, event: r.event, host: r.host, state: 'retried', ms: 140 + Math.floor(Math.random() * 90) }
      }
      if (!s.retry && s.tick % 9 === 4) {
        s.retry = { event: pick(events), host: pick(hosts), at: s.tick }
        return { id: s.id, event: s.retry.event, host: s.retry.host, state: 'fail', ms: 0 }
      }
      return { id: s.id, event: pick(events), host: pick(hosts), state: 'ok', ms: 48 + Math.floor(Math.random() * 120) }
    }
    setRows((prev) => (prev.length ? prev : Array.from({ length: 5 }, next).reverse()))
    if (reduce || paused) return
    const timer = setInterval(() => {
      if (document.hidden) return
      setRows((prev) => [next(), ...prev].slice(0, 5))
      setCount((c) => c + 3 + Math.floor(Math.random() * 40))
    }, 1100)
    return () => clearInterval(timer)
  }, [reduce, paused, events, hosts])

  function copy(text: string, which: 'code' | 'install') {
    const done = () => {
      setCopied(which)
      setTimeout(() => setCopied(null), 1600)
    }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done)
    else done()
  }

  return (
    <div ref={rootRef} className={`dark bg-gray-950 font-sans text-gray-100 antialiased ${className}`}>
      <style>{CSS}</style>

      <header className="sticky top-0 z-40 border-b border-gray-800 bg-gray-950/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6" aria-label="Main">
          <a href="#" className="flex items-center gap-2 text-[15px] font-semibold text-gray-100"><Logo />{brandName}</a>
          <ul className="hidden items-center gap-6 text-sm text-gray-400 md:flex">
            <li><a href="#" className="hover:text-gray-100">Docs</a></li>
            <li><a href="#benchmarks" className="hover:text-gray-100">Benchmarks</a></li>
            <li><a href="#pricing" className="hover:text-gray-100">Pricing</a></li>
            <li><a href="#" className="flex items-center gap-1.5 hover:text-gray-100"><span className="size-1.5 rounded-full bg-emerald-400" />Status</a></li>
          </ul>
          <div className="ml-auto flex items-center gap-4">
            <a href="#" className="hidden text-sm text-gray-400 hover:text-gray-100 sm:block">Sign in</a>
            <a href="#start" onClick={onStart} className="rounded-lg bg-violet-400 px-3.5 py-2 text-sm font-medium text-gray-950 hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none">Get an API key</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1fr_32rem] lg:pt-14 lg:pb-20" aria-labelledby="rly-hero-title">
          <div className="lg:pt-6">
            <h1 id="rly-hero-title" className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance text-gray-100 sm:text-5xl">{headline}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-gray-400">{subhead} <span className="text-gray-100">99.995% of events arrived last quarter.</span></p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#start" onClick={onStart} className="rounded-lg bg-violet-400 px-5 py-3 text-[15px] font-medium text-gray-950 shadow-sm hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none">{ctaLabel}</a>
              <a href="#" className="text-[15px] font-medium text-gray-300 hover:text-gray-100">Read the docs <span aria-hidden="true">→</span></a>
            </div>
            <p className="mt-3 text-sm text-gray-400">{freeLabel} events a month free. No card.</p>
            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-gray-800 pt-6">
              {proof.map((s) => (
                <div key={s.label}><dt className="text-xs text-gray-400">{s.label}</dt><dd className="mt-0.5 text-lg font-semibold text-gray-100 tabular-nums">{s.value}</dd></div>
              ))}
            </dl>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-900 shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-gray-800 px-2 py-1.5">
                <div role="tablist" aria-label="Language" className="flex gap-0.5">
                  {snippets.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      id={`rly-t-${s.id}`}
                      aria-controls={`rly-p-${s.id}`}
                      aria-selected={lang === i}
                      tabIndex={lang === i ? 0 : -1}
                      onClick={() => setLang(i)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') setLang((i + (e.key === 'ArrowRight' ? 1 : snippets.length - 1)) % snippets.length)
                      }}
                      className="rounded-md px-2.5 py-1 text-[13px] font-medium text-gray-400 hover:text-gray-100 aria-selected:bg-gray-800 aria-selected:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => copy(snippet.code, 'code')} aria-label="Copy code" className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-400 hover:bg-gray-900/50 hover:text-gray-100 ${ring}`}>
                  <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5" /><path d="M10.5 5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5H5" /></svg>
                  {copied === 'code' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="bg-gray-950 text-[12.5px] leading-6">
                <pre id={`rly-p-${snippet.id}`} role="tabpanel" aria-labelledby={`rly-t-${snippet.id}`} className="overflow-x-auto px-4 py-3.5 font-mono text-gray-200"><code>{highlight(snippet.code)}</code></pre>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-gray-800 px-4 py-2">
                <p className="min-w-0 truncate font-mono text-[12.5px] text-gray-300"><span className="text-gray-500 select-none" aria-hidden="true">$ </span>{snippet.install}</p>
                {lang !== 0 && (
                  <button type="button" onClick={() => copy(snippet.install, 'install')} aria-label="Copy install command" className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium text-gray-400 hover:bg-gray-900/50 hover:text-gray-100 ${ring}`}>{copied === 'install' ? 'Copied' : 'Copy'}</button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-900 shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-2.5">
                <p className="flex items-center gap-2 text-[13px] font-medium text-gray-100"><span className="rly-pulse size-2 rounded-full bg-emerald-400" aria-hidden="true" />Deliveries</p>
                <div className="flex items-center gap-3">
                  <p className="text-xs text-gray-400"><span className="font-medium text-gray-100 tabular-nums">{fmt(count)}</span> today</p>
                  {!reduce && (
                    <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)} className={`rounded-md border border-gray-800 px-2 py-0.5 text-xs font-medium text-gray-400 hover:bg-gray-900/50 ${ring}`}>{paused ? 'Resume' : 'Pause'}</button>
                  )}
                </div>
              </div>
              <ul className="divide-y divide-gray-800 font-mono text-[12px]" aria-label="Recent deliveries">
                {rows.map((r, i) => (
                  <li key={r.id} className={`grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3 px-4 py-2 sm:grid-cols-[4.5rem_10rem_1fr_3.5rem] ${i === 0 && !reduce ? 'rly-new' : ''}`}>
                    <span className={`rounded px-1.5 py-0.5 text-center text-[11px] font-medium whitespace-nowrap ${r.state === 'ok' ? 'bg-emerald-500/10 text-emerald-300' : r.state === 'retried' ? 'bg-violet-400/10 text-violet-300' : 'bg-amber-500/10 text-amber-300'}`}>{r.state === 'ok' ? '200' : r.state === 'retried' ? '200 retry' : '503'}</span>
                    <span className="truncate text-gray-100">{r.event}</span>
                    <span className="hidden truncate text-gray-400 sm:block">{r.host}</span>
                    <span className="text-right text-gray-400 tabular-nums">{r.state === 'fail' ? 'retry' : `${r.ms}ms`}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-y border-gray-800 bg-gray-900/50" aria-label="Customers">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-8 sm:px-6 md:flex-row md:justify-between">
            <p className="text-sm text-gray-400">Sending webhooks for</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[15px] font-semibold tracking-tight text-gray-500">
              {customers.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24" aria-labelledby="rly-benefits-title">
          <div className="rly-reveal max-w-2xl">
            <h2 id="rly-benefits-title" className="text-3xl font-semibold tracking-tight text-gray-100">Stop building retry queues</h2>
            <p className="mt-3 text-lg text-gray-400">Webhooks look like one POST request until a customer&apos;s server goes down for an afternoon. {brandName} handles the afternoon.</p>
          </div>
          <div className="rly-reveal mt-10 grid gap-4 md:grid-cols-6">
            {benefits.map((b) => (
              <article key={b.title} className={`rounded-xl border border-gray-800 bg-gray-900 p-6 ${b.wide ? 'md:col-span-4' : 'md:col-span-2'}`}>
                <p className="text-4xl font-semibold tracking-tight text-gray-100 tabular-nums">{b.stat}</p>
                <h3 className="mt-2 font-medium text-gray-100">{b.title}</h3>
                <p className="mt-1 max-w-md text-sm text-gray-400">{b.body}</p>
                {b.wide && (
                  <ol className="mt-6 flex items-end gap-1.5" aria-label="Retry schedule">
                    {['0s', '30s', '2m', '10m', '1h', '4h ✓', '12h', '72h'].map((t, i) => (
                      <li key={t} className={`flex-1 flex-col items-center gap-1.5 ${i > 5 ? 'hidden sm:flex' : 'flex'}`}>
                        <span className={`h-3 w-full rounded-sm ${i < 5 ? 'bg-red-400/30' : i === 5 ? 'bg-violet-400' : 'border border-dashed border-gray-700'}`} />
                        <span className={`text-[11px] tabular-nums ${i === 5 ? 'font-medium text-violet-300' : i > 5 ? 'text-gray-500' : 'text-gray-400'}`}>{t}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-gray-800 bg-gray-900/50" aria-labelledby="rly-how-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 id="rly-how-title" className="rly-reveal text-3xl font-semibold tracking-tight text-gray-100">Live in an afternoon</h2>
            <ol className="rly-reveal mt-10 grid gap-4 md:grid-cols-3">
              {howSteps.map((s, i) => (
                <li key={s.title} className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                  <svg className="size-6 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={i === 0 ? 'M12 5v14M5 12h14' : i === 1 ? 'M4 12h13M13 7l5 5-5 5' : 'M4 12.5 9 17.5 20 6.5'} />
                  </svg>
                  <h3 className="mt-4 font-medium text-gray-100">{s.title}</h3>
                  <p className="mt-1 text-sm text-gray-400">{s.body}</p>
                  <p className="mt-4 font-mono text-xs text-gray-400">{s.api}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="benchmarks" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-20 sm:px-6 lg:py-24" aria-labelledby="rly-bench-title">
          <div className="rly-reveal max-w-2xl">
            <h2 id="rly-bench-title" className="text-3xl font-semibold tracking-tight text-gray-100">Measured on 4.1 billion events</h2>
            <p className="mt-3 text-lg text-gray-400">Time from your API call to your customer&apos;s 2xx response, across every region, November 1–30, 2026.</p>
          </div>
          <div className="rly-reveal mt-10 grid gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-6 lg:col-span-3">
              <h3 className="text-sm font-medium text-gray-100">Delivery latency by percentile</h3>
              <dl className="mt-6 space-y-4 text-[13px]">
                {percentiles.map((p) => (
                  <div key={p.label} className="grid grid-cols-[3.5rem_1fr_4.5rem] items-center gap-3">
                    <dt className="text-gray-400">{p.label}</dt>
                    <dd className="h-2.5 rounded-full bg-gray-800"><div className="h-2.5 rounded-full bg-violet-400" style={{ width: `${Math.min(100, p.ms / 10)}%` }} /></dd>
                    <dd className="text-right font-medium text-gray-100 tabular-nums">{p.ms} ms</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-xs text-gray-400">Scale is linear to 1,000 ms. Excludes time your customer&apos;s server spends handling the request.</p>
            </div>
            <dl className="grid grid-cols-2 gap-4 lg:col-span-2">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-gray-800 bg-gray-900 p-5"><dt className="text-xs text-gray-400">{s.label}</dt><dd className="mt-1 text-2xl font-semibold text-gray-100 tabular-nums">{s.value}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-16 border-t border-gray-800 bg-gray-900/50" aria-labelledby="rly-pricing-title">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="rly-reveal max-w-2xl">
              <h2 id="rly-pricing-title" className="text-3xl font-semibold tracking-tight text-balance text-gray-100">Pay per event. The first {freeLabel} every month are free.</h2>
              <p className="mt-3 text-lg text-gray-400">Retries are free. You pay once per event per endpoint, however many attempts it takes.</p>
            </div>
            <div className="rly-reveal mt-10 grid gap-4 lg:grid-cols-5">
              <article className="rounded-xl border-2 border-violet-400 bg-gray-900 p-6 lg:col-span-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-medium text-gray-100">Usage</h3>
                  <p className="text-sm text-gray-400">Billed monthly in arrears</p>
                </div>
                <label htmlFor="rly-events" className="mt-6 flex items-baseline justify-between gap-3 text-sm text-gray-400">Events per month <output htmlFor="rly-events" className="text-base font-semibold text-gray-100 tabular-nums">{fmt(events$)}</output></label>
                <input
                  id="rly-events"
                  type="range"
                  min={0}
                  max={STOPS.length - 1}
                  step={1}
                  value={stop}
                  onChange={(e) => setStop(Number(e.target.value))}
                  aria-valuetext={`${fmt(events$)} events, ${cost ? money(cost) : 'free'} a month`}
                  className="rly-range mt-4 w-full"
                  style={{ ['--p' as string]: `${(stop / (STOPS.length - 1)) * 100}%` }}
                />
                <div className="relative mt-2 h-4 text-[11px] text-gray-500 tabular-nums" aria-hidden="true"><span className="absolute left-0">10k</span><span className="absolute left-[45.45%] -translate-x-1/2">1M</span><span className="absolute right-0">100M</span></div>
                <div className="mt-6 flex flex-wrap items-end justify-between gap-4 rounded-lg bg-gray-800/60 p-4">
                  <div>
                    <p className="text-xs text-gray-400">Estimated monthly cost</p>
                    <p className="mt-0.5 text-4xl font-semibold tracking-tight text-gray-100 tabular-nums"><output aria-live="polite">{cost ? money(cost) : '$0'}</output></p>
                  </div>
                  <p className="text-right text-xs text-gray-400"><span className="tabular-nums">{cost ? money(Math.round((cost / events$) * 1e6) / 100) : '$0.00'}</span> per 10,000 events overall</p>
                </div>
                <table className="mt-6 w-full text-left text-sm">
                  <caption className="sr-only">Price tiers</caption>
                  <thead className="text-xs text-gray-400"><tr><th scope="col" className="pb-2 font-normal">Events per month</th><th scope="col" className="pb-2 text-right font-normal">Price</th></tr></thead>
                  <tbody className="divide-y divide-gray-800 text-gray-300">
                    {tiers.map((t, i) => (
                      <tr key={t.label} className={i === tierIndex ? 'bg-violet-400/10' : ''}>
                        <td className="py-2.5">{t.label}</td>
                        <td className="py-2.5 text-right font-medium text-gray-100 tabular-nums">{t.per10k ? `$${t.per10k.toFixed(2)} per 10k` : 'Free'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <a href="#start" onClick={onStart} className="mt-6 block rounded-lg bg-violet-400 px-4 py-2.5 text-center text-sm font-medium text-gray-950 hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none">{ctaLabel}</a>
                <p className="mt-3 text-center text-xs text-gray-400">No card until you pass {freeLabel} events. Cancel any time.</p>
              </article>
              <article className="flex flex-col rounded-xl border border-gray-800 bg-gray-900 p-6 lg:col-span-2">
                <h3 className="font-medium text-gray-100">Scale</h3>
                <p className="mt-1 text-sm text-gray-400">For platforms where a missed webhook is a missed payment.</p>
                <p className="mt-6 flex items-baseline gap-1"><span className="text-sm text-gray-400">from</span><span className="text-4xl font-semibold tracking-tight text-gray-100 tabular-nums">$1,500</span><span className="text-sm text-gray-400">/ month</span></p>
                <ul className="mt-6 space-y-2.5 text-sm text-gray-400">
                  {['99.99% delivery SLA with credits', 'Static IPs for customer allowlists', '90-day log retention, SSO, audit log', 'EU-only data residency', 'Shared Slack channel, 1-hour response'].map((f) => <li key={f} className="flex gap-2"><Check />{f}</li>)}
                </ul>
                <a href="#" className={`mt-auto block rounded-lg border border-gray-800 px-4 py-2.5 text-center text-sm font-medium text-gray-100 hover:bg-gray-900/50 ${ring}`}>Talk to an engineer</a>
              </article>
            </div>

            <div className="rly-reveal mt-16 grid gap-4 md:grid-cols-3" aria-label="What customers say">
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

        <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-24" aria-labelledby="rly-faq-title">
          <h2 id="rly-faq-title" className="text-3xl font-semibold tracking-tight text-gray-100">Questions engineers ask first</h2>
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

        <section id="start" className="px-4 pb-20 sm:px-6" aria-labelledby="rly-cta-title">
          <div className="mx-auto max-w-6xl rounded-2xl border border-gray-800 bg-gray-900 px-6 py-14 text-center sm:px-12">
            <h2 id="rly-cta-title" className="text-3xl font-semibold tracking-tight text-balance text-white">Send your first webhook in five minutes</h2>
            <p className="mx-auto mt-3 max-w-xl text-gray-500">Create a key, paste the snippet, watch the delivery show up in your log.</p>
            <a href="#" onClick={onStart} className="mt-8 inline-block rounded-lg bg-violet-400 px-5 py-3 text-[15px] font-medium text-gray-950 hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none">{ctaLabel}</a>
            <p className="mt-4 text-sm text-gray-400">{freeLabel} events a month free. No card.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 text-sm sm:px-6 md:flex-row md:justify-between">
          <div>
            <p className="flex items-center gap-2 font-semibold text-gray-100"><Logo size="size-6" />{brandName}</p>
            <p className="mt-2 max-w-xs text-gray-400">Webhook delivery with retries, signing and replay.</p>
          </div>
          <nav className="grid grid-cols-2 gap-x-12 gap-y-2 sm:grid-cols-3" aria-label="Footer">
            {['Docs', 'API reference', 'Status', 'Pricing', 'Changelog', 'Security'].map((l) => (
              <a key={l} href="#" className="text-gray-400 hover:text-gray-100">{l}</a>
            ))}
          </nav>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-10 text-xs text-gray-400 sm:px-6">© 2026 {brandName} Systems, Inc.</p>
      </footer>
    </div>
  )
}
