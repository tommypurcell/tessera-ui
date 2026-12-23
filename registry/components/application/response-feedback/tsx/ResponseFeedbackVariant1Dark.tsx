import { useId, useState } from 'react'
import type { ReactNode } from 'react'

export type ResponseFeedbackPayload = { vote: 'up' | 'down'; reasons: string[]; note: string }

export type ResponseFeedbackVariant1DarkProps = {
  /** The answer the feedback is about. */
  children?: ReactNode
  reasons?: string[]
  onSubmit?: (feedback: ResponseFeedbackPayload) => void
  onUndo?: () => void
  className?: string
}

const DEFAULT_REASONS = ['Inaccurate', 'Too long', 'Off topic', 'Unsafe']

const thumbClass =
  'flex size-7 items-center justify-center rounded-md text-gray-500 hover:bg-gray-800 hover:text-gray-300 aria-pressed:bg-blue-500/10 aria-pressed:text-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'

function CheckIcon() {
  return (
    <svg className="size-3.5 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
    </svg>
  )
}

const defaultAnswer = (
  <p className="text-sm leading-6 text-gray-100">
    Limits apply per API key: 120 requests a minute, refilled continuously. A burst above that returns{' '}
    <code className="rounded bg-gray-800 px-1 py-0.5 font-mono text-[13px]">429</code> with a{' '}
    <code className="rounded bg-gray-800 px-1 py-0.5 font-mono text-[13px]">Retry-After</code> header, so clients should back off instead of retrying at once.
  </p>
)

/**
 * Copy-and-own Tailwind component. Thumbs up/down under an answer; thumbs down slides open reason
 * chips and an optional note, and submitting collapses to a thank-you line with undo.
 */
export function ResponseFeedbackVariant1Dark({ children = defaultAnswer, reasons = DEFAULT_REASONS, onSubmit, onUndo, className }: ResponseFeedbackVariant1DarkProps) {
  const id = useId()
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const open = vote === 'down' && !submitted
  const canSubmit = picked.length > 0 || note.trim() !== ''

  const submit = () => {
    if (!canSubmit) return
    setSubmitted(true)
    onSubmit?.({ vote: 'down', reasons: picked, note: note.trim() })
  }

  const live = submitted ? 'Thanks for the feedback' : vote === 'up' ? 'Marked helpful' : ''

  return (
    <article className={`rounded-xl border border-gray-800 bg-gray-900 p-4 shadow-sm ${className ?? ''}`}>
      {children}

      <div className="mt-3 border-t border-gray-800 pt-2.5">
        {submitted ? null : (
          <div className="flex min-h-7 items-center gap-2">
            <span className="text-xs text-gray-400">Was this helpful?</span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                className={thumbClass}
                aria-pressed={vote === 'up'}
                aria-label="Helpful"
                onClick={() => {
                  const next = vote === 'up' ? null : 'up'
                  setVote(next)
                  if (next === 'up') onSubmit?.({ vote: 'up', reasons: [], note: '' })
                }}
              >
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinejoin="round" d="M7 10v10H4V10h3Zm0 0 4-7a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7" />
                </svg>
              </button>
              <button type="button" className={thumbClass} aria-pressed={vote === 'down'} aria-label="Not helpful" onClick={() => setVote(vote === 'down' ? null : 'down')}>
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinejoin="round" d="M17 14V4h3v10h-3Zm0 0-4 7a2 2 0 0 1-2-2v-4H5.5a2 2 0 0 1-2-2.3l1.2-7A2 2 0 0 1 6.7 4H17" />
                </svg>
              </button>
            </div>
            {vote === 'up' ? (
              <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                <CheckIcon />
                Marked helpful
              </span>
            ) : null}
          </div>
        )}

        <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out data-[open=true]:grid-rows-[1fr]" data-open={open} inert={!open}>
          <div className="overflow-hidden">
            <div className="flex flex-col gap-2.5 pt-2.5">
              <p id={`${id}-label`} className="text-xs font-medium text-gray-300">
                What went wrong?
              </p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby={`${id}-label`}>
                {reasons.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    aria-pressed={picked.includes(reason)}
                    onClick={() => setPicked((current) => (current.includes(reason) ? current.filter((r) => r !== reason) : [...current, reason]))}
                    className="inline-flex h-7 items-center rounded-md border border-gray-800 px-2.5 text-[13px] text-gray-300 aria-pressed:border-blue-500/40 aria-pressed:bg-blue-500/10 aria-pressed:text-blue-300 aria-[pressed=false]:hover:bg-gray-800/50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <label htmlFor={`${id}-note`} className="sr-only">
                  Add a note (optional)
                </label>
                <input
                  id={`${id}-note`}
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submit()
                  }}
                  placeholder="Add a note (optional)"
                  className="block h-8 min-w-0 flex-1 rounded-md border-gray-800 bg-gray-900 px-2.5 text-[13px] text-gray-100 placeholder:text-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={submit}
                  disabled={!canSubmit}
                  className="h-8 shrink-0 rounded-md bg-blue-500 px-3 text-[13px] font-medium text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-gray-800 disabled:text-gray-500"
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>

        {submitted ? (
          <p className="flex min-h-7 items-center gap-1.5 text-xs text-gray-400">
            <CheckIcon />
            Thanks for the feedback ·
            <button
              type="button"
              onClick={() => {
                setSubmitted(false)
                onUndo?.()
              }}
              className="rounded font-medium text-blue-400 hover:underline focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              Undo
            </button>
          </p>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {live}
        </p>
      </div>
    </article>
  )
}
