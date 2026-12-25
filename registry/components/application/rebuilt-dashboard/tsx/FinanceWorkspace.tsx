'use client'

import { useEffect, useState, type HTMLAttributes, type ReactNode } from 'react'

import { DashboardSidebar } from '../../dashboard-sidebar/tsx/DashboardSidebar'
import {
  EnvironmentSwitcher,
  type Environment,
} from '../../environment-switcher/tsx/EnvironmentSwitcherVariant1'
import { EnvironmentSwitcher as EnvironmentSwitcherDark } from '../../environment-switcher/tsx/EnvironmentSwitcherVariant1Dark'
import { MetricSparklineCard } from '../../metric-sparkline-card/tsx/MetricSparklineCardVariant1'
import { MetricSparklineCard as MetricSparklineCardDark } from '../../metric-sparkline-card/tsx/MetricSparklineCardVariant1Dark'
import {
  SpendingInsightsBar,
  type SpendingInsightsCategory,
} from '../../spending-insights-bar/tsx/SpendingInsightsBarVariant1'
import { SpendingInsightsBarDark } from '../../spending-insights-bar/tsx/SpendingInsightsBarVariant1Dark'
import {
  TransactionRowVariant1,
  type Transaction,
} from '../../transaction-row/tsx/TransactionRowVariant1'
import { TransactionRowVariant1Dark } from '../../transaction-row/tsx/TransactionRowVariant1Dark'
import { WindowRangeChartVariant1 } from '../../window-range-chart/tsx/WindowRangeChartVariant1'
import { WindowRangeChartVariant1Dark } from '../../window-range-chart/tsx/WindowRangeChartVariant1Dark'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type FinanceWorkspaceProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Replaces the component's default content while preserving its outer container. */
  children?: ReactNode
  /** Transforms the default content without copying the component's internal markup. */
  renderContent?: (defaultContent: ReactNode) => ReactNode
  /** Renders immediately before the main content. */
  before?: ReactNode
  /** Renders immediately after the main content. */
  after?: ReactNode
  /** Selects an application state. The default state preserves the original component UI. */
  state?: TesseraComponentState
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  errorContent?: ReactNode
}

/* ------------------------------------------------------------------ data */

const entities: Environment[] = [
  { id: 'us', label: 'Halcyon Robotics Inc.', color: 'emerald' },
  { id: 'uk', label: 'Halcyon Robotics Ltd', color: 'amber' },
  { id: 'de', label: 'Halcyon GmbH', color: 'gray' },
]

const navItems = [
  { id: 'overview', label: 'Overview', href: '#ledgerline-overview' },
  { id: 'accounts', label: 'Accounts', href: '#ledgerline-accounts' },
  { id: 'cash-flow', label: 'Cash flow', href: '#ledgerline-cash-flow' },
  { id: 'invoices', label: 'Invoices', href: '#ledgerline-invoices' },
  { id: 'reports', label: 'Reports', href: '#ledgerline-reports' },
  { id: 'settings', label: 'Settings', href: '#ledgerline-settings' },
]

/** Daily closing cash balance in thousands of USD, Jun 28 – Dec 24, 2026. */
const CASH_START = new Date(2026, 5, 28)
const cashBalance = (() => {
  let seed = 11
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  let balance = 4180
  return Array.from({ length: 180 }, (_, i) => {
    const date = new Date(2026, 5, 28 + i)
    const dom = date.getDate()
    if (dom === 1 || dom === 15) balance -= 142 // payroll
    if (dom === 5 || dom === 20) balance += 118 + rand() * 40 // collections
    balance += 3.2 + (rand() - 0.5) * 9
    return balance
  })
})().map((v, i, all) => Math.round(v + ((4826 - all[all.length - 1]) * i) / (all.length - 1)))

const kpis = [
  {
    label: 'Cash on hand',
    value: '$4.83M',
    delta: { value: '3.1%', direction: 'up' as const },
    points: [4180, 4236, 4310, 4402, 4515, 4610, 4682, 4826],
    rangeLabel: 'Across 4 accounts, last 6 months',
  },
  {
    label: 'Net burn',
    value: '$312K / mo',
    delta: { value: '6.4%', direction: 'down' as const },
    points: [372, 361, 349, 344, 333, 325, 318, 312],
    rangeLabel: 'Trailing 3-month average',
  },
  {
    label: 'Runway',
    value: '15.5 months',
    delta: { value: '1.2 mo', direction: 'up' as const },
    points: [11.2, 11.7, 12.4, 12.8, 13.6, 14.2, 14.7, 15.5],
    rangeLabel: 'Cash on hand ÷ net burn',
  },
  {
    label: 'MRR',
    value: '$486,200',
    delta: { value: '4.8%', direction: 'up' as const },
    points: [392, 404, 418, 431, 446, 459, 464, 486],
    rangeLabel: 'Recognized, December 2026',
  },
]

/** Burn going down is good news: flip the card's red "down" palette to green. */
const burnIsGood =
  '[&_div[class*=red]]:bg-green-100 [&_div[class*=red]]:text-green-600 [&_polyline]:stroke-green-500 [&_polygon]:fill-green-500/10'
const burnIsGoodDark =
  '[&_div[class*=red]]:bg-green-500/15 [&_div[class*=red]]:text-green-400 [&_polyline]:stroke-green-400 [&_polygon]:fill-green-400/10'

/** Recolors the chart's blue series to the Ledgerline violet without forking the chart. */
const violetChart =
  '[&_path[class*=stroke-blue]]:stroke-violet-600 [&_rect[class*=stroke-blue]]:stroke-violet-600 [&_path[class*=fill-blue]]:fill-violet-600/10 [&_rect[class*=fill-blue]]:fill-violet-600/10 [&_circle[class*=fill-blue]]:fill-violet-600'
const violetChartDark =
  '[&_path[class*=stroke-blue]]:stroke-violet-400 [&_rect[class*=stroke-blue]]:stroke-violet-400 [&_path[class*=fill-blue]]:fill-violet-400/15 [&_rect[class*=fill-blue]]:fill-violet-400/15 [&_circle[class*=fill-blue]]:fill-violet-400'

type TxStatus = 'Cleared' | 'Pending' | 'In review'

const transactions: Array<{
  id: string
  date: string
  name: string
  category: string
  account: string
  status: TxStatus
  amount: number
}> = [
  {
    id: 't1',
    date: 'Dec 24',
    name: 'Orchard Clinics',
    category: 'Revenue',
    account: 'Operating ••4417',
    status: 'Cleared',
    amount: 48200,
  },
  {
    id: 't2',
    date: 'Dec 23',
    name: 'Payroll, Dec 16–31',
    category: 'Payroll',
    account: 'Payroll ••2208',
    status: 'Pending',
    amount: -142600,
  },
  {
    id: 't3',
    date: 'Dec 23',
    name: 'Cloudvault hosting',
    category: 'Infrastructure',
    account: 'Card ••0921',
    status: 'Cleared',
    amount: -18940.12,
  },
  {
    id: 't4',
    date: 'Dec 22',
    name: 'Fenwick & Hale LLP',
    category: 'Legal',
    account: 'Operating ••4417',
    status: 'In review',
    amount: -6250,
  },
  {
    id: 't5',
    date: 'Dec 22',
    name: 'Brightdesk Coworking',
    category: 'Facilities',
    account: 'Operating ••4417',
    status: 'Cleared',
    amount: -9800,
  },
  {
    id: 't6',
    date: 'Dec 21',
    name: 'Tidewater Foods',
    category: 'Revenue',
    account: 'Operating ••4417',
    status: 'Cleared',
    amount: 22500,
  },
  {
    id: 't7',
    date: 'Dec 20',
    name: 'Quillstack design seats',
    category: 'Software',
    account: 'Card ••0921',
    status: 'Cleared',
    amount: -1284,
  },
  {
    id: 't8',
    date: 'Dec 19',
    name: 'Meridian Air, team offsite',
    category: 'Travel',
    account: 'Card ••0921',
    status: 'In review',
    amount: -4612.38,
  },
]

// Pill palette from application/data-grid (BADGE + DOT).
const txBadge: Record<TxStatus, string> = {
  Cleared: 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300',
  Pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  'In review': 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
}
const txDot: Record<TxStatus, string> = {
  Cleared: 'bg-green-500',
  Pending: 'bg-amber-500',
  'In review': 'bg-violet-500',
}

type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'draft'

const invoices: Array<{
  id: string
  customer: string
  issued: string
  due: string
  amount: number
  status: InvoiceStatus
}> = [
  {
    id: 'INV-2048',
    customer: 'Orchard Clinics',
    issued: 'Nov 24',
    due: 'Dec 24',
    amount: 48200,
    status: 'paid',
  },
  {
    id: 'INV-2047',
    customer: 'Kestrel Mobility',
    issued: 'Dec 1',
    due: 'Dec 31',
    amount: 36900,
    status: 'pending',
  },
  {
    id: 'INV-2046',
    customer: 'Tidewater Foods',
    issued: 'Nov 21',
    due: 'Dec 21',
    amount: 22500,
    status: 'paid',
  },
  {
    id: 'INV-2045',
    customer: 'Saltmarsh Analytics',
    issued: 'Nov 10',
    due: 'Dec 10',
    amount: 19300,
    status: 'overdue',
  },
  {
    id: 'INV-2044',
    customer: 'Lumen Arc Studios',
    issued: 'Nov 15',
    due: 'Dec 15',
    amount: 12400,
    status: 'overdue',
  },
  {
    id: 'INV-2049',
    customer: 'Pinecrest Schools',
    issued: 'Dec 24',
    due: 'Jan 23',
    amount: 8750,
    status: 'draft',
  },
]

// Status pills from application/invoice-table (paid / pending / overdue), plus a neutral draft.
const invoiceBadge: Record<InvoiceStatus, string> = {
  paid: 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  overdue: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  draft: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
}
const invoiceLabel: Record<InvoiceStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  overdue: 'Overdue',
  draft: 'Draft',
}

const spending: SpendingInsightsCategory[] = [
  { name: 'Payroll', spent: 286, average: 279, maxScale: 320 },
  { name: 'Infrastructure', spent: 38, average: 42, maxScale: 60 },
  { name: 'Facilities', spent: 20, average: 20, maxScale: 30 },
  { name: 'Software', spent: 14, average: 11, maxScale: 20 },
  { name: 'Legal', spent: 9, average: 12, maxScale: 20 },
  { name: 'Travel', spent: 8, average: 5, maxScale: 12 },
]

function PaymentIcon({ path }: { path: string }) {
  return (
    <svg
      className="size-4"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

const icons = {
  people:
    'M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 8c0-2.8 2.2-5 5-5s5 2.2 5 5M13.5 3.5a3 3 0 0 1 0 5.5M15 12.2c1.8.7 3 2.5 3 4.8',
  server: 'M3 4h14v5H3zM3 11h14v5H3zM6 6.5h.01M6 13.5h.01',
  building: 'M4 17V3h8v14M12 8h4v9M2 17h16M7 6h2M7 9h2M7 12h2',
  shield: 'M10 2 4 4.5v4.8c0 3.7 2.6 6.8 6 7.7 3.4-.9 6-4 6-7.7V4.5L10 2Z',
  contractor: 'M3 6h14v10H3zM7 6V4h6v2M3 10h14',
}

type Upcoming = Omit<Transaction, 'iconBgClass' | 'iconTextClass'> & {
  tone: 'violet' | 'gray' | 'amber'
}

const upcoming: Upcoming[] = [
  {
    id: 'u1',
    merchant: 'Contractor payouts',
    date: 'Dec 27',
    category: 'Contractors',
    amount: -23560,
    icon: <PaymentIcon path={icons.contractor} />,
    tone: 'violet',
  },
  {
    id: 'u2',
    merchant: 'Cloudvault hosting',
    date: 'Dec 28',
    category: 'Infrastructure',
    amount: -19100,
    icon: <PaymentIcon path={icons.server} />,
    tone: 'gray',
  },
  {
    id: 'u3',
    merchant: 'Arbor Mutual premium',
    date: 'Dec 29',
    category: 'Insurance',
    amount: -7420,
    icon: <PaymentIcon path={icons.shield} />,
    tone: 'amber',
  },
  {
    id: 'u4',
    merchant: 'Brightdesk lease',
    date: 'Dec 30',
    category: 'Facilities',
    amount: -9800,
    icon: <PaymentIcon path={icons.building} />,
    tone: 'gray',
  },
  {
    id: 'u5',
    merchant: 'Payroll, Jan 1–15',
    date: 'Dec 31',
    category: 'Payroll',
    amount: -144200,
    icon: <PaymentIcon path={icons.people} />,
    tone: 'violet',
  },
]

const toneLight = {
  violet: ['bg-violet-50', 'text-violet-600'],
  gray: ['bg-gray-100', 'text-gray-600'],
  amber: ['bg-amber-50', 'text-amber-600'],
}
const toneDark = {
  violet: ['bg-violet-500/15', 'text-violet-300'],
  gray: ['bg-gray-800', 'text-gray-300'],
  amber: ['bg-amber-500/15', 'text-amber-300'],
}

const upcomingLight: Transaction[] = upcoming.map(({ tone, ...tx }) => ({
  ...tx,
  iconBgClass: toneLight[tone][0],
  iconTextClass: toneLight[tone][1],
}))
const upcomingDark: Transaction[] = upcoming.map(({ tone, ...tx }) => ({
  ...tx,
  iconBgClass: toneDark[tone][0],
  iconTextClass: toneDark[tone][1],
}))
const upcomingTotal = upcoming.reduce((sum, tx) => sum + tx.amount, 0)

const usd = (n: number, cents = false) =>
  `${n < 0 ? '-' : n > 0 ? '+' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`

/* ------------------------------------------------------------- pieces */

// Light and dark Tessera variants are separate components; render both and let the theme pick.
function Themed({ light, dark }: { light: ReactNode; dark: ReactNode }) {
  return (
    <>
      <div className="dark:hidden">{light}</div>
      <div className="hidden dark:block">{dark}</div>
    </>
  )
}

function Panel({
  id,
  title,
  meta,
  action,
  children,
}: {
  id?: string
  title: string
  meta?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className="scroll-mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-2.5 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium text-gray-900 dark:text-white">{title}</h2>
          {meta ? (
            <span className="rounded-md bg-gray-100 px-1.5 text-xs text-gray-600 tabular-nums dark:bg-gray-800 dark:text-gray-400">
              {meta}
            </span>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

const th =
  'border-b border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-medium whitespace-nowrap text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400'
const td = 'border-b border-gray-100 px-3 py-2.5 dark:border-gray-800'

function TransactionsGrid() {
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all')
  const rows = transactions.filter((tx) =>
    filter === 'all' ? true : filter === 'in' ? tx.amount > 0 : tx.amount < 0,
  )

  return (
    <Panel
      id="ledgerline-accounts"
      title="Transactions"
      meta={String(rows.length)}
      action={
        <div
          role="radiogroup"
          aria-label="Direction"
          className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800"
        >
          {(['all', 'in', 'out'] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={filter === key}
              onClick={() => setFilter(key)}
              className="cursor-pointer rounded-md px-2 py-1 text-xs text-gray-600 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none aria-checked:bg-white aria-checked:text-gray-900 aria-checked:shadow-sm dark:text-gray-400 dark:aria-checked:bg-gray-950 dark:aria-checked:text-white"
            >
              {key === 'all' ? 'All' : key === 'in' ? 'Money in' : 'Money out'}
            </button>
          ))}
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th scope="col" className={`${th} hidden sm:table-cell`}>
                Date
              </th>
              <th scope="col" className={th}>
                Counterparty
              </th>
              <th scope="col" className={`${th} hidden md:table-cell`}>
                Category
              </th>
              <th scope="col" className={`${th} hidden lg:table-cell`}>
                Account
              </th>
              <th scope="col" className={`${th} hidden sm:table-cell`}>
                Status
              </th>
              <th scope="col" className={`${th} text-right`}>
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((tx) => (
              <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <td
                  className={`${td} hidden whitespace-nowrap text-gray-500 tabular-nums sm:table-cell dark:text-gray-400`}
                >
                  {tx.date}
                </td>
                <td className={`${td} w-full max-w-0 sm:w-auto sm:max-w-none`}>
                  <span className="block truncate font-medium text-gray-900 dark:text-white">
                    {tx.name}
                  </span>
                  <span className="block truncate text-xs text-gray-500 md:hidden dark:text-gray-400">
                    <span className="sm:hidden">{tx.date} · </span>
                    {tx.category}
                  </span>
                </td>
                <td className={`${td} hidden text-gray-700 md:table-cell dark:text-gray-300`}>
                  {tx.category}
                </td>
                <td
                  className={`${td} hidden whitespace-nowrap text-gray-500 lg:table-cell dark:text-gray-400`}
                >
                  {tx.account}
                </td>
                <td className={`${td} hidden sm:table-cell`}>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap ${txBadge[tx.status]}`}
                  >
                    <span className={`size-1.5 rounded-full ${txDot[tx.status]}`} />
                    {tx.status}
                  </span>
                </td>
                <td
                  className={`${td} text-right font-medium whitespace-nowrap tabular-nums ${tx.amount > 0 ? 'text-green-700 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}
                >
                  {usd(tx.amount, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-4 py-2 text-xs text-gray-500 dark:text-gray-400">
        <span className="tabular-nums">Showing {rows.length} of 214 this month</span>
        <a
          href="#ledgerline-accounts"
          className="font-medium text-violet-700 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200"
        >
          View all
        </a>
      </div>
    </Panel>
  )
}

function InvoicesTable() {
  const outstanding = invoices
    .filter((inv) => inv.status === 'pending' || inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.amount, 0)

  return (
    <Panel
      id="ledgerline-invoices"
      title="Invoices"
      meta={`${usd(outstanding).replace('+', '')} outstanding`}
      action={
        <button
          type="button"
          className="cursor-pointer rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          New invoice
        </button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th scope="col" className={`${th} hidden sm:table-cell`}>
                Invoice
              </th>
              <th scope="col" className={th}>
                Customer
              </th>
              <th scope="col" className={`${th} hidden md:table-cell`}>
                Issued
              </th>
              <th scope="col" className={`${th} hidden sm:table-cell`}>
                Due
              </th>
              <th scope="col" className={`${th} text-right`}>
                Amount
              </th>
              <th scope="col" className={`${th} text-right`}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <td
                  className={`${td} hidden whitespace-nowrap text-gray-500 tabular-nums sm:table-cell dark:text-gray-400`}
                >
                  {inv.id}
                </td>
                <td className={`${td} w-full max-w-0 sm:w-auto sm:max-w-none`}>
                  <span className="block truncate font-medium text-gray-900 dark:text-white">
                    {inv.customer}
                  </span>
                  <span className="block truncate text-xs text-gray-500 tabular-nums sm:hidden dark:text-gray-400">
                    Due {inv.due}
                  </span>
                </td>
                <td
                  className={`${td} hidden whitespace-nowrap text-gray-500 tabular-nums md:table-cell dark:text-gray-400`}
                >
                  {inv.issued}
                </td>
                <td
                  className={`${td} hidden whitespace-nowrap tabular-nums sm:table-cell ${inv.status === 'overdue' ? 'text-red-700 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}
                >
                  {inv.due}
                </td>
                <td
                  className={`${td} text-right font-medium whitespace-nowrap text-gray-900 tabular-nums dark:text-white`}
                >
                  {usd(inv.amount).replace('+', '')}
                </td>
                <td className={`${td} text-right`}>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${invoiceBadge[inv.status]}`}
                  >
                    {invoiceLabel[inv.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-violet-600 text-white dark:bg-violet-500">
        <svg
          className="size-4"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 15h12M4 10h8M4 5h5" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-gray-950 dark:text-white">
        Ledgerline
      </span>
    </span>
  )
}

// Layout and theme overrides for application/dashboard-sidebar (it ships light-only, vertical, w-64).
const sidebarOverrides = [
  'w-full! border-r-0! bg-transparent! p-0!',
  '[&>input]:hidden [&>label]:hidden',
  '[&_nav]:mt-4 [&_nav]:flex [&_nav]:gap-1 [&_nav]:overflow-x-auto [&_nav]:space-y-0 lg:[&_nav]:mt-8 lg:[&_nav]:block lg:[&_nav]:space-y-0.5',
  '[&_nav_a]:shrink-0 [&_nav_a]:whitespace-nowrap [&_nav_a]:rounded-lg [&_nav_a]:font-medium [&_nav_a]:text-gray-600 [&_nav_a:hover]:bg-gray-100 [&_nav_a:hover]:text-gray-950',
  '[&_nav_a[aria-current=page]]:bg-violet-50 [&_nav_a[aria-current=page]]:text-violet-700',
  'dark:[&_nav_a]:text-gray-400 dark:[&_nav_a:hover]:bg-gray-800 dark:[&_nav_a:hover]:text-white',
  'dark:[&_nav_a[aria-current=page]]:bg-violet-500/15 dark:[&_nav_a[aria-current=page]]:text-violet-200',
].join(' ')

/**
 * Copy-and-own Tailwind component. Ledgerline, a fictional treasury and finance workspace assembled from
 * Tessera application components: dashboard-sidebar, environment-switcher, metric-sparkline-card,
 * window-range-chart, spending-insights-bar and transaction-row, plus data-grid and invoice-table styling.
 */
export function FinanceWorkspace({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  ...props
}: FinanceWorkspaceProps) {
  const [entity, setEntity] = useState('us')
  const [activeNav, setActiveNav] = useState('overview')
  const entityLabel = entities.find((item) => item.id === entity)?.label ?? entities[0].label

  useEffect(() => {
    const sync = () => {
      const match = navItems.find((item) => item.href === window.location.hash)
      if (match) setActiveNav(match.id)
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const defaultContent = (
    <>
      <section className="bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
        <div className="grid min-h-screen grid-cols-[minmax(0,1fr)] lg:grid-cols-[232px_minmax(0,1fr)]">
          <div className="min-w-0 border-b border-gray-200 bg-white lg:border-r lg:border-b-0 dark:border-gray-800 dark:bg-gray-900">
            <div className="px-4 py-4 lg:sticky lg:top-0 lg:px-4 lg:py-5">
              <DashboardSidebar
                brand={<Brand />}
                navigationLabel="Ledgerline"
                items={navItems.map((item) => ({
                  label: item.label,
                  href: item.href,
                  active: item.id === activeNav,
                }))}
                className={sidebarOverrides}
              />
              <div
                id="ledgerline-settings"
                className="mt-10 hidden rounded-xl border border-gray-200 p-3 lg:block dark:border-gray-800"
              >
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Bank sync</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-900 dark:text-gray-100">
                  <span className="size-1.5 rounded-full bg-green-500" aria-hidden="true" />4
                  accounts connected
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Last synced 9:42 AM</p>
              </div>
            </div>
          </div>

          <div id="ledgerline-overview" className="min-w-0">
            <header className="flex flex-wrap items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 sm:px-6 dark:border-gray-800 dark:bg-gray-900">
              <Themed
                light={
                  <EnvironmentSwitcher
                    environments={entities}
                    activeId={entity}
                    onSelect={setEntity}
                  />
                }
                dark={
                  <EnvironmentSwitcherDark
                    environments={entities}
                    activeId={entity}
                    onSelect={setEntity}
                  />
                }
              />
              <label className="relative order-last w-full sm:order-none sm:ml-auto sm:w-72">
                <span className="sr-only">Search transactions, invoices and vendors</span>
                <svg
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400 dark:text-gray-500"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="9" r="5.5" />
                  <path d="m13.5 13.5 3 3" strokeLinecap="round" />
                </svg>
                <input
                  type="search"
                  placeholder="Search transactions, invoices…"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:placeholder:text-gray-500"
                />
              </label>
              <span
                className="ml-auto grid size-8 shrink-0 place-items-center rounded-full bg-gray-900 text-xs font-medium text-white sm:ml-0 dark:bg-gray-100 dark:text-gray-900"
                aria-label="Signed in as Rosa Lindqvist"
              >
                RL
              </span>
            </header>

            <div className="px-4 py-6 sm:px-6 lg:py-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {entityLabel} · Thursday, December 24, 2026
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-950 dark:text-white">
                    Good morning, Rosa
                  </h1>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800 dark:focus-visible:ring-offset-gray-950"
                  >
                    Export
                  </button>
                  <button
                    type="button"
                    className="cursor-pointer rounded-lg bg-violet-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-violet-700 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:bg-violet-500 dark:hover:bg-violet-400 dark:focus-visible:ring-offset-gray-950"
                  >
                    New payment
                  </button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpis.map((kpi) => (
                  <Themed
                    key={kpi.label}
                    light={
                      <MetricSparklineCard
                        {...kpi}
                        className={`w-full! border-gray-200! p-5! ${kpi.label === 'Net burn' ? burnIsGood : ''}`}
                      />
                    }
                    dark={
                      <MetricSparklineCardDark
                        {...kpi}
                        className={`w-full! p-5! ${kpi.label === 'Net burn' ? burnIsGoodDark : ''}`}
                      />
                    }
                  />
                ))}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 space-y-6">
                  <div id="ledgerline-cash-flow" className="scroll-mt-6">
                    <Themed
                      light={
                        <WindowRangeChartVariant1
                          values={cashBalance}
                          startDate={CASH_START}
                          title="Cash balance, thousands of USD"
                          unit="K USD"
                          defaultWindow={{ start: 119, end: 179 }}
                          minDays={14}
                          className={violetChart}
                        />
                      }
                      dark={
                        <WindowRangeChartVariant1Dark
                          values={cashBalance}
                          startDate={CASH_START}
                          title="Cash balance, thousands of USD"
                          unit="K USD"
                          defaultWindow={{ start: 119, end: 179 }}
                          minDays={14}
                          className={violetChartDark}
                        />
                      }
                    />
                  </div>
                  <TransactionsGrid />
                  <InvoicesTable />
                </div>

                <aside aria-label="Upcoming and spending" className="min-w-0 space-y-6">
                  <section aria-labelledby="ledgerline-upcoming">
                    <div className="mb-3 flex items-baseline justify-between">
                      <h2
                        id="ledgerline-upcoming"
                        className="text-sm font-medium text-gray-900 dark:text-white"
                      >
                        Upcoming payments
                      </h2>
                      <span className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
                        Next 7 days · {usd(upcomingTotal)}
                      </span>
                    </div>
                    <Themed
                      light={
                        <TransactionRowVariant1
                          transactions={upcomingLight}
                          className="shadow-none!"
                        />
                      }
                      dark={
                        <TransactionRowVariant1Dark
                          transactions={upcomingDark}
                          className="bg-gray-900! shadow-none!"
                        />
                      }
                    />
                  </section>

                  <div id="ledgerline-reports" className="scroll-mt-6 [&_.max-w-md]:max-w-none">
                    <Themed
                      light={
                        <SpendingInsightsBar periodLabel="December, in $K" categories={spending} />
                      }
                      dark={
                        <SpendingInsightsBarDark
                          periodLabel="December, in $K"
                          categories={spending}
                        />
                      }
                    />
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
  const content =
    children ??
    (state === 'loading'
      ? (loadingContent ?? <span role="status">Loading…</span>)
      : state === 'empty'
        ? (emptyContent ?? <span>No content available.</span>)
        : state === 'error'
          ? (errorContent ?? <span role="alert">Something went wrong.</span>)
          : renderContent
            ? renderContent(defaultContent)
            : defaultContent)

  return (
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}
