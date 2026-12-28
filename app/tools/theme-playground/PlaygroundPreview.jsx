'use client'

import { ArrowUpRight, Bell, ChartColumn, Check, Download, FileText, LayoutGrid, Plus, Search, Settings, Users } from 'lucide-react'
import { useState } from 'react'

// A small invoicing app ("Harbor") built only from classes that read Tessera's theme
// variables, the same var-backed classes `tessera-ui theme apply` writes into installed
// components. Every color, radius, font, shadow and spacing step comes from the variables the
// parent sets on `.playground-preview`, so a control change restyles it with no re-render.

const SURFACE_CARD_CLASS =
  'rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] [box-shadow:var(--shadow)]'
const FOCUS_RING_CLASS =
  'outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]'
const PRIMARY_BUTTON_CLASS = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] bg-[var(--color-brand)] px-3.5 text-sm font-medium text-[var(--color-brand-fg)] hover:brightness-110 ${FOCUS_RING_CLASS}`
const SECONDARY_BUTTON_CLASS = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-surface-fg)] hover:bg-[var(--playground-canvas)] ${FOCUS_RING_CLASS}`
const MUTED_TEXT_CLASS = 'text-[var(--color-muted)]'
const BRAND_TINT_CLASS = 'bg-[color-mix(in_oklab,var(--color-brand)_12%,transparent)]'
// Brand-colored text, nudged toward the text color so it stays readable on dark surfaces.
const BRAND_TEXT_CLASS = 'text-[color-mix(in_oklab,var(--color-brand)_78%,var(--color-surface-fg))]'

const NAVIGATION_ITEMS = [
  { label: 'Overview', icon: LayoutGrid, isActive: true },
  { label: 'Invoices', icon: FileText, isActive: false },
  { label: 'Customers', icon: Users, isActive: false },
  { label: 'Reports', icon: ChartColumn, isActive: false },
  { label: 'Settings', icon: Settings, isActive: false },
]

const RANGE_TABS = ['7 days', '30 days', 'Quarter']

const STATS_BY_RANGE = {
  '7 days': [
    { label: 'Collected', value: '$12,480', change: '+8.1%' },
    { label: 'Unpaid', value: '$3,215', change: '−2.4%' },
    { label: 'Days to pay', value: '6.4', change: '−0.8' },
  ],
  '30 days': [
    { label: 'Collected', value: '$48,210', change: '+12.4%' },
    { label: 'Unpaid', value: '$9,870', change: '−5.1%' },
    { label: 'Days to pay', value: '9.2', change: '−1.3' },
  ],
  Quarter: [
    { label: 'Collected', value: '$139,600', change: '+18.9%' },
    { label: 'Unpaid', value: '$21,340', change: '+3.2%' },
    { label: 'Days to pay', value: '11.0', change: '−0.4' },
  ],
}

const CHART_BAR_HEIGHTS = [38, 52, 44, 61, 57, 70, 48, 66, 74, 69, 83, 92]

const STATUS_STYLES = {
  Paid: { hex: '#16a34a' },
  Due: { hex: '#d97706' },
  Overdue: { hex: '#dc2626' },
}

const INVOICE_ROWS = [
  { customer: 'Lumen Coffee', initials: 'LC', invoiceId: 'INV-2041', amount: '$1,240.00', status: 'Paid', dueDate: 'Dec 22' },
  { customer: 'Okafor Studio', initials: 'OS', invoiceId: 'INV-2040', amount: '$860.00', status: 'Due', dueDate: 'Dec 30' },
  { customer: 'Pine & Field', initials: 'PF', invoiceId: 'INV-2039', amount: '$2,315.50', status: 'Overdue', dueDate: 'Dec 14' },
  { customer: 'Marlow Health', initials: 'MH', invoiceId: 'INV-2038', amount: '$4,100.00', status: 'Paid', dueDate: 'Dec 11' },
  { customer: 'Nimbus Labs', initials: 'NL', invoiceId: 'INV-2037', amount: '$590.00', status: 'Due', dueDate: 'Jan 04' },
]

const TABLE_FILTERS = ['All', 'Paid', 'Due', 'Overdue']

function StatusBadge({ status }) {
  const statusHex = STATUS_STYLES[status].hex
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: `color-mix(in oklab, ${statusHex} 14%, transparent)`,
        color: `color-mix(in oklab, ${statusHex} 72%, var(--color-surface-fg))`,
      }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: statusHex }} />
      {status}
    </span>
  )
}

function SegmentedTabs({ label, options, selectedOption, onSelectOption }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--playground-canvas)] p-0.5">
      {options.map((optionLabel) => {
        const isSelected = optionLabel === selectedOption
        return (
          <button
            key={optionLabel}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectOption(optionLabel)}
            className={`rounded-[calc(var(--radius)-2px)] px-2.5 py-1 text-xs font-medium whitespace-nowrap ${FOCUS_RING_CLASS} ${
              isSelected
                ? 'bg-[var(--color-surface)] text-[var(--color-surface-fg)] [box-shadow:0_1px_2px_rgb(0_0_0/0.08)]'
                : `${MUTED_TEXT_CLASS} hover:text-[var(--color-surface-fg)]`
            }`}
          >
            {optionLabel}
          </button>
        )
      })}
    </div>
  )
}

function ToggleSwitch({ label, isOn, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full ${FOCUS_RING_CLASS} ${isOn ? 'bg-[var(--color-brand)]' : 'bg-[var(--color-border)]'}`}
    >
      <span className={`size-4 rounded-full bg-white shadow-sm transition-transform ${isOn ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
    </button>
  )
}

export default function PlaygroundPreview() {
  const [selectedRange, setSelectedRange] = useState('30 days')
  const [selectedFilter, setSelectedFilter] = useState('All')
  const [areRemindersOn, setAreRemindersOn] = useState(true)
  const [isCopyToTeamChecked, setIsCopyToTeamChecked] = useState(true)
  const visibleInvoiceRows = INVOICE_ROWS.filter(({ status }) => selectedFilter === 'All' || status === selectedFilter)

  return (
    <div className="playground-app @container overflow-hidden bg-[var(--color-surface)] font-[family-name:var(--font-sans)] text-[var(--color-surface-fg)]">
      <header className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-brand)] text-[var(--color-brand-fg)]">
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
              <path d="M2 10.5c2-1.6 4-1.6 6 0s4 1.6 6 0M2 6.5c2-1.6 4-1.6 6 0s4 1.6 6 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          Harbor
        </span>
        <label className="ml-2 hidden h-9 min-w-0 flex-1 items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--playground-canvas)] px-3 @xl:flex @3xl:max-w-xs">
          <Search className={`size-4 shrink-0 ${MUTED_TEXT_CLASS}`} />
          <span className="sr-only">Search invoices</span>
          <input
            type="search"
            placeholder="Search invoices"
            className="w-full min-w-0 border-0 bg-transparent p-0 text-sm text-[var(--color-surface-fg)] placeholder:text-[var(--color-muted)] focus:ring-0"
          />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" aria-label="Notifications" className={`${SECONDARY_BUTTON_CLASS} relative w-9 px-0`}>
            <Bell className="size-4" />
            <span className="absolute top-2 right-2 size-1.5 rounded-full bg-[var(--color-brand)]" />
          </button>
          <button type="button" className={PRIMARY_BUTTON_CLASS}>
            <Plus className="size-4" />
            <span className="hidden @sm:inline">New invoice</span>
          </button>
          <span className="grid size-8 place-items-center rounded-full bg-[var(--playground-canvas)] text-xs font-semibold ring-1 ring-[var(--color-border)]">AK</span>
        </div>
      </header>

      <div className="flex">
        <nav aria-label="Harbor" className="hidden w-44 shrink-0 flex-col gap-1 border-r border-[var(--color-border)] p-3 @[40rem]:flex">
          {NAVIGATION_ITEMS.map(({ label, icon: NavigationIcon, isActive }) => (
            <a
              key={label}
              href="#"
              onClick={(clickEvent) => clickEvent.preventDefault()}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 rounded-[var(--radius)] px-2.5 py-2 text-sm font-medium ${FOCUS_RING_CLASS} ${
                isActive ? `${BRAND_TINT_CLASS} ${BRAND_TEXT_CLASS}` : `${MUTED_TEXT_CLASS} hover:bg-[var(--playground-canvas)] hover:text-[var(--color-surface-fg)]`
              }`}
            >
              <NavigationIcon className="size-4" />
              {label}
            </a>
          ))}
          <div className="mt-auto rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--playground-canvas)] p-3">
            <p className="text-xs font-medium">Plan usage</p>
            <p className={`mt-0.5 text-xs ${MUTED_TEXT_CLASS}`}>184 of 250 invoices</p>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
              <div className="h-full w-[74%] rounded-full bg-[var(--color-brand)]" />
            </div>
          </div>
        </nav>

        <main className="@container min-w-0 flex-1 space-y-5 bg-[var(--playground-canvas)] p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Overview</h3>
              <p className={`text-sm ${MUTED_TEXT_CLASS}`}>Cash in and out for December</p>
            </div>
            <div className="flex items-center gap-2">
              <SegmentedTabs label="Date range" options={RANGE_TABS} selectedOption={selectedRange} onSelectOption={setSelectedRange} />
              <button type="button" className={`${SECONDARY_BUTTON_CLASS.replace('inline-flex ', '')} hidden @md:inline-flex`}>
                <Download className="size-4" />
                Export
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 @md:grid-cols-3">
            {STATS_BY_RANGE[selectedRange].map(({ label, value, change }) => (
              <div key={label} className={`${SURFACE_CARD_CLASS} p-4`}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`truncate text-xs font-medium ${MUTED_TEXT_CLASS}`}>{label}</p>
                  <span className={`shrink-0 text-xs font-medium tabular-nums ${BRAND_TEXT_CLASS}`}>{change}</span>
                </div>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className={`${SURFACE_CARD_CLASS} p-4`} aria-label="Collected per month">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Collected per month</h4>
                <a href="#" onClick={(clickEvent) => clickEvent.preventDefault()} className={`inline-flex items-center gap-0.5 text-xs font-medium ${BRAND_TEXT_CLASS}`}>
                  Report <ArrowUpRight className="size-3.5" />
                </a>
              </div>
              <div className="mt-4 flex h-28 items-end gap-1.5">
                {CHART_BAR_HEIGHTS.map((barHeight, barIndex) => (
                  <div
                    key={barIndex}
                    className="flex-1 rounded-t-[var(--radius-sm)] bg-[var(--color-brand)]"
                    style={{ height: `${barHeight}%`, opacity: barIndex === CHART_BAR_HEIGHTS.length - 1 ? 1 : 0.28 + barIndex * 0.04 }}
                  />
                ))}
              </div>
              <div className={`mt-2 flex justify-between font-[family-name:var(--font-mono)] text-[10px] ${MUTED_TEXT_CLASS}`}>
                <span>Jan</span>
                <span>Jun</span>
                <span>Dec</span>
              </div>
            </section>

            <section className={`${SURFACE_CARD_CLASS} p-4`} aria-label="Reminder settings">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold">Payment reminders</h4>
                  <p className={`mt-0.5 text-xs ${MUTED_TEXT_CLASS}`}>Email customers 3 days before a due date.</p>
                </div>
                <ToggleSwitch label="Payment reminders" isOn={areRemindersOn} onToggle={() => setAreRemindersOn(!areRemindersOn)} />
              </div>
              <label className="mt-4 block text-xs font-medium">
                Reply-to address
                <input
                  type="email"
                  defaultValue="billing@harbor.app"
                  className="mt-1.5 block h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-surface-fg)] focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[color-mix(in_oklab,var(--color-brand)_25%,transparent)] focus:outline-none"
                />
              </label>
              <label className="mt-3 flex items-center gap-2 text-xs">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isCopyToTeamChecked}
                  onClick={() => setIsCopyToTeamChecked(!isCopyToTeamChecked)}
                  className={`grid size-4 place-items-center rounded-[var(--radius-sm)] border ${FOCUS_RING_CLASS} ${
                    isCopyToTeamChecked ? 'border-[var(--color-brand)] bg-[var(--color-brand)] text-[var(--color-brand-fg)]' : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                  }`}
                >
                  {isCopyToTeamChecked && <Check className="size-3" strokeWidth={3} />}
                </button>
                Copy the finance team
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" className={SECONDARY_BUTTON_CLASS}>Cancel</button>
                <button type="button" className={PRIMARY_BUTTON_CLASS}>Save</button>
              </div>
            </section>
          </div>

          <section className={`${SURFACE_CARD_CLASS} overflow-hidden`} aria-label="Recent invoices">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 pt-3">
              <h4 className="pb-3 text-sm font-semibold">Recent invoices</h4>
              <div role="tablist" aria-label="Filter invoices" className="-mb-px flex gap-3">
                {TABLE_FILTERS.map((filterLabel) => {
                  const isSelected = filterLabel === selectedFilter
                  return (
                    <button
                      key={filterLabel}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedFilter(filterLabel)}
                      className={`border-b-2 pb-2.5 text-xs font-medium ${FOCUS_RING_CLASS} ${
                        isSelected ? `border-[var(--color-brand)] ${BRAND_TEXT_CLASS}` : `border-transparent ${MUTED_TEXT_CLASS} hover:text-[var(--color-surface-fg)]`
                      }`}
                    >
                      {filterLabel}
                    </button>
                  )
                })}
              </div>
            </div>
            <table className="w-full text-left text-sm">
              <thead className={`text-xs ${MUTED_TEXT_CLASS}`}>
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Customer</th>
                  <th scope="col" className="hidden px-4 py-2 font-medium @lg:table-cell">Due</th>
                  <th scope="col" className="hidden px-4 py-2 font-medium @md:table-cell">Status</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
                {visibleInvoiceRows.map(({ customer, initials, invoiceId, amount, status, dueDate }) => (
                  <tr key={invoiceId} className="hover:bg-[color-mix(in_oklab,var(--playground-canvas)_60%,transparent)]">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${BRAND_TINT_CLASS} ${BRAND_TEXT_CLASS}`}>{initials}</span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{customer}</p>
                          <p className={`font-[family-name:var(--font-mono)] text-[11px] ${MUTED_TEXT_CLASS}`}>{invoiceId}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`hidden px-4 py-2.5 @lg:table-cell ${MUTED_TEXT_CLASS}`}>{dueDate}</td>
                    <td className="hidden px-4 py-2.5 @md:table-cell"><StatusBadge status={status} /></td>
                    <td className="px-4 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">
                      {amount}
                      <div className="mt-1 @md:hidden"><StatusBadge status={status} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </main>
      </div>
    </div>
  )
}
