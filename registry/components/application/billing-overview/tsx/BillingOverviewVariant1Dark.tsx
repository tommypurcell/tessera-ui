import { useState } from 'react'
import type { FormEvent } from 'react'

export type BillingPlan = { id: string; name: string; pricePerSeat: number }

export type BillingInvoice = { id: string; date: string; amount: number; status: 'Paid' }

export type BillingOverviewVariant1DarkProps = {
  workspace?: string
  plans?: BillingPlan[]
  currentPlanId?: string
  seats?: number
  card?: { brand: string; last4: string; expires: string }
  billingEmail?: string
  usage?: { label: string; used: number; limit: number; display: string }[]
  resetsIn?: string
  invoices?: BillingInvoice[]
  onPlanChange?: (planId: string) => void
  onCardSave?: (cardNumber: string) => void
  onDownload?: (invoiceId: string) => void
  className?: string
}

const defaultPlans: BillingPlan[] = [
  { id: 'starter', name: 'Starter', pricePerSeat: 24 },
  { id: 'team', name: 'Team', pricePerSeat: 48 },
  { id: 'business', name: 'Business', pricePerSeat: 79 },
]

const defaultInvoices: BillingInvoice[] = [
  { id: 'INV-2026-0301', date: 'Mar 1, 2026', amount: 576, status: 'Paid' },
  { id: 'INV-2026-0201', date: 'Feb 1, 2026', amount: 576, status: 'Paid' },
  { id: 'INV-2026-0101', date: 'Jan 1, 2026', amount: 528, status: 'Paid' },
]

const defaultUsage = [
  { label: 'API requests', used: 182000, limit: 250000, display: '182k / 250k' },
  { label: 'Storage', used: 61, limit: 100, display: '61 / 100 GB' },
]

const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const brandOf = (digits: string) =>
  digits[0] === '4' ? 'Visa' : digits[0] === '5' ? 'Mastercard' : digits[0] === '3' ? 'Amex' : 'Card'

const focusRing = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none'
const secondaryButton = `h-7 shrink-0 rounded-md border border-gray-800 px-2.5 font-medium text-gray-300 hover:bg-gray-800/60 ${focusRing}`

/**
 * Copy-and-own Tailwind component. A four-cell billing settings block: current plan with an inline
 * plan switcher, payment method with an inline card-number form, usage meters, and recent invoices.
 */
export function BillingOverviewVariant1Dark({
  workspace = 'Northwind Labs · Next invoice Apr 1, 2026',
  plans = defaultPlans,
  currentPlanId = 'team',
  seats = 12,
  card = { brand: 'Visa', last4: '4242', expires: '08/2028' },
  billingEmail = 'ap@northwind.dev',
  usage = defaultUsage,
  resetsIn = 'Resets in 9 days',
  invoices = defaultInvoices,
  onPlanChange,
  onCardSave,
  onDownload,
  className,
}: BillingOverviewVariant1DarkProps) {
  const [planOpen, setPlanOpen] = useState(false)
  const [planId, setPlanId] = useState(currentPlanId)
  const [cardOpen, setCardOpen] = useState(false)
  const [cardInput, setCardInput] = useState('')
  const [savedCard, setSavedCard] = useState({ ...card, meta: `Expires ${card.expires}` })
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const plan = plans.find((p) => p.id === planId) ?? plans[0]
  const current = plans.find((p) => p.id === currentPlanId) ?? plans[0]
  const diff = (plan.pricePerSeat - current.pricePerSeat) * seats
  const digits = cardInput.replace(/\D/g, '')

  const choosePlan = (id: string) => {
    setPlanId(id)
    onPlanChange?.(id)
  }

  const saveCard = (event: FormEvent) => {
    event.preventDefault()
    if (digits.length < 16) return
    const brand = brandOf(digits)
    setSavedCard({ brand, last4: digits.slice(-4), expires: '', meta: 'Added just now' })
    setCardInput('')
    setCardOpen(false)
    setAnnouncement(`Payment method updated to ${brand} ending ${digits.slice(-4)}`)
    onCardSave?.(digits)
  }

  const download = (id: string) => {
    setDownloaded(id)
    setAnnouncement(`Downloading ${id}.pdf`)
    onDownload?.(id)
    window.setTimeout(() => setDownloaded(null), 1400)
  }

  return (
    <section aria-label="Billing" className={`rounded-xl border border-gray-800 bg-gray-900 text-[13px] text-gray-100 ${className ?? ''}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-gray-800 px-5 py-4">
        <h2 className="text-sm font-medium">Billing</h2>
        <p className="text-xs text-gray-400">{workspace}</p>
      </header>

      <div className="grid sm:grid-cols-2">
        <div className="flex flex-col gap-3 border-b border-gray-800 p-5 sm:border-r">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-gray-400">Current plan</p>
              <p className="mt-1 text-sm font-medium">{plan.name}</p>
              <p className="mt-0.5 text-gray-400 tabular-nums">
                ${plan.pricePerSeat}/seat/mo · {seats} seats
              </p>
            </div>
            <button type="button" aria-expanded={planOpen} onClick={() => setPlanOpen(!planOpen)} className={secondaryButton}>
              {planOpen ? 'Done' : 'Change plan'}
            </button>
          </div>
          {planOpen && (
            <div>
              <div role="radiogroup" aria-label="Plan" className="grid grid-cols-3 gap-1 rounded-lg bg-gray-800 p-1">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={p.id === planId}
                    onClick={() => choosePlan(p.id)}
                    className={
                      p.id === planId
                        ? 'rounded-md bg-gray-700 px-2 py-1.5 text-center text-gray-100 shadow-sm focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'
                        : 'rounded-md px-2 py-1.5 text-center text-gray-400 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'
                    }
                  >
                    {p.name}
                    <span className="block text-xs tabular-nums">${p.pricePerSeat}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {diff === 0 ? "You're on this plan." : `${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}/mo, starts on your Apr 1 invoice.`}
              </p>
            </div>
          )}
          <p className="mt-auto flex items-baseline justify-between border-t border-gray-800 pt-3 text-gray-400">
            Monthly total <span className="text-sm font-medium text-gray-100 tabular-nums">{money(plan.pricePerSeat * seats)}</span>
          </p>
        </div>

        <div className="flex flex-col gap-3 border-b border-gray-800 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-gray-400">Payment method</p>
              <p className="mt-1 flex items-center gap-2">
                <span className="inline-flex h-5 w-8 items-center justify-center rounded border border-gray-800 text-[9px] font-medium tracking-wide text-gray-300">
                  {savedCard.brand === 'Mastercard' ? 'MC' : savedCard.brand.toUpperCase()}
                </span>
                <span className="text-sm font-medium">
                  {savedCard.brand} ending {savedCard.last4}
                </span>
              </p>
              <p className="mt-0.5 text-gray-400 tabular-nums">{savedCard.meta}</p>
            </div>
            <button type="button" aria-expanded={cardOpen} onClick={() => setCardOpen(!cardOpen)} className={secondaryButton}>
              {cardOpen ? 'Cancel' : 'Update'}
            </button>
          </div>
          {cardOpen && (
            <form onSubmit={saveCard} className="flex flex-col gap-2">
              <label htmlFor="billing-card-number" className="text-xs text-gray-400">
                Card number
              </label>
              <div className="flex gap-2">
                <input
                  id="billing-card-number"
                  autoFocus
                  inputMode="numeric"
                  autoComplete="cc-number"
                  maxLength={19}
                  placeholder="1234 5678 9012 3456"
                  value={cardInput}
                  onChange={(e) => {
                    const next = e.target.value.replace(/\D/g, '').slice(0, 16)
                    setCardInput(next.replace(/(\d{4})(?=\d)/g, '$1 '))
                  }}
                  className="h-8 min-w-0 flex-1 rounded-md border border-gray-700 bg-gray-950 px-2.5 font-mono text-[13px] text-gray-100 tabular-nums placeholder:text-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={digits.length < 16}
                  className={`h-8 rounded-md bg-blue-500 px-3 font-medium text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
                >
                  Save
                </button>
              </div>
              <p className="text-xs text-gray-400 tabular-nums">
                {digits.length ? `${brandOf(digits)} · ${digits.length} of 16 digits` : '16 digits · 0 entered'}
              </p>
            </form>
          )}
          <p className="mt-auto flex items-center gap-1.5 border-t border-gray-800 pt-3 text-gray-400">
            <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="7" width="10" height="7" rx="1.5" />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
            </svg>
            Billing email <span className="ml-auto font-mono text-xs text-gray-300">{billingEmail}</span>
          </p>
        </div>

        <div className="flex flex-col gap-3 border-b border-gray-800 p-5 sm:border-r sm:border-b-0">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs text-gray-400">Usage this period</p>
            <p className="text-xs text-gray-400">{resetsIn}</p>
          </div>
          {usage.map((meter) => {
            const [used, limit] = meter.display.split(' / ')
            return (
              <div key={meter.label}>
                <div className="flex items-baseline justify-between">
                  <span>{meter.label}</span>
                  <span className="text-gray-400 tabular-nums">
                    <span className="text-gray-100">{used}</span> / {limit}
                  </span>
                </div>
                <div
                  role="meter"
                  aria-label={meter.label}
                  aria-valuemin={0}
                  aria-valuemax={meter.limit}
                  aria-valuenow={meter.used}
                  aria-valuetext={meter.display}
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-800"
                >
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${(meter.used / meter.limit) * 100}%` }} />
                </div>
              </div>
            )
          })}
          <p className="mt-auto border-t border-gray-800 pt-3 text-gray-400">
            Overage billed at <span className="text-gray-100 tabular-nums">$0.40</span> per 1k requests
          </p>
        </div>

        <div className="flex flex-col gap-1 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs text-gray-400">Invoices</p>
            <button type="button" className="text-xs font-medium text-blue-400 hover:underline focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
              View all
            </button>
          </div>
          <ul className="divide-y divide-gray-800">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex items-center gap-3 py-2">
                <span className="flex-1 text-gray-300">{invoice.date}</span>
                <span className="tabular-nums">{money(invoice.amount)}</span>
                <span className="rounded-full bg-green-500/10 px-1.5 py-0.5 text-xs font-medium text-green-400 ring-1 ring-green-500/25 ring-inset">
                  {invoice.status}
                </span>
                <button
                  type="button"
                  aria-label={`Download invoice ${invoice.id}`}
                  onClick={() => download(invoice.id)}
                  className="-mr-1.5 inline-flex size-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-800/60 hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                >
                  {downloaded === invoice.id ? (
                    <svg className="size-4 text-green-400" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                      <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                      <path d="M8 2.5v7.5m0 0L5 7m3 3 3-3M3 12.5h10" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
