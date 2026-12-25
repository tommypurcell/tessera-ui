import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

export type ProviderKeyState = 'valid' | 'invalid' | 'unset' | 'verifying'

export type ProviderKey = {
  id: string
  provider: string
  initial: string
  /** Classes for the provider square so providers read apart without logos. */
  squareClassName: string
  /** Prefix kept visible when masked, e.g. "sk-ant-". */
  prefix: string
  /** Full key; empty string when not set. */
  value: string
  state: Exclude<ProviderKeyState, 'verifying'>
  meta: string
  /** Shown under an unset provider. */
  emptyHint?: string
}

export type ProviderKeysVariant1DarkProps = {
  keys?: ProviderKey[]
  /** Called with the new key; resolve true when the provider accepts it. */
  onVerify?: (id: string, value: string) => Promise<boolean>
  onRemove?: (id: string) => void
  revealSeconds?: number
  className?: string
}

const defaultKeys: ProviderKey[] = [
  { id: 'anthropic', provider: 'Anthropic', initial: 'A', squareClassName: 'bg-gray-100 text-gray-900', prefix: 'sk-ant-', value: 'sk-ant-api03-Hq4vN8xT2mLp0Rk7f3a', state: 'valid', meta: 'Verified 2 min ago' },
  { id: 'openai', provider: 'OpenAI', initial: 'O', squareClassName: 'bg-gray-700 text-gray-300', prefix: 'sk-proj-', value: 'sk-proj-W1zb5Yd0Kj8sPq3c91e', state: 'invalid', meta: 'Failed Dec 22 · 401 Unauthorized' },
  { id: 'google', provider: 'Google', initial: 'G', squareClassName: 'border border-gray-800 text-gray-300', prefix: 'AIza', value: '', state: 'unset', meta: '', emptyHint: 'Add a key to use Gemini models' },
]

const pill = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset'
const badges: Record<ProviderKeyState, [string, string]> = {
  valid: ['Valid', `${pill} bg-green-500/10 text-green-400 ring-green-400/25`],
  invalid: ['Invalid', `${pill} bg-red-500/10 text-red-400 ring-red-400/25`],
  unset: ['Not set', `${pill} bg-gray-800 text-gray-400 ring-gray-700`],
  verifying: ['Verifying…', `${pill} bg-gray-800 text-gray-400 ring-gray-700`],
}
const btn = 'rounded-md px-2 py-1 text-xs font-medium tabular-nums disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none'
const calm = 'text-gray-400 hover:bg-gray-800/60 hover:text-gray-100'
const danger = 'text-red-400 hover:bg-red-500/10'

const fakeVerify = () => new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 1400))

function KeyRow({
  item,
  revealSeconds,
  onVerify,
  onRemove,
  announce,
}: {
  item: ProviderKey
  revealSeconds: number
  onVerify: (id: string, value: string) => Promise<boolean>
  onRemove?: (id: string) => void
  announce: (text: string) => void
}) {
  const [state, setState] = useState<ProviderKeyState>(item.state)
  const [value, setValue] = useState(item.value)
  const [meta, setMeta] = useState(item.meta)
  const [left, setLeft] = useState(0)
  const [formOpen, setFormOpen] = useState(item.state === 'unset')
  const [draft, setDraft] = useState('')
  const [confirming, setConfirming] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  useEffect(() => {
    if (!confirming) return
    const t = setTimeout(() => setConfirming(false), 3000)
    return () => clearTimeout(t)
  }, [confirming])

  const masked = value ? (left > 0 ? value : `${item.prefix}••••••••${value.slice(-4)}`) : ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next = draft.trim()
    setDraft('')
    setFormOpen(false)
    setLeft(0)
    setValue(next)
    setState('verifying')
    setMeta(`Checking with ${item.provider}…`)
    const ok = await onVerify(item.id, next)
    setState(ok ? 'valid' : 'invalid')
    setMeta(ok ? 'Verified just now' : 'Rejected just now')
    announce(`${item.provider} key ${ok ? 'verified' : 'rejected'}`)
  }

  const remove = () => {
    if (!confirming) return setConfirming(true)
    setConfirming(false)
    setLeft(0)
    setValue('')
    setState('unset')
    setFormOpen(true)
    onRemove?.(item.id)
    announce(`${item.provider} key removed`)
  }

  const [label, badgeClass] = badges[state]

  return (
    <li className="px-4 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-medium ${item.squareClassName}`}>{item.initial}</span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-medium text-gray-100">
              {item.provider}
              <span className={badgeClass}>
                {state === 'verifying' && (
                  <svg className="size-3 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                )}
                {label}
              </span>
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-400">
              {value && <code className="font-mono text-gray-300">{masked}</code>}
              <span>{state === 'unset' ? item.emptyHint ?? 'Add a key to enable this provider' : meta}</span>
            </p>
          </div>
        </div>
        {state !== 'unset' && (
          <div className="flex items-center gap-1 pl-8 sm:pl-0">
            <button type="button" aria-pressed={left > 0} onClick={() => setLeft(left > 0 ? 0 : revealSeconds)} className={`${btn} w-16 ${calm}`}>
              {left > 0 ? `Hide ${left}s` : 'Reveal'}
            </button>
            <button
              type="button"
              aria-expanded={formOpen}
              disabled={state === 'verifying'}
              onClick={() => {
                setFormOpen(!formOpen)
                requestAnimationFrame(() => inputRef.current?.focus())
              }}
              className={`${btn} ${calm}`}
            >
              Rotate
            </button>
            <button type="button" onClick={remove} className={`${btn} ${confirming ? danger : calm}`}>
              {confirming ? 'Confirm remove' : 'Remove'}
            </button>
          </div>
        )}
      </div>
      {formOpen && (
        <form onSubmit={submit} className="mt-3 flex gap-2 pl-10">
          <input
            ref={inputRef}
            type="password"
            autoComplete="off"
            spellCheck={false}
            aria-label={`New ${item.provider} key`}
            placeholder={`Paste a new ${item.prefix} key`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border-gray-800 bg-gray-900 px-2.5 font-mono text-xs text-gray-100 placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500"
          />
          <button type="submit" disabled={draft.trim().length < 8} className="h-8 rounded-lg bg-blue-500 px-3 text-xs font-medium text-white hover:bg-blue-400 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none">
            Save
          </button>
          {state !== 'unset' && (
            <button type="button" onClick={() => { setFormOpen(false); setDraft('') }} className="h-8 rounded-lg px-2.5 text-xs font-medium text-gray-400 hover:bg-gray-800/60">
              Cancel
            </button>
          )}
        </form>
      )}
    </li>
  )
}

/**
 * Copy-and-own Tailwind component. API key manager for model providers with masked keys,
 * status badges, a timed reveal, inline rotate with a verifying state, and two-step remove.
 */
export function ProviderKeysVariant1Dark({ keys = defaultKeys, onVerify = fakeVerify, onRemove, revealSeconds = 5, className }: ProviderKeysVariant1DarkProps) {
  const [announcement, setAnnouncement] = useState('')

  return (
    <section className={`overflow-hidden rounded-xl border border-gray-200 bg-white ${className ?? ''}`}>
      <header className="px-4 py-3">
        <h2 className="text-sm font-medium text-gray-100">Provider keys</h2>
        <p className="mt-0.5 text-xs text-gray-400">Keys are encrypted at rest and only sent to the provider that issued them.</p>
      </header>
      <p className="sr-only" aria-live="polite">{announcement}</p>
      <ul className="divide-y divide-gray-800 border-t border-gray-800">
        {keys.map((item) => (
          <KeyRow key={item.id} item={item} revealSeconds={revealSeconds} onVerify={onVerify} onRemove={onRemove} announce={setAnnouncement} />
        ))}
      </ul>
    </section>
  )
}
