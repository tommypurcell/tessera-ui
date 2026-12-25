import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export type AccountStatus = 'Active' | 'Trial' | 'Past due' | 'Churned'

export type AccountRow = {
  id: number
  name: string
  status: AccountStatus
  owner: string
  mrr: number
  /** ISO date, e.g. 2026-12-22 */
  updated: string
  plan: 'Starter' | 'Pro' | 'Enterprise'
}

type ColumnKey = 'name' | 'status' | 'owner' | 'mrr' | 'updated' | 'plan'

export type DataGridVariant1DarkProps = {
  rows?: AccountRow[]
  onRowsChange?: (rows: AccountRow[]) => void
  onExport?: (rows: AccountRow[]) => void
  className?: string
}

const DEFAULT_ROWS: AccountRow[] = [
  { id: 1, name: 'Acme Logistics', status: 'Active', owner: 'Maya Chen', mrr: 4200, updated: '2026-12-22', plan: 'Enterprise' },
  { id: 2, name: 'Brightline Health', status: 'Active', owner: 'Diego Alvarez', mrr: 2850, updated: '2026-12-21', plan: 'Pro' },
  { id: 3, name: 'Cobalt Studio', status: 'Trial', owner: 'Priya Nair', mrr: 0, updated: '2026-12-23', plan: 'Pro' },
  { id: 4, name: 'Driftwood Coffee', status: 'Past due', owner: 'Sam Okafor', mrr: 340, updated: '2026-12-18', plan: 'Starter' },
  { id: 5, name: 'Everfield Labs', status: 'Active', owner: 'Maya Chen', mrr: 1920, updated: '2026-12-20', plan: 'Pro' },
  { id: 6, name: 'Foxglove Legal', status: 'Churned', owner: 'Lena Fischer', mrr: 0, updated: '2026-11-30', plan: 'Starter' },
  { id: 7, name: 'Granite Analytics', status: 'Active', owner: 'Diego Alvarez', mrr: 6400, updated: '2026-12-23', plan: 'Enterprise' },
  { id: 8, name: 'Harbor & Pine', status: 'Active', owner: 'Priya Nair', mrr: 780, updated: '2026-12-15', plan: 'Starter' },
  { id: 9, name: 'Ionic Robotics', status: 'Trial', owner: 'Sam Okafor', mrr: 0, updated: '2026-12-24', plan: 'Enterprise' },
  { id: 10, name: 'Juniper Schools', status: 'Active', owner: 'Lena Fischer', mrr: 1150, updated: '2026-12-19', plan: 'Pro' },
  { id: 11, name: 'Kestrel Freight', status: 'Past due', owner: 'Maya Chen', mrr: 2300, updated: '2026-12-10', plan: 'Pro' },
  { id: 12, name: 'Lumen Dental', status: 'Active', owner: 'Diego Alvarez', mrr: 560, updated: '2026-12-17', plan: 'Starter' },
]

const COLUMNS: { key: ColumnKey; label: string; secondary?: boolean; right?: boolean }[] = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status' },
  { key: 'owner', label: 'Owner', secondary: true },
  { key: 'mrr', label: 'MRR', right: true },
  { key: 'updated', label: 'Updated', secondary: true },
  { key: 'plan', label: 'Plan', secondary: true },
]

const BADGE: Record<AccountStatus, string> = { Active: 'bg-green-500/10 text-green-400', Trial: 'bg-blue-500/15 text-blue-300', 'Past due': 'bg-amber-500/10 text-amber-400', Churned: 'bg-gray-800 text-gray-400' }
const DOT: Record<AccountStatus, string> = { Active: 'bg-green-400', Trial: 'bg-blue-500', 'Past due': 'bg-amber-500', Churned: 'bg-gray-400' }
const checkbox = 'size-3.5 rounded border-gray-700 bg-gray-900 text-blue-400 checked:bg-blue-500 indeterminate:bg-blue-500 focus:ring-blue-500 focus:ring-offset-gray-900'
const focusRing = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'

const money = (n: number) => `$${n.toLocaleString('en-US')}`
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const validMrr = (v: string) => /^\$?\s*[\d,]+(\.\d+)?$/.test(v.trim())

/**
 * Copy-and-own Tailwind component. Product data grid with sticky header, sortable columns,
 * double-click inline edit (Name, MRR), row selection with a bulk bar, column visibility and density.
 */
export function DataGridVariant1Dark({ rows: initialRows = DEFAULT_ROWS, onRowsChange, onExport, className }: DataGridVariant1DarkProps) {
  const [rows, setRows] = useState(initialRows)
  const [sort, setSort] = useState<{ key: ColumnKey; dir: 1 | -1 } | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [hidden, setHidden] = useState<Partial<Record<ColumnKey, boolean>>>({})
  const [compact, setCompact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [edit, setEdit] = useState<{ id: number; key: 'name' | 'mrr'; value: string } | null>(null)
  const [toast, setToast] = useState('')
  const allRef = useRef<HTMLInputElement>(null)

  const columns = COLUMNS.filter((c) => !hidden[c.key])
  const pad = compact ? 'py-1' : 'py-2.5'
  const invalid = edit?.key === 'mrr' && !validMrr(edit.value)

  const sorted = useMemo(() => {
    if (!sort) return rows
    return [...rows].sort((a, b) => {
      const x = a[sort.key]
      const y = b[sort.key]
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir
    })
  }, [rows, sort])

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = selected.size > 0 && selected.size < rows.length
  }, [selected, rows.length])

  const update = (next: AccountRow[]) => {
    setRows(next)
    onRowsChange?.(next)
  }
  const flash = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(''), 1800)
  }
  const commit = () => {
    if (!edit) return
    if (edit.key === 'mrr') {
      if (invalid) return
      const n = Math.round(Number(edit.value.replace(/[$,\s]/g, '')))
      update(rows.map((r) => (r.id === edit.id ? { ...r, mrr: n } : r)))
    } else if (edit.value.trim()) {
      update(rows.map((r) => (r.id === edit.id ? { ...r, name: edit.value.trim() } : r)))
    }
    setEdit(null)
  }
  const toggleRow = (id: number) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  const renderCell = (r: AccountRow, key: ColumnKey): ReactNode => {
    if (edit && edit.id === r.id && edit.key === key) {
      return (
        <input
          autoFocus
          value={edit.value}
          aria-label={`Edit ${key === 'mrr' ? 'MRR' : 'name'}`}
          aria-invalid={invalid}
          onChange={(e) => setEdit({ ...edit, value: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            else if (e.key === 'Escape') setEdit(null)
          }}
          onBlur={() => !invalid && commit()}
          className={`${key === 'mrr' ? 'w-20 text-right tabular-nums sm:w-24' : 'w-full max-w-52'} min-w-0 rounded-md border border-blue-500 bg-gray-900 px-1.5 py-0.5 text-[13px] text-gray-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 aria-invalid:border-red-400 aria-invalid:focus:border-red-400 aria-invalid:focus:ring-red-400`}
        />
      )
    }
    switch (key) {
      case 'name':
        return <span className="block max-w-[7.5rem] truncate font-medium whitespace-nowrap text-gray-100 sm:max-w-none">{r.name}</span>
      case 'status':
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap ${BADGE[r.status]}`}>
            <span className={`size-1.5 rounded-full ${DOT[r.status]}`} />
            {r.status}
          </span>
        )
      case 'owner':
        return (
          <span className="flex items-center gap-2 whitespace-nowrap text-gray-300">
            <span className="grid size-5 place-items-center rounded-full bg-gray-800 text-[10px] font-medium text-gray-400">
              {r.owner
                .split(' ')
                .map((w) => w[0])
                .join('')}
            </span>
            {r.owner}
          </span>
        )
      case 'mrr':
        return <span className="text-gray-100 tabular-nums">{money(r.mrr)}</span>
      case 'updated':
        return <span className="whitespace-nowrap text-gray-400 tabular-nums">{day(r.updated)}</span>
      default:
        return <span className="text-gray-300">{r.plan}</span>
    }
  }

  const th = 'border-b border-gray-800 bg-gray-800/40 px-2 py-2 text-xs font-medium text-gray-400 sm:px-3'

  return (
    <div className={`overflow-hidden rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`}>
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-gray-800 px-3 py-2">
        {selected.size === 0 ? (
          <div className="flex items-center gap-2 px-1">
            <h2 className="text-sm font-medium text-gray-100">Accounts</h2>
            <span className="rounded-md bg-gray-800 px-1.5 text-xs text-gray-400 tabular-nums">{rows.length}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 rounded-lg bg-gray-800 py-1 pr-1 pl-3 text-[13px] text-gray-100">
            <span aria-live="polite" className="mr-1 tabular-nums">
              {selected.size} selected
            </span>
            <button
              type="button"
              onClick={() => {
                onExport?.(rows.filter((r) => selected.has(r.id)))
                flash(`Exported ${selected.size} accounts to accounts-2026-12-24.csv`)
              }}
              className={`rounded-md px-2 py-0.5 font-medium hover:bg-gray-700 ${focusRing}`}
            >
              Export
            </button>
            <button
              type="button"
              onClick={() => {
                const k = selected.size
                update(rows.filter((r) => !selected.has(r.id)))
                setSelected(new Set())
                flash(`${k} ${k === 1 ? 'account' : 'accounts'} deleted`)
              }}
              className={`rounded-md px-2 py-0.5 font-medium text-red-400 hover:bg-gray-700 ${focusRing}`}
            >
              Delete
            </button>
            <button type="button" aria-label="Clear selection" onClick={() => setSelected(new Set())} className={`rounded-md p-1 text-gray-400 hover:bg-gray-700 ${focusRing}`}>
              <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Row density" className="flex rounded-lg bg-gray-800 p-0.5">
            {(['comfortable', 'compact'] as const).map((d) => (
              <button key={d} type="button" role="radio" aria-checked={(d === 'compact') === compact} onClick={() => setCompact(d === 'compact')} className={`rounded-md px-2 py-1 text-xs text-gray-400 capitalize aria-checked:bg-gray-900 aria-checked:text-gray-100 aria-checked:shadow-none ${focusRing}`}>
                {d}
              </button>
            ))}
          </div>
          <div className="relative">
            <button type="button" aria-expanded={menuOpen} aria-haspopup="true" onClick={() => setMenuOpen(!menuOpen)} className={`flex items-center gap-1.5 rounded-lg border border-gray-800 px-2 py-1 text-xs text-gray-300 hover:bg-gray-800/40 ${focusRing} focus-visible:ring-offset-2`}>
              <svg className="size-3.5 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
                <path d="M6.5 3v10M10 3v10" />
              </svg>
              Columns
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 z-30 mt-1 w-44 rounded-lg border border-gray-800 bg-gray-900 p-1 shadow-none">
                <p className="px-2 pt-1 pb-1.5 text-[11px] text-gray-400">Show columns</p>
                {(['owner', 'updated'] as const).map((k) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-gray-300 capitalize hover:bg-gray-800/40">
                    <input type="checkbox" checked={!hidden[k]} onChange={(e) => setHidden({ ...hidden, [k]: !e.target.checked })} className={checkbox} />
                    {k}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="max-h-[440px] overflow-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead className="sticky top-0 z-20">
            <tr>
              <th className={`${th} w-10`}>
                <input
                  ref={allRef}
                  type="checkbox"
                  aria-label="Select all rows"
                  checked={selected.size > 0 && selected.size === rows.length}
                  onChange={() => setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)))}
                  className={checkbox}
                />
              </th>
              {columns.map((c) => {
                const on = sort?.key === c.key
                const arrow = on ? (sort?.dir === 1 ? 'M6 9.5V2.5M3 5.5l3-3 3 3' : 'M6 2.5v7M3 6.5l3 3 3-3') : 'M3.5 4.5 6 2l2.5 2.5M3.5 7.5 6 10l2.5-2.5'
                return (
                  <th key={c.key} aria-sort={on ? (sort?.dir === 1 ? 'ascending' : 'descending') : 'none'} className={`${th} ${c.secondary ? 'hidden sm:table-cell' : ''} ${c.right ? 'text-right' : 'text-left'}`}>
                    <button type="button" onClick={() => setSort({ key: c.key, dir: on && sort?.dir === 1 ? -1 : 1 })} className={`inline-flex items-center gap-1 rounded hover:text-gray-100 ${focusRing} ${on ? 'text-gray-100' : ''}`}>
                      {c.label}
                      <svg className={`size-3 ${on ? 'text-blue-400' : 'text-gray-600'}`} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d={arrow} />
                      </svg>
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const sel = selected.has(r.id)
              return (
                <tr key={r.id} className={sel ? 'bg-blue-500/10' : 'hover:bg-gray-800/40'}>
                  <td className={`border-b border-gray-800 px-2 sm:px-3 ${pad}`}>
                    <input type="checkbox" checked={sel} onChange={() => toggleRow(r.id)} aria-label={`Select ${r.name}`} className={checkbox} />
                  </td>
                  {columns.map((c) => {
                    const editable = c.key === 'name' || c.key === 'mrr'
                    return (
                      <td
                        key={c.key}
                        onDoubleClick={editable ? () => setEdit({ id: r.id, key: c.key as 'name' | 'mrr', value: c.key === 'mrr' ? String(r.mrr) : r.name }) : undefined}
                        className={`border-b border-gray-800 px-2 sm:px-3 ${pad} ${c.secondary ? 'hidden sm:table-cell' : ''} ${c.right ? 'text-right' : ''} ${editable ? 'cursor-text select-none' : ''}`}
                      >
                        {renderCell(r, c.key)}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-gray-800 px-4 py-2 text-xs text-gray-400">
        <span className="tabular-nums">
          {rows.length} accounts · {money(rows.reduce((s, r) => s + r.mrr, 0))} MRR
        </span>
        <span className="hidden sm:inline">Double-click a name or MRR to edit</span>
      </div>
      <div role="status" aria-live="polite" className={`pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-gray-100 px-3 py-2 text-[13px] text-gray-900 shadow-none transition-opacity ${toast ? 'opacity-100' : 'opacity-0'}`}>
        {toast}
      </div>
    </div>
  )
}
