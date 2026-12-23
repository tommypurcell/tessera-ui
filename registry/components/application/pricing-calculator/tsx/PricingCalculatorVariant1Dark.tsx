import { useEffect, useRef, useState } from 'react'

export type PricingCalculatorPlan = {
  name: string
  description: string
  /** Per-seat monthly price for the 1–9, 10–49 and 50+ tiers. */
  tiers: [number, number, number]
  features: string[]
}

export type PricingCalculatorVariant1DarkProps = {
  plans?: PricingCalculatorPlan[]
  defaultSeats?: number
  maxSeats?: number
  defaultPeriod?: 'monthly' | 'yearly'
  onChange?: (value: { seats: number; period: 'monthly' | 'yearly'; recommended: string }) => void
  className?: string
}

const defaultPlans: PricingCalculatorPlan[] = [
  { name: 'Starter', description: 'Core docs and tasks', tiers: [12, 10, 9], features: ['5 GB storage per seat', 'Email support', '30-day history'] },
  { name: 'Team', description: 'Shared workspaces and roles', tiers: [24, 20, 17], features: ['50 GB storage per seat', 'Roles and guest access', '1-year history'] },
  { name: 'Business', description: 'SSO, audit log, SLA', tiers: [40, 34, 29], features: ['SAML SSO and SCIM', 'Audit log export', '99.9% uptime SLA'] },
]

const tierLabels = ['1–9', '10–49', '50+']
const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
const tierOf = (seats: number) => (seats >= 50 ? 2 : seats >= 10 ? 1 : 0)

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = performance.now()
    const origin = from.current
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 280)
      const next = origin + (value - origin) * (1 - Math.pow(1 - t, 3))
      from.current = next
      setShown(next)
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])

  return <>{usd(shown)}</>
}

const segOn = 'rounded-md bg-gray-700 px-3 py-1 font-medium text-gray-100 shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'
const segOff = 'rounded-md px-3 py-1 font-medium text-gray-400 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'

/**
 * Copy-and-own Tailwind component. A seat-count slider and billing-period toggle that recompute three
 * plan totals live, with a volume tier table, a moving Recommended tag, and yearly savings.
 */
export function PricingCalculatorVariant1Dark({
  plans = defaultPlans,
  defaultSeats = 31,
  maxSeats = 200,
  defaultPeriod = 'yearly',
  onChange,
  className,
}: PricingCalculatorVariant1DarkProps) {
  const [seats, setSeats] = useState(defaultSeats)
  const [period, setPeriod] = useState<'monthly' | 'yearly'>(defaultPeriod)

  const tier = tierOf(seats)
  const rec = Math.min(tier, plans.length - 1)
  const yearly = period === 'yearly'
  const pct = (seats - 1) / (maxSeats - 1)
  const recMonthly = plans[rec].tiers[tier] * seats
  const seatWord = seats === 1 ? 'seat' : 'seats'

  const update = (nextSeats: number, nextPeriod: 'monthly' | 'yearly') => {
    setSeats(nextSeats)
    setPeriod(nextPeriod)
    onChange?.({ seats: nextSeats, period: nextPeriod, recommended: plans[Math.min(tierOf(nextSeats), plans.length - 1)].name })
  }

  return (
    <section aria-label="Pricing calculator" className={`rounded-xl border border-gray-800 bg-gray-900 text-[13px] text-gray-100 ${className ?? ''}`}>
      <div className="flex flex-col gap-5 border-b border-gray-800 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 sm:max-w-sm">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-medium">
              <label htmlFor="pricing-seats">Seats</label>
            </h2>
            <span className="text-xs text-gray-400">1 – {maxSeats}</span>
          </div>
          <div className="relative mt-9">
            <output
              htmlFor="pricing-seats"
              className="absolute -top-8 -translate-x-1/2 rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-900 tabular-nums"
              style={{ left: `calc(${pct * 100}% + ${8 - pct * 16}px)` }}
            >
              {seats}
            </output>
            <input
              id="pricing-seats"
              type="range"
              min={1}
              max={maxSeats}
              value={seats}
              aria-valuetext={`${seats} ${seatWord}`}
              onChange={(e) => update(Number(e.target.value), period)}
              style={{ background: `linear-gradient(to right, var(--color-blue-500) ${pct * 100}%, var(--color-gray-700) ${pct * 100}%)` }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gray-700 focus-visible:outline-none [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-gray-900 [&::-moz-range-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-gray-900 [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:shadow-sm focus-visible:[&::-webkit-slider-thumb]:ring-2 focus-visible:[&::-webkit-slider-thumb]:ring-blue-500"
            />
          </div>
          <table className="mt-4 w-full text-xs tabular-nums" aria-label="Per-seat price by volume, billed monthly">
            <thead>
              <tr className="text-gray-400">
                <th className="py-1 text-left font-normal">Per seat / mo</th>
                {tierLabels.map((label, i) => (
                  <th key={label} className={`rounded-t-md px-2 py-1 text-right font-normal ${i === tier ? 'bg-gray-800 text-gray-100' : ''}`}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-gray-400">
              {plans.map((plan, row) => (
                <tr key={plan.name}>
                  <th className="py-1 text-left font-normal text-gray-300">{plan.name}</th>
                  {plan.tiers.map((price, i) => (
                    <td
                      key={i}
                      className={`px-2 py-1 text-right ${row === plans.length - 1 ? 'rounded-b-md' : ''} ${i === tier ? 'bg-gray-800 text-gray-100' : ''}`}
                    >
                      ${price}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-lg bg-gray-800 p-1">
            {(['monthly', 'yearly'] as const).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={period === p} onClick={() => update(seats, p)} className={period === p ? segOn : segOff}>
                {p === 'monthly' ? 'Monthly' : 'Yearly'}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400">Yearly: 2 months free</p>
        </div>
      </div>

      <div className="grid gap-3 p-5 sm:grid-cols-3">
        {plans.map((plan, i) => {
          const monthly = plan.tiers[tier] * seats
          return (
            <article key={plan.name} className={`flex flex-col rounded-lg border p-4 transition-colors ${i === rec ? 'border-blue-500' : 'border-gray-800'}`}>
              <div className="flex h-5 items-center justify-between gap-2">
                <h3 className="font-medium">{plan.name}</h3>
                {i === rec && (
                  <span className="rounded-full bg-blue-500/10 px-1.5 py-0.5 text-xs font-medium text-blue-300 ring-1 ring-blue-400/30 ring-inset">Recommended</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-gray-400">{plan.description}</p>
              <p className="mt-4 text-xl font-medium tracking-tight tabular-nums">
                <CountUp value={yearly ? monthly * 10 : monthly} />
                <span className="text-[13px] font-normal text-gray-400">{yearly ? '/yr' : '/mo'}</span>
              </p>
              <p className="mt-0.5 text-xs text-gray-400 tabular-nums">
                ${yearly ? ((plan.tiers[tier] * 10) / 12).toFixed(2) : plan.tiers[tier]} per seat / mo
              </p>
              <ul className="mt-4 hidden flex-col gap-1.5 text-gray-400 sm:flex">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </article>
          )
        })}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-gray-800 px-5 py-3">
        <p className="text-gray-400 tabular-nums">
          {plans[rec].name} for {seats} {seatWord} · {usd(yearly ? recMonthly * 10 : recMonthly)}
          {yearly ? '/yr' : '/mo'}
        </p>
        <p aria-live="polite" className={`font-medium tabular-nums ${yearly ? 'text-green-400' : 'text-gray-400'}`}>
          {yearly ? `You save ${usd(recMonthly * 2)}/yr` : `Switch to yearly to save ${usd(recMonthly * 2)}/yr`}
        </p>
      </footer>
    </section>
  )
}
