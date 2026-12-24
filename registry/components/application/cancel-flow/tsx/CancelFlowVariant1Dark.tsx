import { useState } from 'react'
import type { FormEvent } from 'react'

export type CancelReason = 'expensive' | 'features' | 'switching' | 'unused' | 'other'

export type CancelOffer = {
  lead: string
  title: string
  body: string
  acceptedTitle: string
  acceptedBody: string
}

export type CancelFlowVariant1DarkProps = {
  planName?: string
  accessUntil?: string
  accessUntilShort?: string
  consequences?: string[]
  receiptEmail?: string
  offers?: Record<'expensive' | 'features' | 'pause', CancelOffer>
  onAcceptOffer?: (reason: CancelReason, otherText: string) => void
  onCancel?: (reason: CancelReason, otherText: string) => void
  className?: string
}

const reasons: { value: CancelReason; label: string }[] = [
  { value: 'expensive', label: 'Too expensive' },
  { value: 'features', label: 'Missing features' },
  { value: 'switching', label: 'Switching tools' },
  { value: 'unused', label: 'Not using it' },
  { value: 'other', label: 'Other' },
]

const defaultOffers: Record<'expensive' | 'features' | 'pause', CancelOffer> = {
  expensive: {
    lead: 'Since price is the issue',
    title: '50% off for 3 months',
    body: 'Keep Team at $24/seat instead of $48 through June 2026. Your 12 seats stay as they are.',
    acceptedTitle: '50% off applied · $288/mo through Jun 30',
    acceptedBody: 'Your next 3 invoices are discounted automatically.',
  },
  features: {
    lead: 'Tell us what is missing',
    title: 'Talk to us, book 15 min',
    body: 'A call with Priya Shah from our product team. Most of last quarter’s releases started on calls like this.',
    acceptedTitle: 'Call requested · Priya will email you today',
    acceptedBody: 'Your plan stays active. Pick any 15-minute slot from her email.',
  },
  pause: {
    lead: 'Need a break instead?',
    title: 'Pause for 2 months',
    body: 'Keep your projects, seats and settings without being billed. Billing resumes on Jun 14, 2026.',
    acceptedTitle: 'Paused · billing resumes Jun 14',
    acceptedBody: 'Your workspace stays read-only until then. Unpause anytime.',
  },
}

const focusRing = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'
const primary = `h-8 rounded-md bg-blue-500 px-3 font-medium text-white hover:bg-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 rounded-md px-1 font-medium text-gray-400 hover:text-gray-100 ${focusRing}`}>
      <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path d="M10 3.5 5.5 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Back
    </button>
  )
}

/**
 * Copy-and-own Tailwind component. A three-step cancellation flow: reason, a retention offer chosen by
 * the reason, and a destructive confirmation that ends in a quiet receipt.
 */
export function CancelFlowVariant1Dark({
  planName = 'Team',
  accessUntil = 'Apr 14, 2026',
  accessUntilShort = 'Apr 14',
  consequences = ['12 seats lose access to Northwind Labs', 'Projects turn read-only; data is kept for 90 days', 'No further charges to Visa ending 4242'],
  receiptEmail = 'ap@northwind.dev',
  offers = defaultOffers,
  onAcceptOffer,
  onCancel,
  className,
}: CancelFlowVariant1DarkProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [reason, setReason] = useState<CancelReason | null>(null)
  const [otherText, setOtherText] = useState('')
  const [result, setResult] = useState({ title: '', body: '' })

  const offer = offers[reason === 'expensive' || reason === 'features' ? reason : 'pause']

  const finish = (title: string, body: string) => {
    setResult({ title, body })
    setStep(4)
  }

  const submitReason = (event: FormEvent) => {
    event.preventDefault()
    if (reason) setStep(2)
  }

  const restart = () => {
    setReason(null)
    setOtherText('')
    setStep(1)
  }

  return (
    <section aria-label="Cancel subscription" className={`rounded-xl border border-gray-800 bg-gray-900 text-[13px] text-gray-100 ${className ?? ''}`}>
      <div className="flex items-center justify-between border-b border-gray-800 px-5 py-3">
        <ol className="flex items-center gap-1.5" aria-label="Cancellation progress">
          {['Reason', 'Offer', 'Confirm'].map((name, i) => (
            <li
              key={name}
              aria-current={i + 1 === step ? 'step' : undefined}
              className={
                i + 1 === step
                  ? 'h-1.5 w-5 rounded-full bg-blue-500 transition-all'
                  : i + 1 < step
                    ? 'size-1.5 rounded-full bg-blue-500 transition-all'
                    : 'size-1.5 rounded-full bg-gray-700 transition-all'
              }
            >
              <span className="sr-only">{name}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-gray-400 tabular-nums">{step <= 3 ? `Step ${step} of 3` : 'Done'}</p>
      </div>

      {step === 1 && (
        <form onSubmit={submitReason} className="p-5">
          <h2 className="text-sm font-medium">Why are you cancelling?</h2>
          <p className="mt-1 text-gray-400">Pick the closest reason. It goes straight to our product team.</p>
          <fieldset className="mt-4 flex flex-col gap-2">
            <legend className="sr-only">Reason for cancelling</legend>
            {reasons.map((r) => (
              <label
                key={r.value}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-800 px-3 py-2.5 hover:bg-gray-800/60 has-checked:border-blue-500 has-checked:bg-blue-500/10"
              >
                <input
                  type="radio"
                  name="cancel-reason"
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => setReason(r.value)}
                  className="size-4 border-gray-700 bg-gray-900 text-blue-400 checked:bg-blue-500 focus:ring-blue-500"
                />
                {r.label}
              </label>
            ))}
            {reason === 'other' && (
              <textarea
                autoFocus
                rows={2}
                aria-label="Tell us more"
                placeholder="What could we have done better?"
                value={otherText}
                onChange={(e) => setOtherText(e.target.value)}
                className="rounded-lg border border-gray-800 bg-gray-900 px-3 py-2 text-[13px] text-gray-100 placeholder:text-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              />
            )}
          </fieldset>
          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => finish(`Still on ${planName}`, `Nothing changed. Your plan renews on ${accessUntil}.`)}
              className={`rounded-md px-1 font-medium text-gray-400 hover:text-gray-100 ${focusRing}`}
            >
              Keep my plan
            </button>
            <button type="submit" disabled={!reason} className={primary}>
              Continue
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="p-5">
          <h2 className="text-sm font-medium">Before you go</h2>
          <p className="mt-1 text-gray-400">{offer.lead}</p>
          <div className="mt-4 rounded-lg border border-gray-800 p-4">
            <p className="text-xs font-medium text-blue-400">Offer for Northwind Labs</p>
            <p className="mt-1 text-sm font-medium">{offer.title}</p>
            <p className="mt-1 text-gray-400">{offer.body}</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <BackButton onClick={() => setStep(1)} />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className={`h-8 rounded-md border border-gray-800 px-3 font-medium text-gray-300 hover:bg-gray-800/60 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${focusRing}`}
              >
                Continue cancelling
              </button>
              <button
                type="button"
                onClick={() => {
                  if (reason) onAcceptOffer?.(reason, otherText)
                  finish(offer.acceptedTitle, offer.acceptedBody)
                }}
                className={primary}
              >
                Accept offer
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="p-5">
          <h2 className="text-sm font-medium">Cancel your {planName} plan?</h2>
          <p className="mt-1 text-gray-400">
            You keep full access until <span className="text-gray-100">{accessUntil}</span>, the end of this billing period. After that:
          </p>
          <ul className="mt-3 flex flex-col gap-1.5 text-gray-300">
            {consequences.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-2 size-1 shrink-0 rounded-full bg-gray-400" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-3">
            <BackButton onClick={() => setStep(2)} />
            <button
              type="button"
              onClick={() => {
                if (reason) onCancel?.(reason, otherText)
                finish(`Cancelled · access until ${accessUntilShort}`, `Receipt sent to ${receiptEmail}. You can resubscribe anytime from Billing.`)
              }}
              className="h-8 rounded-md bg-red-600 px-3 font-medium text-white hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
            >
              Cancel subscription
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="flex items-start gap-3 p-5">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-gray-800 text-gray-400">
            <svg className="size-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="flex-1">
            <p className="font-medium">{result.title}</p>
            <p className="mt-0.5 text-gray-400">{result.body}</p>
            <button type="button" onClick={restart} className={`mt-3 rounded-md font-medium text-blue-400 hover:underline ${focusRing}`}>
              Undo
            </button>
          </div>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {step === 4 ? result.title : ''}
      </p>
    </section>
  )
}
