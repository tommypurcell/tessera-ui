import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement } from 'react'

export type SpotlightItemType = 'page' | 'action' | 'person' | 'doc'

export type SpotlightItem = {
  id: string
  type: SpotlightItemType
  title: string
  subtitle: string
  shortcut?: string
  /** Preview body: a short description for actions and docs, ignored for pages. */
  detail?: string
}

export type SpotlightPaletteVariant1DarkProps = {
  items?: SpotlightItem[]
  /** Ids shown under "Recent" when the query is empty. */
  recent?: string[]
  placeholder?: string
  onSelect?: (item: SpotlightItem) => void
  onAsk?: (query: string) => void
  className?: string
}

const DEFAULT_ITEMS: SpotlightItem[] = [
  { id: 'dash', type: 'page', title: 'Dashboard', subtitle: 'Home · Overview' },
  { id: 'inv', type: 'page', title: 'Invoices', subtitle: 'Billing · 214 this month', shortcut: 'G then I' },
  { id: 'cust', type: 'page', title: 'Customers', subtitle: 'CRM · 1,284 accounts', shortcut: 'G then C' },
  { id: 'bill', type: 'page', title: 'Billing overview', subtitle: 'Billing · Usage and invoices' },
  { id: 'integ', type: 'page', title: 'Integrations', subtitle: 'Settings · 6 connected' },
  { id: 'audit', type: 'page', title: 'Audit log', subtitle: 'Security · Last 90 days' },
  { id: 'a1', type: 'action', title: 'Create invoice', subtitle: 'Opens a blank invoice for the selected customer', shortcut: '⌘N' },
  { id: 'a2', type: 'action', title: 'Invite teammate', subtitle: 'Send an invite by email with a role', shortcut: '⌘I' },
  { id: 'a3', type: 'action', title: 'Toggle dark mode', subtitle: 'Switch the workspace theme', shortcut: '⌘⇧D' },
  { id: 'a4', type: 'action', title: 'Export invoices as CSV', subtitle: 'Current filters, all pages' },
  { id: 'a5', type: 'action', title: 'Switch workspace', subtitle: 'Jump to another workspace you belong to', shortcut: '⌘O' },
  { id: 'p1', type: 'person', title: 'Priya Raman', subtitle: 'Finance lead · Bangkok', detail: '14:20 · 6 invoices open' },
  { id: 'p2', type: 'person', title: 'Jonah Lee', subtitle: 'Engineer · Lisbon', detail: '08:20 · 3 pull requests open' },
  { id: 'p3', type: 'person', title: 'Maya Okafor', subtitle: 'Operations · Austin', detail: '01:20 · 2 runbooks open' },
  { id: 'd1', type: 'doc', title: 'Q4 invoices', subtitle: 'Doc · Edited 2h ago by Priya', detail: 'Outstanding at Dec 24: $68,600 across 6 invoices. Two overdue (Saltmarsh, Lumen Arc). Next run of reminders Dec 27.' },
  { id: 'd2', type: 'doc', title: 'Refund policy 2026', subtitle: 'Doc · Edited Dec 19 by Legal', detail: 'Monthly plans are not refundable once a period starts. Annual plans refund unused full months.' },
  { id: 'd3', type: 'doc', title: 'Onboarding emails, v2', subtitle: 'Doc · Edited yesterday by Maya', detail: 'Four emails over 14 days. Each one points to a single next step.' },
]
const DEFAULT_RECENT = ['bill', 'p1', 'd1']
const FILTERS: Array<'all' | SpotlightItemType> = ['all', 'page', 'action', 'person', 'doc']
const LABEL: Record<string, string> = { recent: 'Recent', page: 'Pages', action: 'Actions', person: 'People', doc: 'Documents', all: 'All' }

type Row = { item: SpotlightItem; group: string; idx: number[]; score: number }

function fuzzy(text: string, query: string): { score: number; idx: number[] } | null {
  const t = text.toLowerCase()
  const s = query.toLowerCase()
  if (!s) return { score: 1, idx: [] }
  const at = t.indexOf(s)
  if (at === 0) return { score: 100, idx: Array.from({ length: s.length }, (_, k) => k) }
  if (at > 0) return { score: 60, idx: Array.from({ length: s.length }, (_, k) => at + k) }
  const idx: number[] = []
  let j = 0
  for (let k = 0; k < t.length && j < s.length; k += 1) if (t[k] === s[j]) { idx.push(k); j += 1 }
  return j === s.length ? { score: 20 - idx[idx.length - 1] / 10, idx } : null
}

function Mark({ text, idx }: { text: string; idx: number[] }) {
  if (!idx.length) return <>{text}</>
  const set = new Set(idx)
  return (
    <>
      {text.split('').map((ch, k) => (set.has(k) ? <mark key={k} className="rounded-sm bg-violet-500/25 px-px text-violet-300">{ch}</mark> : <span key={k}>{ch}</span>))}
    </>
  )
}

function Icon({ type }: { type: SpotlightItemType }) {
  const d: Record<SpotlightItemType, ReactElement> = {
    page: <><rect x="2.5" y="2.5" width="11" height="11" rx="2" /><path d="M2.5 6h11" /></>,
    action: <path d="M9 2 3.5 9h4L7 14l5.5-7h-4z" />,
    person: <><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c.8-2.4 2.6-3.5 5-3.5s4.2 1.1 5 3.5" /></>,
    doc: <><path d="M4 2.5h5l3 3v8H4z" /><path d="M9 2.5v3h3M6 9h4M6 11h3" /></>,
  }
  return <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d[type]}</svg>
}

const kbd = 'rounded border border-gray-800 bg-gray-900 px-1.5 py-0.5 font-mono text-[11px] text-gray-500'

export function SpotlightPaletteVariant1Dark({ items = DEFAULT_ITEMS, recent = DEFAULT_RECENT, placeholder = 'Search pages, actions, people, docs…', onSelect, onAsk, className }: SpotlightPaletteVariant1DarkProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | SpotlightItemType>('all')
  const [sel, setSel] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const q = query.trim()

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    if (!q && filter === 'all') recent.forEach((id) => { const it = items.find((x) => x.id === id); if (it) out.push({ item: it, group: 'recent', idx: [], score: 0 }) })
    items.forEach((it, i) => {
      if (filter !== 'all' && it.type !== filter) return
      const m = fuzzy(it.title, q) ?? (q && fuzzy(it.subtitle, q) ? { score: 5, idx: [] } : null)
      if (!m) return
      if (!q && filter === 'all' && recent.includes(it.id)) return
      out.push({ item: it, group: it.type, idx: m.idx, score: m.score - i / 1000 })
    })
    if (q) out.sort((a, b) => b.score - a.score)
    return out
  }, [items, recent, q, filter])
  const current = Math.min(sel, Math.max(rows.length - 1, 0))
  const active = rows[current]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inputRef.current?.focus(); inputRef.current?.select() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [current, rows])

  const pick = (row: Row) => { setFlash(row.item.id); window.setTimeout(() => setFlash(null), 320); onSelect?.(row.item) }
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(rows.length - 1, current + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(0, current - 1)) }
    else if (e.key === 'Tab') { e.preventDefault(); setFilter(FILTERS[(FILTERS.indexOf(filter) + (e.shiftKey ? FILTERS.length - 1 : 1)) % FILTERS.length]); setSel(0) }
    else if (e.key === 'Escape') { if (q) setQuery(''); else setFilter('all') }
    else if (e.key === 'Enter') { if ((e.metaKey || e.ctrlKey) && q) onAsk?.(q); else if (active) pick(active) }
  }

  let lastGroup: string | null = null
  return (
    <div className={`relative h-[600px] w-full overflow-hidden rounded-2xl border border-gray-800 bg-gray-800 ${className ?? ''}`}>
      <div aria-hidden="true" className="absolute inset-0 p-5 opacity-60">
        <div className="flex h-full gap-4">
          <div className="hidden w-44 shrink-0 space-y-2 rounded-xl border border-gray-800 bg-gray-900 p-3 sm:block"><div className="h-2.5 w-20 rounded bg-gray-700" /><div className="mt-4 h-2 w-24 rounded bg-gray-800" /><div className="h-2 w-20 rounded bg-gray-800" /><div className="h-2 w-28 rounded bg-gray-800" /><div className="h-2 w-16 rounded bg-gray-800" /></div>
          <div className="flex-1 space-y-4"><div className="h-9 rounded-xl border border-gray-800 bg-gray-900" /><div className="grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((k) => <div key={k} className="h-20 rounded-xl border border-gray-800 bg-gray-900" />)}</div><div className="h-64 rounded-xl border border-gray-800 bg-gray-900" /></div>
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div role="dialog" aria-label="Command palette" className="absolute inset-x-3 top-8 mx-auto flex max-h-[calc(100%-4rem)] max-w-3xl flex-col overflow-hidden rounded-xl border border-gray-800 bg-gray-900 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.35)] sm:inset-x-6 sm:top-12">
        <div className="flex items-center gap-2.5 border-b border-gray-800 px-4">
          <svg className="size-4 shrink-0 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" strokeLinecap="round" /></svg>
          <input ref={inputRef} value={query} onChange={(e) => { setQuery(e.target.value); setSel(0) }} onKeyDown={onKeyDown} type="text" role="combobox" aria-expanded="true" aria-controls="sp-list" aria-autocomplete="list" aria-activedescendant={active ? `sp-opt-${current}` : undefined} placeholder={placeholder} autoComplete="off" spellCheck={false} className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-gray-50 placeholder:text-gray-500 outline-none focus:outline-none focus-visible:outline-none focus:ring-0" />
          <kbd className={`hidden sm:inline ${kbd}`}>esc</kbd>
        </div>
        <div className="flex items-center gap-1 border-b border-gray-800 px-3 py-2" role="group" aria-label="Filter results">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setSel(0); inputRef.current?.focus() }} className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${filter === f ? 'bg-gray-50 text-gray-50' : 'text-gray-500 hover:bg-gray-800/60'}`}>
              {LABEL[f]}
            </button>
          ))}
          <span className="ml-auto hidden text-[11px] text-gray-500 sm:inline"><kbd className="rounded border border-gray-800 bg-gray-900 px-1 font-mono text-[10px]">tab</kbd> to cycle</span>
        </div>
        <div className="flex min-h-0 flex-1">
          <ul id="sp-list" ref={listRef} role="listbox" aria-label="Results" className="min-h-0 w-full flex-1 overflow-y-auto py-1 sm:w-[55%] sm:flex-none">
            {rows.length === 0 && <li className="px-4 py-10 text-center text-sm text-gray-500">No matches for “{q}”. Try the AI row below.</li>}
            {rows.map((row, n) => {
              const header = row.group !== lastGroup
              lastGroup = row.group
              const on = n === current
              return (
                <li key={`${row.group}-${row.item.id}`} role="presentation">
                  {header && <div className="px-3 pt-3 pb-1 text-[11px] font-medium tracking-wide text-gray-500 uppercase first:pt-1">{LABEL[row.group]}</div>}
                  <div id={`sp-opt-${n}`} role="option" aria-selected={on} onMouseMove={() => setSel(n)} onClick={() => pick(row)} className={`group mx-1.5 flex cursor-default items-center gap-3 rounded-lg px-2 py-2 ${on ? 'bg-gray-800 text-gray-50' : 'text-gray-300 hover:bg-gray-800/60'} ${flash === row.item.id ? 'ring-2 ring-violet-500' : ''}`}>
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-md border bg-gray-900 ${on ? 'border-violet-500/40 text-violet-300' : 'border-gray-800 text-gray-500'}`}><Icon type={row.item.type} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium"><Mark text={row.item.title} idx={row.idx} /></span><span className="block truncate text-xs text-gray-500">{row.item.subtitle}</span></span>
                    {row.item.shortcut && <kbd className={`hidden sm:inline ${kbd}`}>{row.item.shortcut}</kbd>}
                    {on && <kbd className="rounded border border-gray-800 bg-gray-900 px-1.5 py-0.5 font-mono text-[11px] text-gray-500">↵</kbd>}
                  </div>
                </li>
              )
            })}
          </ul>
          <aside aria-live="polite" className="hidden min-h-0 flex-1 overflow-y-auto border-l border-gray-800 bg-gray-900 p-4 sm:block">
            {active ? <Preview item={active.item} /> : <div className="flex h-full items-center justify-center text-sm text-gray-500">Nothing selected</div>}
          </aside>
        </div>
        {q && (
          <button type="button" onClick={() => onAsk?.(q)} className="flex w-full items-center gap-2.5 border-t border-gray-800 bg-violet-500/10 px-4 py-2.5 text-left text-[13px] text-violet-200 hover:bg-violet-500/20">
            <svg className="size-4 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8l4.9-1.6z" /></svg>
            <span className="min-w-0 truncate">Ask AI: “<span className="font-medium">{q}</span>”</span>
            <kbd className="ml-auto rounded border border-violet-500/40 bg-gray-900 px-1.5 py-0.5 font-mono text-[11px] text-violet-300">⌘↵</kbd>
          </button>
        )}
        <div className="flex items-center gap-3 border-t border-gray-800 px-4 py-2 text-[11px] text-gray-500">
          <span className="flex items-center gap-1"><kbd className="rounded border border-gray-800 bg-gray-900 px-1 font-mono text-[10px]">↑↓</kbd> move</span>
          <span className="flex items-center gap-1"><kbd className="rounded border border-gray-800 bg-gray-900 px-1 font-mono text-[10px]">↵</kbd> open</span>
          <span className="ml-auto tabular-nums">{rows.length} {rows.length === 1 ? 'result' : 'results'}</span>
        </div>
      </div>
    </div>
  )
}

function Preview({ item }: { item: SpotlightItem }) {
  const head = (kind: string) => (
    <>
      <p className="text-[11px] font-medium tracking-wide text-gray-500 uppercase">{kind}</p>
      <h3 className="mt-1 text-base font-semibold text-gray-50">{item.title}</h3>
      <p className="text-xs text-gray-500">{item.subtitle}</p>
    </>
  )
  if (item.type === 'page') {
    return (
      <>
        {head('Page')}
        <div className="mt-4 overflow-hidden rounded-lg border border-gray-800 bg-gray-900">
          <div className="flex items-center gap-1.5 border-b border-gray-800 px-3 py-2"><span className="size-2 rounded-full bg-gray-700" /><span className="size-2 rounded-full bg-gray-700" /><span className="size-2 rounded-full bg-gray-700" /><span className="ml-2 h-2 w-24 rounded bg-gray-700" /></div>
          <div className="space-y-2 p-3"><div className="h-2.5 w-1/2 rounded bg-gray-700" /><div className="grid grid-cols-3 gap-2"><div className="h-10 rounded bg-violet-500/25" /><div className="h-10 rounded bg-gray-800" /><div className="h-10 rounded bg-gray-800" /></div><div className="h-2 w-5/6 rounded bg-gray-800" /><div className="h-2 w-2/3 rounded bg-gray-800" /></div>
        </div>
        <p className="mt-3 text-xs text-gray-500">Press <kbd className="rounded border border-gray-800 bg-gray-900 px-1 font-mono text-[10px]">↵</kbd> to open, <kbd className="rounded border border-gray-800 bg-gray-900 px-1 font-mono text-[10px]">⌘↵</kbd> in a new tab.</p>
      </>
    )
  }
  if (item.type === 'action') {
    return (
      <>
        {head('Action')}
        <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900 p-3 text-sm text-gray-300">{item.subtitle}.</div>
        {item.shortcut && <p className="mt-3 text-xs text-gray-500">Shortcut <kbd className="rounded border border-gray-800 bg-gray-900 px-1.5 font-mono text-[10px]">{item.shortcut}</kbd> works anywhere in the app.</p>}
        <button type="button" className="mt-4 inline-flex h-8 items-center rounded-md bg-violet-600 px-3 text-xs font-medium text-white hover:bg-violet-700">Run action</button>
      </>
    )
  }
  if (item.type === 'person') {
    const initials = item.title.split(' ').map((w) => w[0]).join('')
    return (
      <>
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-violet-600 text-sm font-semibold text-white">{initials}</span>
          <div><h3 className="text-base font-semibold text-gray-50">{item.title}</h3><p className="text-xs text-gray-500">{item.subtitle}</p></div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <dt className="text-gray-500">Email</dt><dd className="truncate text-gray-200">{item.title.toLowerCase().replace(' ', '.')}@northwind.dev</dd>
          <dt className="text-gray-500">Status</dt><dd className="text-gray-200">{item.detail}</dd>
        </dl>
        <div className="mt-4 flex gap-2">
          <button type="button" className="inline-flex h-8 items-center rounded-md bg-violet-600 px-3 text-xs font-medium text-white hover:bg-violet-700">Message</button>
          <button type="button" className="inline-flex h-8 items-center rounded-md border border-gray-800 bg-gray-900 px-3 text-xs font-medium text-gray-300 hover:bg-gray-800/60">Profile</button>
        </div>
      </>
    )
  }
  return (
    <>
      {head('Document')}
      <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900 p-3 text-[12.5px] leading-5 text-gray-300">{item.detail}</div>
      <p className="mt-3 text-xs text-gray-500">Open with <kbd className="rounded border border-gray-800 bg-gray-900 px-1 font-mono text-[10px]">↵</kbd></p>
    </>
  )
}

export default SpotlightPaletteVariant1Dark
