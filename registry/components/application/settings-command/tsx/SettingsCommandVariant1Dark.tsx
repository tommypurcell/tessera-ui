import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export type SettingControl = 'value' | 'mono' | 'select' | 'switch' | 'button' | 'danger' | 'connected'

export type SettingRow = {
  label: string
  description: string
  control: SettingControl
  value: string | boolean
}

export type SettingsSections = Record<string, SettingRow[]>

export type SettingsCommandVariant1DarkProps = {
  sections?: SettingsSections
  onJump?: (section: string, label: string) => void
  className?: string
}

const DEFAULT_SECTIONS: SettingsSections = {
  General: [
    { label: 'Workspace name', description: 'Shown in invites and the sidebar.', control: 'value', value: 'Northwind' },
    { label: 'Workspace URL', description: 'Changing it breaks existing links.', control: 'mono', value: 'northwind.app/acme' },
    { label: 'Default language', description: 'Used for emails and dates.', control: 'select', value: 'English (US)' },
    { label: 'Time zone', description: 'Reports and digests follow this zone.', control: 'select', value: 'Asia/Bangkok (GMT+7)' },
    { label: 'Week starts on', description: 'Affects calendars and sprint charts.', control: 'select', value: 'Monday' },
  ],
  Members: [
    { label: 'Default role', description: 'Role given to people who join by link.', control: 'select', value: 'Member' },
    { label: 'Members can invite', description: 'Let anyone invite teammates.', control: 'switch', value: true },
    { label: 'Approved email domains', description: 'Anyone with these domains can join.', control: 'mono', value: 'northwind.app' },
    { label: 'Guest access', description: 'Allow single-project guests.', control: 'switch', value: false },
  ],
  Billing: [
    { label: 'Plan', description: 'Pro, billed yearly. Renews Mar 14, 2027.', control: 'button', value: 'Manage plan' },
    { label: 'Billing email', description: 'Receipts and payment failures go here.', control: 'value', value: 'billing@northwind.app' },
    { label: 'Invoices', description: '12 invoices since March 2026.', control: 'button', value: 'Download' },
    { label: 'Spending limit', description: 'Pause usage-based add-ons past this amount.', control: 'value', value: '$500 / month' },
  ],
  Security: [
    { label: 'Require two-factor sign-in', description: 'Members must set up 2FA within 7 days.', control: 'switch', value: true },
    { label: 'Session timeout', description: 'Sign people out after inactivity.', control: 'select', value: '12 hours' },
    { label: 'SAML single sign-on', description: 'Okta, Google Workspace or Entra ID.', control: 'button', value: 'Configure' },
    { label: 'Allowed IP ranges', description: 'Block sign-ins from other networks.', control: 'mono', value: '203.0.113.0/24' },
    { label: 'Audit log retention', description: 'How long security events are kept.', control: 'select', value: '90 days' },
  ],
  Integrations: [
    { label: 'Slack', description: 'Posting to #northwind-alerts.', control: 'connected', value: 'Connected' },
    { label: 'GitHub', description: 'Syncing 14 repositories.', control: 'connected', value: 'Connected' },
    { label: 'Linear', description: 'Import issues and cycles.', control: 'button', value: 'Connect' },
    { label: 'Webhook signing secret', description: 'Verify payloads sent to your endpoint.', control: 'mono', value: 'whsec_••••3f9a' },
  ],
  Advanced: [
    { label: 'Rate limit alerts', description: 'Email admins at 80% of the API limit.', control: 'switch', value: true },
    { label: 'Sandbox mode', description: 'Use test data for new integrations.', control: 'switch', value: false },
    { label: 'Export workspace data', description: 'JSON archive of every project.', control: 'button', value: 'Export' },
    { label: 'Delete workspace', description: 'Permanently remove Northwind and its data.', control: 'danger', value: 'Delete' },
  ],
}

const ring = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none'
const kbd = 'rounded border border-gray-800 bg-gray-800/40 px-1 font-mono text-[11px] text-gray-400'

type Flat = SettingRow & { id: string; section: string }

function Highlight({ text, query }: { text: string; query: string }) {
  const i = text.toLowerCase().indexOf(query.toLowerCase())
  if (!query || i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-blue-500/20 text-gray-100">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

/**
 * Copy-and-own Tailwind component. Settings page with a command-style search that filters rows
 * across every section, highlights matches with a section breadcrumb, and jumps to a setting.
 */
export function SettingsCommandVariant1Dark({ sections = DEFAULT_SECTIONS, onJump, className }: SettingsCommandVariant1DarkProps) {
  const names = Object.keys(sections)
  const all = useMemo<Flat[]>(() => Object.keys(sections).flatMap((s) => sections[s].map((r, i) => ({ ...r, id: `sc-${s.toLowerCase()}-${i}`, section: s }))), [sections])
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState(0)
  const [active, setActive] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const [switches, setSwitches] = useState<Record<string, boolean>>(() => Object.fromEntries(all.filter((r) => r.control === 'switch').map((r) => [r.id, !!r.value])))
  const inputRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const q = query.trim()
  const hits = q ? all.filter((r) => `${r.label} ${r.description} ${r.section}`.toLowerCase().includes(q.toLowerCase())) : []
  const current = Math.min(sel, Math.max(hits.length - 1, 0))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const jump = (r: Flat) => {
    setQuery('')
    setSel(0)
    setActive(names.indexOf(r.section))
    onJump?.(r.section, r.label)
    window.requestAnimationFrame(() => {
      const row = document.getElementById(r.id)
      if (!row || !contentRef.current) return
      contentRef.current.scrollTo({ top: row.offsetTop - 44, behavior: 'smooth' })
      setFlash(r.id)
      window.setTimeout(() => setFlash(null), 1200)
      window.setTimeout(() => row.querySelector('button')?.focus({ preventScroll: true }), 400)
    })
  }

  const scrollToSection = (i: number) => {
    setActive(i)
    const el = contentRef.current?.querySelector<HTMLElement>(`[data-sec="${names[i]}"]`)
    if (el) contentRef.current?.scrollTo({ top: el.offsetTop, behavior: 'smooth' })
  }

  const onScroll = () => {
    const c = contentRef.current
    if (!c) return
    let n = 0
    c.querySelectorAll<HTMLElement>('[data-sec]').forEach((s, i) => {
      if (s.offsetTop - 60 <= c.scrollTop) n = i
    })
    if (c.scrollTop + c.clientHeight >= c.scrollHeight - 2) n = names.length - 1
    if (n !== active) setActive(n)
  }

  const control = (r: Flat): ReactNode => {
    switch (r.control) {
      case 'switch':
        return (
          <button type="button" role="switch" aria-checked={switches[r.id]} aria-label={r.label} onClick={() => setSwitches({ ...switches, [r.id]: !switches[r.id] })} className={`group inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-gray-700 transition-colors aria-checked:bg-blue-500 ${ring}`}>
            <span className="size-4 translate-x-0.5 rounded-full bg-[#fff] shadow-none transition-transform group-aria-checked:translate-x-[18px]" />
          </button>
        )
      case 'select':
        return (
          <button type="button" className={`flex shrink-0 items-center gap-1.5 rounded-md border border-gray-800 px-2 py-1 text-[13px] whitespace-nowrap text-gray-300 hover:bg-gray-800/40 ${ring}`}>
            {String(r.value)}
            <svg className="size-3 text-gray-500" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="m3 4.5 3 3 3-3" />
            </svg>
          </button>
        )
      case 'button':
        return <button type="button" className={`shrink-0 rounded-md border border-gray-800 px-2.5 py-1 text-[13px] font-medium whitespace-nowrap text-gray-300 hover:bg-gray-800/40 ${ring}`}>{String(r.value)}</button>
      case 'danger':
        return <button type="button" className={`shrink-0 rounded-md border border-gray-800 px-2.5 py-1 text-[13px] font-medium whitespace-nowrap text-red-400 hover:bg-red-500/10 ${ring}`}>{String(r.value)}</button>
      case 'connected':
        return (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-gray-300">
            <span className="size-1.5 rounded-full bg-green-400" />
            {String(r.value)}
          </span>
        )
      default:
        return <button type="button" className={`max-w-32 shrink-0 truncate rounded-md px-2 py-1 text-right text-[13px] text-gray-300 hover:bg-gray-800/40 sm:max-w-48 ${r.control === 'mono' ? 'font-mono text-xs' : ''} ${ring}`}>{String(r.value)}</button>
    }
  }

  return (
    <div className={`flex h-[560px] flex-col overflow-hidden rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`}>
      <div className="border-b border-gray-800 p-3">
        <div className="flex h-9 items-center gap-2 rounded-lg border border-gray-800 bg-gray-900 px-2.5 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
          <svg className="size-4 shrink-0 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={!!q}
            aria-controls="settings-command-results"
            aria-autocomplete="list"
            aria-activedescendant={q && hits[current] ? `opt-${hits[current].id}` : undefined}
            aria-label="Search settings"
            placeholder="Search settings"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSel(0)
            }}
            onKeyDown={(e) => {
              if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) {
                e.preventDefault()
                setSel((current + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length)
              } else if (e.key === 'Enter' && hits[current]) {
                e.preventDefault()
                jump(hits[current])
              } else if (e.key === 'Escape') {
                setQuery('')
              }
            }}
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] text-gray-100 placeholder:text-gray-500 focus:ring-0"
          />
          {q ? (
            <span className="hidden items-center gap-1 sm:flex">
              <kbd className={kbd}>↑↓</kbd>
              <kbd className={kbd}>↵</kbd>
              <kbd className={kbd}>esc</kbd>
            </span>
          ) : (
            <kbd className="rounded border border-gray-800 bg-gray-800/40 px-1.5 font-mono text-[11px] text-gray-400">⌘K</kbd>
          )}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav aria-label="Settings sections" className="flex shrink-0 gap-1 overflow-x-auto border-b border-gray-800 p-2 sm:w-44 sm:flex-col sm:overflow-visible sm:border-r sm:border-b-0">
          {names.map((s, i) => (
            <button key={s} type="button" aria-current={i === active} onClick={() => scrollToSection(i)} className={`shrink-0 rounded-md px-2.5 py-1.5 text-left text-[13px] text-gray-400 hover:bg-gray-800/40 aria-[current=true]:bg-gray-800 aria-[current=true]:font-medium aria-[current=true]:text-gray-100 ${ring}`}>
              {s}
            </button>
          ))}
        </nav>
        <div className="relative min-h-0 flex-1">
          <div ref={contentRef} onScroll={onScroll} className="absolute inset-0 overflow-y-auto scroll-smooth px-4 pb-6 sm:px-6">
            {names.map((s) => (
              <section key={s} data-sec={s}>
                <h3 className="sticky top-0 z-10 bg-gray-900 pt-5 pb-2 text-xs font-medium text-gray-400">{s}</h3>
                <div className="divide-y divide-gray-800 rounded-lg border border-gray-800">
                  {all
                    .filter((r) => r.section === s)
                    .map((r) => (
                      <div key={r.id} id={r.id} className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 ring-blue-500 ring-offset-0 transition-shadow duration-500 ${flash === r.id ? 'bg-blue-500/10 ring-2' : ''}`}>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-gray-100">{r.label}</p>
                          <p className="truncate text-xs text-gray-400">{r.description}</p>
                        </div>
                        {control(r)}
                      </div>
                    ))}
                </div>
              </section>
            ))}
          </div>
          {q && (
            <div className="absolute inset-0 z-20 flex flex-col bg-gray-900">
              <ul id="settings-command-results" role="listbox" aria-label="Matching settings" className="min-h-0 flex-1 overflow-y-auto p-2">
                {hits.length ? (
                  hits.map((r, i) => (
                    <li key={r.id} id={`opt-${r.id}`} role="option" aria-selected={i === current} onMouseMove={() => i !== current && setSel(i)} onClick={() => jump(r)} className="cursor-pointer rounded-lg px-3 py-2 aria-selected:bg-gray-800">
                      <p className="flex items-center gap-1 text-xs text-gray-400">
                        <Highlight text={r.section} query={q} />
                        <svg className="size-3 text-gray-600" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="m4.5 3 3 3-3 3" />
                        </svg>
                      </p>
                      <p className="text-[13px] text-gray-100">
                        <Highlight text={r.label} query={q} />
                      </p>
                      <p className="truncate text-xs text-gray-400">
                        <Highlight text={r.description} query={q} />
                      </p>
                    </li>
                  ))
                ) : (
                  <li className="px-3 py-10 text-center text-[13px] text-gray-400">No settings match “{q}”</li>
                )}
              </ul>
              <p aria-live="polite" className="border-t border-gray-800 px-4 py-2 text-xs text-gray-400 tabular-nums">
                {hits.length} {hits.length === 1 ? 'setting' : 'settings'} across {new Set(hits.map((h) => h.section)).size} sections
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
