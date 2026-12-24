import { useState } from 'react'
import type { FormEvent } from 'react'

export type ApiKeyScope = 'read' | 'write' | 'admin'

export type ApiKey = {
  id: string
  name: string
  prefix: string
  scopes: ApiKeyScope[]
  created: string
  lastUsed?: string
  expires: string
  revoked?: boolean
}

export type ApiKeysManagerVariant1DarkProps = {
  keys?: ApiKey[]
  today?: Date
  onCreate?: (key: ApiKey, secret: string) => void
  onRevoke?: (key: ApiKey) => void
  className?: string
}

const defaultKeys: ApiKey[] = [
  { id: 'k1', name: 'Production server', prefix: 'tsk_live_8f2a', scopes: ['read', 'write'], created: 'Oct 2, 2026', lastUsed: '3 min ago', expires: 'Apr 2, 2027' },
  { id: 'k2', name: 'CI deploy · GitHub Actions', prefix: 'tsk_live_c41e', scopes: ['read', 'write', 'admin'], created: 'Aug 18, 2026', lastUsed: '2 hr ago', expires: 'Never' },
  { id: 'k3', name: 'Analytics export', prefix: 'tsk_live_19bd', scopes: ['read'], created: 'Nov 30, 2026', expires: 'Feb 28, 2027' },
  { id: 'k4', name: 'Staging smoke tests', prefix: 'tsk_test_7a03', scopes: ['read', 'write'], created: 'Jun 4, 2026', lastUsed: 'Dec 12, 2026', expires: 'Jan 4, 2027' },
]

const SCOPES: ApiKeyScope[] = ['read', 'write', 'admin']
const CHIP = 'rounded px-1.5 py-0.5 font-mono text-[11px] bg-gray-800 text-gray-300'
const CHIP_ADMIN = 'rounded px-1.5 py-0.5 font-mono text-[11px] bg-amber-500/10 text-amber-400'
const MUTED = 'whitespace-nowrap text-gray-400 tabular-nums'
const NEVER = 'whitespace-nowrap text-gray-500'
const PRIMARY = 'h-8 rounded-lg bg-blue-500 px-3 text-[13px] font-medium text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-offset-gray-900'
const CHECK = 'size-4 rounded border-gray-600 text-blue-600 focus:ring-blue-500 bg-gray-800 checked:bg-blue-500 focus:ring-offset-gray-900'
const FIELD_LABEL = 'text-xs font-medium text-gray-300'

function Chips({ scopes }: { scopes: ApiKeyScope[] }) {
  return (
    <>
      {scopes.map((scope) => (
        <span key={scope} className={scope === 'admin' ? CHIP_ADMIN : CHIP}>
          {scope}
        </span>
      ))}
    </>
  )
}

function randomSecret() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let secret = 'tsk_live_'
  for (let i = 0; i < 32; i++) secret += chars.charAt(Math.floor(Math.random() * chars.length))
  return secret
}

/**
 * Copy-and-own Tailwind component. Scoped API keys table with an inline create form,
 * a show-once secret reveal, and inline revoke confirmation.
 */
export function ApiKeysManagerVariant1Dark({ keys: initialKeys = defaultKeys, today = new Date(2026, 11, 24), onCreate, onRevoke, className }: ApiKeysManagerVariant1DarkProps) {
  const [keys, setKeys] = useState(initialKeys)
  const [formOpen, setFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<ApiKeyScope[]>(['read'])
  const [expiryDays, setExpiryDays] = useState(90)
  const [revealed, setRevealed] = useState<{ key: ApiKey; secret: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [freshId, setFreshId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const fmt = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  const resetForm = () => {
    setName('')
    setScopes(['read'])
    setExpiryDays(90)
  }

  const create = (event: FormEvent) => {
    event.preventDefault()
    const secret = randomSecret()
    const expires = expiryDays ? fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() + expiryDays)) : 'Never'
    const key: ApiKey = { id: `k-${Date.now()}`, name: name.trim(), prefix: secret.slice(0, 13), scopes, created: fmt(today), expires }
    setRevealed({ key, secret })
    setFormOpen(false)
    resetForm()
    setAnnouncement('Key created. Copy it now, it will not be shown again.')
    onCreate?.(key, secret)
  }

  const done = () => {
    if (!revealed) return
    setKeys((current) => [revealed.key, ...current])
    setFreshId(revealed.key.id)
    setTimeout(() => setFreshId(null), 900)
    setRevealed(null)
    setCopied(false)
  }

  const revoke = (key: ApiKey) => {
    setKeys((current) => current.map((k) => (k.id === key.id ? { ...k, revoked: true } : k)))
    setConfirming(null)
    setAnnouncement(`${key.name} was revoked.`)
    onRevoke?.(key)
  }

  return (
    <section className={'rounded-xl border border-gray-800 bg-gray-900 ' + (className ?? '')}>
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 className="text-[15px] font-medium text-gray-100">API keys</h2>
          <p className="mt-0.5 text-[13px] text-gray-400">Keys authenticate requests to the Northwind API. Treat them like passwords.</p>
        </div>
        <button type="button" aria-expanded={formOpen} aria-controls="create-key" disabled={formOpen || !!revealed} onClick={() => setFormOpen(true)} className={'inline-flex items-center gap-1.5 ' + PRIMARY}>
          <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M8 3v10M3 8h10" strokeLinecap="round" />
          </svg>
          Create key
        </button>
      </div>

      {formOpen && (
        <form id="create-key" onSubmit={create} className="border-t border-gray-800 bg-gray-950/40 px-4 py-4 sm:px-5">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto_10rem] sm:items-start">
            <label className="block">
              <span className={FIELD_LABEL}>Name</span>
              <input
                autoFocus
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Billing sync worker"
                className="mt-1.5 h-9 w-full rounded-lg border-gray-700 bg-gray-950 text-[13px] text-gray-100 placeholder:text-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>
            <fieldset>
              <legend className={FIELD_LABEL}>Scopes</legend>
              <div className="mt-1.5 flex h-9 items-center gap-4">
                {SCOPES.map((scope) => (
                  <label key={scope} className="flex items-center gap-1.5 font-mono text-[13px] text-gray-200">
                    <input
                      type="checkbox"
                      checked={scopes.includes(scope)}
                      onChange={(event) => setScopes((current) => (event.target.checked ? SCOPES.filter((s) => s === scope || current.includes(s)) : current.filter((s) => s !== scope)))}
                      className={CHECK}
                    />
                    {scope}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className={FIELD_LABEL}>Expires</span>
              <select
                value={expiryDays}
                onChange={(event) => setExpiryDays(Number(event.target.value))}
                className="mt-1.5 h-9 w-full rounded-lg border-gray-700 bg-gray-950 py-0 pl-3 text-[13px] text-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value={30}>In 30 days</option>
                <option value={90}>In 90 days</option>
                <option value={365}>In 1 year</option>
                <option value={0}>Never</option>
              </select>
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={!name.trim() || scopes.length === 0} className={PRIMARY}>
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                resetForm()
                setFormOpen(false)
              }}
              className="h-8 rounded-lg px-3 text-[13px] font-medium text-gray-300 hover:bg-gray-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {revealed && (
        <div className="border-t border-gray-800 px-4 py-4 sm:px-5">
          <p className="text-[13px] font-medium text-gray-100">“{revealed.key.name}” is ready</p>
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 py-1 pr-1 pl-3">
            <code className="min-w-0 flex-1 font-mono text-[13px] break-all text-gray-100">{revealed.secret}</code>
            <button
              type="button"
              autoFocus
              onClick={() => {
                void navigator.clipboard?.writeText(revealed.secret)
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              }}
              className="h-7 shrink-0 rounded-md border border-amber-500/30 bg-gray-900 px-2.5 text-xs font-medium text-gray-200 hover:bg-gray-800"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-400">
            <svg className="size-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8.9 2.5a1 1 0 0 0-1.8 0L1.6 12.6A1 1 0 0 0 2.5 14h11a1 1 0 0 0 .9-1.4L8.9 2.5ZM8 6a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5A.75.75 0 0 1 8 6Zm0 6.25a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z" />
            </svg>
            You won’t see this again. Store it in your secrets manager now.
          </p>
          <button
            type="button"
            onClick={done}
            className="mt-3 h-8 rounded-lg border border-gray-700 bg-gray-900 px-3 text-[13px] font-medium text-gray-200 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            Done
          </button>
        </div>
      )}

      <div className="overflow-x-auto border-t border-gray-800">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-gray-950/40 text-xs text-gray-400">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium sm:pl-5">Name</th>
              <th scope="col" className="hidden px-3 py-2 font-medium md:table-cell">Key</th>
              <th scope="col" className="hidden px-3 py-2 font-medium sm:table-cell">Scopes</th>
              <th scope="col" className="hidden px-3 py-2 font-medium lg:table-cell">Created</th>
              <th scope="col" className="hidden px-3 py-2 font-medium sm:table-cell">Last used</th>
              <th scope="col" className="hidden px-3 py-2 font-medium lg:table-cell">Expires</th>
              <th scope="col" className="px-4 py-2 sm:pr-5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {keys.map((key) => (
              <tr key={key.id} data-revoked={key.revoked ? '' : undefined} data-fresh={freshId === key.id ? '' : undefined} className="group transition-colors duration-700 data-[fresh]:bg-blue-500/10">
                <td className="px-4 py-3 align-top sm:pl-5">
                  <p className="font-medium text-gray-100 group-data-[revoked]:text-gray-500 group-data-[revoked]:line-through">{key.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-gray-400 md:hidden">
                    {key.prefix}…<span className="font-sans whitespace-nowrap sm:hidden"> · {key.lastUsed ? `Used ${key.lastUsed}` : 'Never used'}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1 group-data-[revoked]:opacity-50 sm:hidden">
                    <Chips scopes={key.scopes} />
                  </div>
                </td>
                <td className="hidden px-3 py-3 align-top font-mono text-xs text-gray-300 group-data-[revoked]:line-through md:table-cell">{key.prefix}…</td>
                <td className="hidden px-3 py-3 align-top sm:table-cell">
                  <div className="flex flex-wrap gap-1 group-data-[revoked]:opacity-50">
                    <Chips scopes={key.scopes} />
                  </div>
                </td>
                <td className="hidden px-3 py-3 align-top lg:table-cell">
                  <span className={MUTED}>{key.created}</span>
                </td>
                <td className="hidden px-3 py-3 align-top sm:table-cell">{key.lastUsed ? <span className={MUTED}>{key.lastUsed}</span> : <span className={NEVER}>Never</span>}</td>
                <td className="hidden px-3 py-3 align-top lg:table-cell">
                  <span className={key.expires === 'Never' ? NEVER : MUTED}>{key.expires}</span>
                </td>
                <td className="px-4 py-3 text-right align-top whitespace-nowrap sm:pr-5">
                  {key.revoked ? (
                    <span className={'text-xs ' + NEVER}>Revoked</span>
                  ) : confirming === key.id ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="mr-1 hidden text-xs text-gray-500 sm:inline">Revoke key?</span>
                      <button type="button" autoFocus onClick={() => revoke(key)} className="h-7 rounded-md bg-red-500 px-2.5 text-xs font-medium text-white hover:bg-red-400">
                        Confirm
                      </button>
                      <button type="button" onClick={() => setConfirming(null)} className="h-7 rounded-md px-2 text-xs font-medium text-gray-300 hover:bg-gray-800">
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Revoke ${key.name}`}
                      onClick={() => setConfirming(key.id)}
                      className="h-7 rounded-md border border-gray-700 px-2.5 text-xs font-medium text-gray-300 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
