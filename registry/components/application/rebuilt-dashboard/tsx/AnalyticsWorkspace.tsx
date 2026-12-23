'use client'

import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type AnalyticsWorkspaceProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-500'

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ')

/* ------------------------------------------------------------------ data */

const MONTHS = [
  'Jul 2025',
  'Aug 2025',
  'Sep 2025',
  'Oct 2025',
  'Nov 2025',
  'Dec 2025',
  'Jan 2026',
  'Feb 2026',
  'Mar 2026',
  'Apr 2026',
  'May 2026',
  'Jun 2026',
  'Jul 2026',
  'Aug 2026',
  'Sep 2026',
  'Oct 2026',
  'Nov 2026',
  'Dec 2026',
]

const SIGNUPS = {
  organic: [
    610, 640, 655, 700, 720, 780, 820, 860, 910, 980, 1040, 1010, 1120, 1190, 1260, 1310, 1380,
    1460,
  ],
  referral: [
    220, 235, 240, 250, 270, 295, 310, 330, 350, 340, 390, 420, 410, 450, 480, 500, 540, 575,
  ],
  paid: [150, 170, 160, 190, 210, 225, 240, 260, 300, 280, 310, 350, 330, 370, 360, 400, 420, 450],
}

const MRR = [
  132.4, 138.1, 143.6, 150.2, 158.9, 170.3, 182.0, 189.4, 197.2, 204.8, 214.1, 221.5, 229.7, 240.2,
  251.0, 259.3, 271.1, 284.1,
]
const MRR_LAST_YEAR = MRR.map((value) => Math.round(value * 0.71 * 10) / 10)

type Channel = { key: keyof typeof SIGNUPS; label: string; swatch: string; fill: string }

const CHANNELS: Channel[] = [
  {
    key: 'organic',
    label: 'Organic',
    swatch: 'bg-blue-700 dark:bg-blue-800',
    fill: 'fill-blue-700 dark:fill-blue-800',
  },
  {
    key: 'referral',
    label: 'Referral',
    swatch: 'bg-blue-400 dark:bg-blue-500',
    fill: 'fill-blue-400 dark:fill-blue-500',
  },
  {
    key: 'paid',
    label: 'Paid',
    swatch: 'bg-blue-200 dark:bg-blue-300',
    fill: 'fill-blue-200 dark:fill-blue-300',
  },
]

type PresetId = 'last-3' | 'last-6' | 'ytd' | 'last-18' | 'custom'

const PRESETS: Array<{
  id: Exclude<PresetId, 'custom'>
  label: string
  range: string
  months: number
}> = [
  { id: 'last-3', label: 'Last 3 months', range: 'Oct 1 – Dec 23, 2026', months: 3 },
  { id: 'last-6', label: 'Last 6 months', range: 'Jul 1 – Dec 23, 2026', months: 6 },
  { id: 'ytd', label: 'Year to date', range: 'Jan 1 – Dec 23, 2026', months: 12 },
  { id: 'last-18', label: 'Last 18 months', range: 'Jul 1, 2025 – Dec 23, 2026', months: 18 },
]

const TODAY = 23
const DECEMBER_LEADING_BLANKS = 2 // Dec 1, 2026 is a Tuesday

const TOP_SOURCES = [
  { name: 'Google search', channel: 'Organic', signups: 812 },
  { name: 'Partner referrals', channel: 'Referral', signups: 344 },
  { name: 'Docs and changelog', channel: 'Organic', signups: 391 },
  { name: 'LinkedIn ads', channel: 'Paid', signups: 268 },
  { name: 'G2 reviews', channel: 'Referral', signups: 231 },
]

const MRR_MOVEMENT = [
  { label: 'New business', value: 14.2, note: '38 accounts' },
  { label: 'Expansion', value: 6.8, note: '21 upgrades' },
  { label: 'Contraction', value: -2.1, note: '9 downgrades' },
  { label: 'Churn', value: -5.9, note: '11 accounts' },
]

const RETENTION_DAYS = [0, 1, 3, 7, 14, 21, 30]
const COHORTS = [
  { id: 'oct', label: 'Oct cohort', size: 1342, values: [100, 64, 52, 45, 40, 37, 35] },
  { id: 'sep', label: 'Sep cohort', size: 1268, values: [100, 61, 49, 42, 37, 34, 32] },
  { id: 'aug', label: 'Aug cohort', size: 1215, values: [100, 58, 46, 39, 34, 31, 29] },
]

type Health = 'Healthy' | 'At risk' | 'Churning'
type Account = {
  name: string
  domain: string
  plan: 'Enterprise' | 'Growth' | 'Starter'
  seats: number
  mrr: number
  health: Health
  lastActive: string
  minutesAgo: number
}

const ACCOUNTS: Account[] = [
  {
    name: 'Halcyon Robotics',
    domain: 'halcyon.ai',
    plan: 'Enterprise',
    seats: 310,
    mrr: 22800,
    health: 'Healthy',
    lastActive: '12m ago',
    minutesAgo: 12,
  },
  {
    name: 'Northwind Freight',
    domain: 'northwindfreight.com',
    plan: 'Enterprise',
    seats: 240,
    mrr: 18400,
    health: 'Healthy',
    lastActive: '2h ago',
    minutesAgo: 120,
  },
  {
    name: 'Tidewater Logistics',
    domain: 'tidewater.co',
    plan: 'Enterprise',
    seats: 205,
    mrr: 15990,
    health: 'At risk',
    lastActive: '2d ago',
    minutesAgo: 2880,
  },
  {
    name: 'Kestrel Health',
    domain: 'kestrelhealth.org',
    plan: 'Enterprise',
    seats: 180,
    mrr: 14250,
    health: 'Healthy',
    lastActive: '35m ago',
    minutesAgo: 35,
  },
  {
    name: 'Orbital Supply',
    domain: 'orbitalsupply.com',
    plan: 'Growth',
    seats: 88,
    mrr: 6160,
    health: 'At risk',
    lastActive: '3d ago',
    minutesAgo: 4320,
  },
  {
    name: 'Juniper Learning',
    domain: 'juniperlearning.io',
    plan: 'Growth',
    seats: 71,
    mrr: 4970,
    health: 'Healthy',
    lastActive: '20m ago',
    minutesAgo: 20,
  },
  {
    name: 'Brightwater Credit Union',
    domain: 'brightwatercu.org',
    plan: 'Growth',
    seats: 65,
    mrr: 4550,
    health: 'Healthy',
    lastActive: '1h ago',
    minutesAgo: 60,
  },
  {
    name: 'Meridian Dental Group',
    domain: 'meridiandental.com',
    plan: 'Growth',
    seats: 54,
    mrr: 3780,
    health: 'Healthy',
    lastActive: '4h ago',
    minutesAgo: 240,
  },
  {
    name: 'Parcel & Pine',
    domain: 'parcelandpine.com',
    plan: 'Growth',
    seats: 42,
    mrr: 2940,
    health: 'At risk',
    lastActive: '6d ago',
    minutesAgo: 8640,
  },
  {
    name: 'Fennick & Co',
    domain: 'fennick.co',
    plan: 'Starter',
    seats: 12,
    mrr: 480,
    health: 'Churning',
    lastActive: '21d ago',
    minutesAgo: 30240,
  },
  {
    name: 'Copperleaf Studio',
    domain: 'copperleaf.studio',
    plan: 'Starter',
    seats: 9,
    mrr: 360,
    health: 'Healthy',
    lastActive: '1d ago',
    minutesAgo: 1440,
  },
  {
    name: 'Saltmarsh Coffee',
    domain: 'saltmarsh.coffee',
    plan: 'Starter',
    seats: 6,
    mrr: 240,
    health: 'Churning',
    lastActive: '34d ago',
    minutesAgo: 48960,
  },
]

const SECTIONS = [
  {
    id: 'overview',
    label: 'Overview',
    icon: 'M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5',
  },
  {
    id: 'acquisition',
    label: 'Acquisition',
    icon: 'M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z',
  },
  {
    id: 'revenue',
    label: 'Revenue',
    icon: 'M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941',
  },
  {
    id: 'retention',
    label: 'Retention',
    icon: 'M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99',
  },
  {
    id: 'accounts',
    label: 'Accounts',
    icon: 'M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Zm0 3h.008v.008h-.008v-.008Z',
  },
]

/* --------------------------------------------------------------- helpers */

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const formatNumber = (value: number) => value.toLocaleString('en-US')
const formatMoney = (value: number) => `$${value.toLocaleString('en-US')}`
const formatK = (value: number) => `$${value.toFixed(1)}K`
const shortMonth = (label: string) => label.slice(0, 3)

/** Rounds the axis maximum up so each of the 4 gridline steps lands on 1, 2, 2.5 or 5 x 10^n. */
function niceMax(value: number) {
  const rough = (value * 1.05) / 4
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step =
    [1, 2, 2.5, 5, 10]
      .map((factor) => factor * magnitude)
      .find((candidate) => candidate >= rough) ?? rough
  return step * 4
}

function toPath(points: Array<[number, number]>) {
  return points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(' ')
}

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={cx('size-4 shrink-0', className)}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  )
}

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const points = values
    .map(
      (value, index) =>
        `${((index / (values.length - 1)) * 64).toFixed(1)},${(22 - ((value - min) / (max - min || 1)) * 20).toFixed(1)}`,
    )
    .join(' ')
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 24"
      className="hidden h-6 w-16 shrink-0 overflow-visible sm:block"
    >
      <polyline
        points={points}
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-blue-600 dark:stroke-blue-400"
      />
    </svg>
  )
}

function Delta({
  value,
  suffix = '%',
  goodWhenUp = true,
}: {
  value: number
  suffix?: string
  goodWhenUp?: boolean
}) {
  const good = goodWhenUp ? value >= 0 : value <= 0
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums',
        good
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
          : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
      )}
    >
      {value >= 0 ? '+' : '−'}
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  )
}

function SectionHeading({
  id,
  title,
  description,
  action,
}: {
  id: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2
          id={`${id}-title`}
          className="text-base font-semibold tracking-tight text-gray-950 dark:text-white"
        >
          {title}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
      </div>
      {action}
    </div>
  )
}

function Panel({
  title,
  meta,
  children,
  className,
}: {
  title: string
  meta?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cx(
        'min-w-0 rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <h3 className="text-sm font-medium text-gray-950 dark:text-white">{title}</h3>
        {meta ? <div className="text-sm text-gray-500 dark:text-gray-400">{meta}</div> : null}
      </div>
      {children}
    </div>
  )
}

/** Gridlines + y-axis labels shared by the HTML-overlay charts. */
function ChartFrame({
  ticks,
  format,
  children,
  xLabels,
}: {
  ticks: number[]
  format: (value: number) => string
  children: ReactNode
  xLabels: ReactNode
}) {
  return (
    <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2">
      <div
        className="relative h-52 text-right text-[11px] text-gray-500 tabular-nums sm:h-64 dark:text-gray-400"
        aria-hidden="true"
      >
        {ticks.map((tick, index) => (
          <span
            key={tick}
            className="absolute right-0 -translate-y-1/2"
            style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
          >
            {format(tick)}
          </span>
        ))}
      </div>
      <div className="relative h-52 sm:h-64">
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          {ticks.map((tick, index) => (
            <line
              key={tick}
              x1="0"
              x2="100"
              y1={(index / (ticks.length - 1)) * 100}
              y2={(index / (ticks.length - 1)) * 100}
              vectorEffect="non-scaling-stroke"
              strokeDasharray={index === ticks.length - 1 ? undefined : '3 3'}
              className="stroke-gray-200 dark:stroke-gray-800"
            />
          ))}
        </svg>
        {children}
      </div>
      <div
        className="relative col-start-2 mt-2 h-4 text-[11px] text-gray-500 dark:text-gray-400"
        aria-hidden="true"
      >
        {xLabels}
      </div>
    </div>
  )
}

function XLabel({
  pct,
  children,
  className,
}: {
  pct: number
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cx(
        'absolute whitespace-nowrap',
        pct === 0 ? '' : pct === 100 ? '-translate-x-full' : '-translate-x-1/2',
        className,
      )}
      style={{ left: `${pct}%` }}
    >
      {children}
    </span>
  )
}

function labelVisibility(index: number, count: number) {
  if (count <= 6) return ''
  const desktopStep = count > 12 ? 2 : 1
  const mobileStep = count > 12 ? 6 : 3
  if (index % mobileStep === 0) return ''
  if (index % desktopStep === 0) return 'hidden sm:block'
  return 'hidden'
}

/* ---------------------------------------------------------------- charts */

function SignupsChart({ start, months }: { start: number; months: string[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const series = CHANNELS.map((channel) => SIGNUPS[channel.key].slice(start))
  const count = months.length
  const totals = months.map((_, index) => sum(series.map((values) => values[index])))
  const max = niceMax(Math.max(...totals))
  const ticks = [max, (max * 3) / 4, max / 2, max / 4, 0]
  const xPct = (index: number) => (count === 1 ? 50 : (index / (count - 1)) * 100)
  const yPct = (value: number) => (1 - value / max) * 100

  const stacked = series.map((_, layer) =>
    months.map((__, index) => sum(series.slice(0, layer + 1).map((values) => values[index]))),
  )
  const areas = stacked.map((top, layer) => {
    const bottom = layer === 0 ? months.map(() => 0) : stacked[layer - 1]
    const upper = top.map((value, index): [number, number] => [xPct(index), yPct(value)])
    const lower = bottom
      .map((value, index): [number, number] => [xPct(index), yPct(value)])
      .reverse()
    return `${toPath(upper)} ${toPath(lower).replace('M', 'L')} Z`
  })

  const active = hovered ?? null
  const tooltipLeft = active === null ? 0 : xPct(active)

  return (
    <div className="p-4">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
        {CHANNELS.map((channel) => (
          <span key={channel.key} className="inline-flex items-center gap-2">
            <span className={cx('size-2.5 rounded-sm', channel.swatch)} />
            {channel.label}
          </span>
        ))}
      </div>
      <ChartFrame
        ticks={ticks}
        format={(value) => (value >= 1000 ? `${Number((value / 1000).toFixed(1))}k` : `${value}`)}
        xLabels={months.map((month, index) => (
          <XLabel key={month} pct={xPct(index)} className={labelVisibility(index, count)}>
            {shortMonth(month)}
          </XLabel>
        ))}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          {areas
            .map((d, layer) => (
              <path
                key={CHANNELS[layer].key}
                d={d}
                strokeWidth="1"
                className={`${CHANNELS[layer].fill} stroke-white dark:stroke-gray-900`}
              />
            ))
            .reverse()}
          {active !== null ? (
            <line
              x1={tooltipLeft}
              x2={tooltipLeft}
              y1="0"
              y2="100"
              vectorEffect="non-scaling-stroke"
              className="stroke-gray-950/40 dark:stroke-white/50"
            />
          ) : null}
        </svg>
        <div className="absolute inset-0" onMouseLeave={() => setHovered(null)}>
          {months.map((month, index) => {
            const half = count === 1 ? 50 : 50 / (count - 1)
            const left = Math.max(0, xPct(index) - half)
            const right = Math.min(100, xPct(index) + half)
            return (
              <button
                key={month}
                type="button"
                aria-label={`${month}: ${formatNumber(totals[index])} signups. ${CHANNELS.map((channel, layer) => `${channel.label} ${formatNumber(series[layer][index])}`).join(', ')}`}
                onMouseEnter={() => setHovered(index)}
                onFocus={() => setHovered(index)}
                onBlur={() => setHovered(null)}
                style={{ left: `${left}%`, width: `${right - left}%` }}
                className="absolute inset-y-0 cursor-crosshair rounded-sm focus-visible:outline-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-500"
              />
            )
          })}
        </div>
        {active !== null ? (
          <div
            role="presentation"
            className={cx(
              'pointer-events-none absolute top-2 z-10 w-44 rounded-lg border border-gray-200 bg-white p-3 text-xs shadow-lg shadow-gray-950/5 dark:border-gray-700 dark:bg-gray-800',
              tooltipLeft > 60 ? '-translate-x-[calc(100%+12px)]' : 'translate-x-3',
            )}
            style={{ left: `${tooltipLeft}%` }}
          >
            <p className="font-medium text-gray-950 dark:text-white">{months[active]}</p>
            <dl className="mt-2 space-y-1">
              {CHANNELS.map((channel, layer) => (
                <div key={channel.key} className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                    <span className={cx('size-2 rounded-sm', channel.swatch)} />
                    {channel.label}
                  </dt>
                  <dd className="text-gray-950 tabular-nums dark:text-white">
                    {formatNumber(series[layer][active])}
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-1 dark:border-gray-700">
                <dt className="text-gray-500 dark:text-gray-400">Total</dt>
                <dd className="font-medium text-gray-950 tabular-nums dark:text-white">
                  {formatNumber(totals[active])}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </ChartFrame>
    </div>
  )
}

function MrrChart({
  start,
  months,
  compare,
}: {
  start: number
  months: string[]
  compare: boolean
}) {
  const values = MRR.slice(start)
  const previous = MRR_LAST_YEAR.slice(start)
  const count = months.length
  const max = niceMax(Math.max(...values))
  const ticks = [max, (max * 3) / 4, max / 2, max / 4, 0]
  const xPct = (index: number) => (count === 1 ? 50 : (index / (count - 1)) * 100)
  const yPct = (value: number) => (1 - value / max) * 100
  const line = values.map((value, index): [number, number] => [xPct(index), yPct(value)])
  const prevLine = previous.map((value, index): [number, number] => [xPct(index), yPct(value)])
  const area = `${toPath(line)} L100 100 L0 100 Z`
  const last = values[values.length - 1]

  return (
    <div className="p-4">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <p className="text-2xl font-semibold tracking-tight text-gray-950 tabular-nums dark:text-white">
            {formatK(last)}
          </p>
          <Delta value={((last - values[0]) / values[0]) * 100} />
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-blue-600 dark:bg-blue-500" />
            MRR
          </span>
          {compare ? (
            <span className="inline-flex items-center gap-2">
              <span className="w-4 border-t border-dashed border-gray-400 dark:border-gray-500" />
              Same period last year
            </span>
          ) : null}
        </div>
      </div>
      <ChartFrame
        ticks={ticks}
        format={(value) => `$${Math.round(value)}k`}
        xLabels={months.map((month, index) => (
          <XLabel key={month} pct={xPct(index)} className={labelVisibility(index, count)}>
            {shortMonth(month)}
          </XLabel>
        ))}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path d={area} className="fill-blue-600/10 dark:fill-blue-500/15" />
          {compare ? (
            <path
              d={toPath(prevLine)}
              fill="none"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
              className="stroke-gray-400 dark:stroke-gray-500"
            />
          ) : null}
          <path
            d={toPath(line)}
            fill="none"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-blue-600 dark:stroke-blue-500"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 dark:border-gray-900 dark:bg-blue-500"
          style={{ left: '100%', top: `${yPct(last)}%` }}
        />
        <span
          className="absolute -translate-x-full -translate-y-[calc(100%+10px)] rounded-md bg-gray-950 px-2 py-1 text-xs font-medium whitespace-nowrap text-white tabular-nums dark:bg-white dark:text-gray-950"
          style={{ left: '100%', top: `${yPct(last)}%` }}
        >
          {formatK(last)} in {shortMonth(months[count - 1])}
        </span>
      </ChartFrame>
    </div>
  )
}

function RetentionChart({ values }: { values: number[] }) {
  const ticks = [100, 75, 50, 25, 0]
  const xPct = (day: number) => (day / 30) * 100
  const line = values.map((value, index): [number, number] => [
    xPct(RETENTION_DAYS[index]),
    100 - value,
  ])
  const area = `${toPath(line)} L100 100 L0 100 Z`
  return (
    <ChartFrame
      ticks={ticks}
      format={(value) => `${value}%`}
      xLabels={RETENTION_DAYS.map((day, index) => (
        <XLabel key={day} pct={xPct(day)} className={index === 1 ? 'hidden' : ''}>
          {`D${day}`}
        </XLabel>
      ))}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        <path d={area} className="fill-blue-600/10 dark:fill-blue-500/15" />
        <path
          d={toPath(line)}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-blue-600 dark:stroke-blue-500"
        />
      </svg>
      {values.map((value, index) => (
        <span
          key={RETENTION_DAYS[index]}
          aria-hidden="true"
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 dark:border-gray-900 dark:bg-blue-500"
          style={{ left: `${xPct(RETENTION_DAYS[index])}%`, top: `${100 - value}%` }}
        />
      ))}
      <span
        className="absolute -translate-x-full -translate-y-[calc(100%+10px)] rounded-md bg-gray-950 px-2 py-1 text-xs font-medium whitespace-nowrap text-white tabular-nums dark:bg-white dark:text-gray-950"
        style={{ left: '100%', top: `${100 - values[values.length - 1]}%` }}
      >
        {values[values.length - 1]}% at day 30
      </span>
    </ChartFrame>
  )
}

/* ------------------------------------------------------- date range popover */

function DateRangeControl({
  preset,
  customStart,
  onApply,
}: {
  preset: PresetId
  customStart: number
  onApply: (preset: PresetId, customStart: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [pendingPreset, setPendingPreset] = useState<PresetId>(preset)
  const [pendingStart, setPendingStart] = useState(customStart)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const label =
    preset === 'custom'
      ? `Dec ${customStart} – Dec 23, 2026`
      : (PRESETS.find((item) => item.id === preset)?.range ?? '')
  const pendingDays = pendingPreset === 'custom' ? TODAY - pendingStart + 1 : null
  const pendingSummary =
    pendingPreset === 'custom'
      ? `${pendingDays} days selected`
      : `${PRESETS.find((item) => item.id === pendingPreset)?.months ?? 0} months, monthly buckets`

  function toggle() {
    setPendingPreset(preset)
    setPendingStart(customStart)
    setOpen((value) => !value)
  }

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={cx(
          'inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-950 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800',
          FOCUS,
        )}
      >
        <Icon
          d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
          className="text-gray-400"
        />
        <span className="max-w-[10rem] truncate tabular-nums sm:max-w-none">{label}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Choose date range"
          className="absolute inset-x-4 top-[3.75rem] z-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl shadow-gray-950/10 sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[34rem] dark:border-gray-700 dark:bg-gray-900 dark:shadow-black/40"
        >
          <div className="flex flex-col sm:flex-row">
            <div className="flex gap-1 overflow-x-auto border-b border-gray-200 p-2 sm:w-40 sm:shrink-0 sm:flex-col sm:border-r sm:border-b-0 dark:border-gray-800">
              {PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={pendingPreset === item.id}
                  onClick={() => setPendingPreset(item.id)}
                  className={cx(
                    'shrink-0 rounded-md px-2.5 py-1.5 text-left text-sm whitespace-nowrap',
                    pendingPreset === item.id
                      ? 'bg-gray-100 font-medium text-gray-950 dark:bg-gray-800 dark:text-white'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white',
                    FOCUS,
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex-1 p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-medium text-gray-950 dark:text-white">
                  December 2026
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">Pick a start day</span>
              </div>
              <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((weekday, index) => (
                  <span
                    key={`${weekday}-${index}`}
                    className="py-1 font-medium text-gray-400 dark:text-gray-500"
                  >
                    {weekday}
                  </span>
                ))}
                {Array.from({ length: DECEMBER_LEADING_BLANKS }).map((_, index) => (
                  <span key={`blank-${index}`} />
                ))}
                {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => {
                  const future = day > TODAY
                  const rangeStart = pendingPreset === 'custom' ? pendingStart : 1
                  const inRange = !future && day >= rangeStart
                  const isEdge =
                    day === TODAY || (pendingPreset === 'custom' && day === pendingStart)
                  return (
                    <div
                      key={day}
                      className={cx(
                        'py-0.5',
                        inRange && !isEdge && 'bg-blue-50 dark:bg-blue-500/10',
                      )}
                    >
                      <button
                        type="button"
                        disabled={future}
                        aria-pressed={isEdge}
                        aria-label={`December ${day}`}
                        onClick={() => {
                          setPendingPreset('custom')
                          setPendingStart(day)
                        }}
                        className={cx(
                          'mx-auto flex size-8 items-center justify-center rounded-full text-sm tabular-nums',
                          future && 'cursor-not-allowed text-gray-300 dark:text-gray-600',
                          !future &&
                            !isEdge &&
                            'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
                          isEdge && 'bg-blue-600 font-medium text-white dark:bg-blue-500',
                          FOCUS,
                        )}
                      >
                        {day}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-3 py-2.5 dark:border-gray-800">
            <span className="text-xs text-gray-500 dark:text-gray-400">{pendingSummary}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={cx(
                  'rounded-md border border-gray-200 px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800',
                  FOCUS,
                )}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onApply(pendingPreset, pendingStart)
                  setOpen(false)
                }}
                className={cx(
                  'rounded-md bg-blue-600 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400',
                  FOCUS,
                )}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------ accounts table */

type SortKey = 'name' | 'plan' | 'seats' | 'mrr' | 'health' | 'lastActive'

const HEALTH_RANK: Record<Health, number> = { Healthy: 0, 'At risk': 1, Churning: 2 }
const PLAN_RANK: Record<Account['plan'], number> = { Enterprise: 0, Growth: 1, Starter: 2 }

const HEALTH_CHIP: Record<Health, string> = {
  Healthy: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  'At risk': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  Churning: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
}

function AccountsTable() {
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({
    key: 'mrr',
    direction: 'desc',
  })

  const rows = useMemo(() => {
    const value = (account: Account): string | number => {
      switch (sort.key) {
        case 'name':
          return account.name
        case 'plan':
          return PLAN_RANK[account.plan]
        case 'seats':
          return account.seats
        case 'mrr':
          return account.mrr
        case 'health':
          return HEALTH_RANK[account.health]
        case 'lastActive':
          return account.minutesAgo
      }
    }
    return [...ACCOUNTS].sort((a, b) => {
      const left = value(a)
      const right = value(b)
      const order =
        typeof left === 'string' && typeof right === 'string'
          ? left.localeCompare(right)
          : Number(left) - Number(right)
      return sort.direction === 'asc' ? order : -order
    })
  }, [sort])

  function header(key: SortKey, label: string, align: 'left' | 'right' = 'left') {
    const active = sort.key === key
    return (
      <th
        scope="col"
        aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
        className={cx(
          'h-9 px-4 text-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400',
          align === 'right' ? 'text-right' : 'text-left',
        )}
      >
        <button
          type="button"
          onClick={() =>
            setSort((current) =>
              current.key === key
                ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
                : {
                    key,
                    direction:
                      key === 'name' || key === 'plan' || key === 'lastActive' ? 'asc' : 'desc',
                  },
            )
          }
          className={cx(
            'inline-flex items-center gap-1 rounded hover:text-gray-950 dark:hover:text-white',
            active && 'text-gray-950 dark:text-white',
            FOCUS,
          )}
        >
          {label}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="currentColor"
            className={cx('size-3', active ? 'opacity-100' : 'opacity-40')}
          >
            {active && sort.direction === 'asc' ? (
              <path d="M8 4 12 9H4z" />
            ) : active ? (
              <path d="M8 12 4 7h8z" />
            ) : (
              <path d="M8 3 11 7H5zM8 13 5 9h6z" />
            )}
          </svg>
        </button>
      </th>
    )
  }

  const totalSeats = sum(ACCOUNTS.map((account) => account.seats))
  const totalMrr = sum(ACCOUNTS.map((account) => account.mrr))

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] text-sm">
        <thead className="bg-gray-50 dark:bg-gray-900/60">
          <tr>
            {header('name', 'Account')}
            {header('plan', 'Plan')}
            {header('seats', 'Seats', 'right')}
            {header('mrr', 'MRR', 'right')}
            {header('health', 'Health')}
            {header('lastActive', 'Last active', 'right')}
          </tr>
        </thead>
        <tbody>
          {rows.map((account) => (
            <tr key={account.name} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
              <td className="h-11 border-t border-gray-100 px-4 dark:border-gray-800">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-gray-100 text-[10px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                    {account.name
                      .split(/\s+/)
                      .filter((word) => /^[A-Za-z]/.test(word))
                      .slice(0, 2)
                      .map((word) => word[0])
                      .join('')}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-950 dark:text-white">
                      {account.name}
                    </p>
                    <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                      {account.domain}
                    </p>
                  </div>
                </div>
              </td>
              <td className="h-11 border-t border-gray-100 px-4 text-gray-600 dark:border-gray-800 dark:text-gray-300">
                {account.plan}
              </td>
              <td className="h-11 border-t border-gray-100 px-4 text-right text-gray-600 tabular-nums dark:border-gray-800 dark:text-gray-300">
                {formatNumber(account.seats)}
              </td>
              <td className="h-11 border-t border-gray-100 px-4 text-right font-medium text-gray-950 tabular-nums dark:border-gray-800 dark:text-white">
                {formatMoney(account.mrr)}
              </td>
              <td className="h-11 border-t border-gray-100 px-4 dark:border-gray-800">
                <span
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
                    HEALTH_CHIP[account.health],
                  )}
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {account.health}
                </span>
              </td>
              <td className="h-11 border-t border-gray-100 px-4 text-right whitespace-nowrap text-gray-500 tabular-nums dark:border-gray-800 dark:text-gray-400">
                {account.lastActive}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="text-gray-500 dark:text-gray-400">
            <td className="h-10 border-t border-gray-200 px-4 text-xs dark:border-gray-800">
              {ACCOUNTS.length} accounts
            </td>
            <td className="h-10 border-t border-gray-200 px-4 dark:border-gray-800" />
            <td className="h-10 border-t border-gray-200 px-4 text-right text-xs tabular-nums dark:border-gray-800">
              <span className="font-medium text-gray-950 dark:text-white">
                {formatNumber(totalSeats)}
              </span>
            </td>
            <td className="h-10 border-t border-gray-200 px-4 text-right text-xs tabular-nums dark:border-gray-800">
              Sum{' '}
              <span className="font-medium text-gray-950 dark:text-white">
                {formatMoney(totalMrr)}
              </span>
            </td>
            <td className="h-10 border-t border-gray-200 px-4 dark:border-gray-800" colSpan={2} />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/* ------------------------------------------------------------------ main */

export function AnalyticsWorkspace({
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
}: AnalyticsWorkspaceProps) {
  const [preset, setPreset] = useState<PresetId>('ytd')
  const [customStart, setCustomStart] = useState(1)
  const [compare, setCompare] = useState(true)
  const [activeSection, setActiveSection] = useState('overview')
  const [cohortId, setCohortId] = useState('oct')

  const windowMonths =
    preset === 'custom' ? 3 : (PRESETS.find((item) => item.id === preset)?.months ?? 12)
  const start = MONTHS.length - windowMonths
  const months = MONTHS.slice(start)
  const cohort = COHORTS.find((item) => item.id === cohortId) ?? COHORTS[0]

  const totals = MONTHS.map((_, index) =>
    sum(CHANNELS.map((channel) => SIGNUPS[channel.key][index])),
  )
  const periodSignups = sum(totals.slice(start))
  const mrrNow = MRR[MRR.length - 1]
  const mrrStart = MRR[start]
  const channelTotals = CHANNELS.map((channel) => sum(SIGNUPS[channel.key].slice(start)))

  const kpis: Array<{
    label: string
    value: string
    delta: number | null
    suffix?: string
    goodWhenUp?: boolean
    spark: number[]
    note: string
  }> = [
    {
      label: 'MRR',
      value: formatK(mrrNow),
      delta: ((mrrNow - mrrStart) / mrrStart) * 100,
      spark: MRR.slice(start),
      note: 'over the period',
    },
    {
      label: 'Signups',
      value: formatNumber(periodSignups),
      delta:
        ((totals[totals.length - 1] - totals[totals.length - 2]) / totals[totals.length - 2]) * 100,
      spark: totals.slice(start),
      note: 'Dec vs Nov',
    },
    {
      label: 'Active accounts',
      value: '1,284',
      delta: 3.2,
      spark: [1120, 1138, 1151, 1170, 1182, 1196, 1210, 1228, 1241, 1255, 1270, 1284],
      note: 'vs last month',
    },
    {
      label: 'Trial to paid',
      value: '18.4%',
      delta: 1.2,
      suffix: ' pt',
      spark: [14.1, 14.8, 15.2, 15.0, 15.9, 16.4, 16.1, 16.9, 17.2, 17.6, 17.9, 18.4],
      note: 'vs last month',
    },
    {
      label: 'Net retention',
      value: '112%',
      delta: 2.0,
      suffix: ' pt',
      spark: [104, 105, 105, 106, 107, 108, 108, 109, 110, 110, 111, 112],
      note: 'trailing 12 months',
    },
    {
      label: 'Logo churn',
      value: '1.9%',
      delta: -0.3,
      suffix: ' pt',
      goodWhenUp: false,
      spark: [2.8, 2.7, 2.6, 2.6, 2.4, 2.5, 2.3, 2.2, 2.2, 2.1, 2.2, 1.9],
      note: 'monthly, lower is better',
    },
  ]

  useEffect(() => {
    const nodes = SECTIONS.map((section) => document.getElementById(section.id)).filter(
      (node): node is HTMLElement => Boolean(node),
    )
    if (typeof IntersectionObserver === 'undefined' || nodes.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiveSection(visible[0].target.id)
      },
      { rootMargin: '-140px 0px -55% 0px' },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  function navLink(section: (typeof SECTIONS)[number], mobile = false) {
    const active = activeSection === section.id
    return (
      <a
        key={section.id}
        href={`#${section.id}`}
        aria-current={active ? 'location' : undefined}
        onClick={() => setActiveSection(section.id)}
        className={cx(
          'flex h-8 shrink-0 items-center gap-2.5 rounded-md px-2 text-sm whitespace-nowrap',
          active
            ? 'bg-white font-medium text-gray-950 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:text-white dark:ring-gray-700'
            : 'text-gray-600 hover:bg-gray-200/60 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white',
          FOCUS,
        )}
      >
        <Icon
          d={section.icon}
          className={
            active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'
          }
        />
        {section.label}
        {!mobile && section.id === 'accounts' ? (
          <span className="ml-auto text-xs font-normal text-gray-400 tabular-nums">1,284</span>
        ) : null}
      </a>
    )
  }

  const sectionClass = 'scroll-mt-44 space-y-4 lg:scroll-mt-36'

  const defaultContent = (
    <>
      <div className="bg-white lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] dark:bg-gray-950">
        <aside className="hidden border-r border-gray-200 bg-gray-50 lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:flex-col dark:border-gray-800 dark:bg-gray-900">
          <div className="flex h-14 items-center gap-2.5 border-b border-gray-200 px-4 dark:border-gray-800">
            <span className="grid size-6 place-items-center rounded-md bg-blue-600 text-white dark:bg-blue-500">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-3.5">
                <path d="M8 1.5a.75.75 0 0 1 .75.75v1.1a4.75 4.75 0 0 1 3.9 3.9h1.1a.75.75 0 0 1 0 1.5h-1.1a4.75 4.75 0 0 1-3.9 3.9v1.1a.75.75 0 0 1-1.5 0v-1.1a4.75 4.75 0 0 1-3.9-3.9h-1.1a.75.75 0 0 1 0-1.5h1.1a4.75 4.75 0 0 1 3.9-3.9v-1.1A.75.75 0 0 1 8 1.5Zm0 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-950 dark:text-white">
                Lumen Labs
              </p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">Beacon analytics</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <p className="px-2 pb-2 text-xs font-medium text-gray-400 dark:text-gray-500">
              Product analytics
            </p>
            <nav aria-label="Dashboard sections" className="space-y-0.5">
              {SECTIONS.map((section) => navLink(section))}
            </nav>
            <p className="mt-6 px-2 pb-2 text-xs font-medium text-gray-400 dark:text-gray-500">
              Data freshness
            </p>
            <div className="space-y-2 px-2 text-sm text-gray-600 dark:text-gray-400">
              <p className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Events synced 4 min ago
              </p>
              <p className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Stripe synced 12 min ago
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 border-t border-gray-200 p-3 dark:border-gray-800">
            <span className="grid size-7 place-items-center rounded-full bg-gray-200 text-[11px] font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
              MO
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-950 dark:text-white">
                Maya Okafor
              </p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">maya@lumenlabs.io</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="sticky top-16 z-30 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90">
            <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
              <nav
                aria-label="Breadcrumb"
                className="hidden min-w-0 items-center gap-1.5 text-sm text-gray-500 md:flex dark:text-gray-400"
              >
                <span>Lumen Labs</span>
                <span aria-hidden="true" className="text-gray-300 dark:text-gray-600">
                  /
                </span>
                <span>Dashboards</span>
                <span aria-hidden="true" className="text-gray-300 dark:text-gray-600">
                  /
                </span>
                <span className="truncate font-medium text-gray-950 dark:text-white">
                  Product analytics
                </span>
              </nav>
              <p className="text-sm font-medium text-gray-950 md:hidden dark:text-white">Beacon</p>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={compare}
                  onClick={() => setCompare((value) => !value)}
                  className={cx(
                    'hidden h-9 items-center gap-2 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-950 sm:inline-flex dark:text-gray-300 dark:hover:text-white',
                    FOCUS,
                  )}
                >
                  <span
                    className={cx(
                      'relative h-5 w-9 rounded-full transition-colors',
                      compare ? 'bg-blue-600 dark:bg-blue-500' : 'bg-gray-200 dark:bg-gray-700',
                    )}
                  >
                    <span
                      className={cx(
                        'absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform',
                        compare && 'translate-x-4',
                      )}
                    />
                  </span>
                  Compare
                </button>
                <DateRangeControl
                  preset={preset}
                  customStart={customStart}
                  onApply={(nextPreset, nextStart) => {
                    setPreset(nextPreset)
                    setCustomStart(nextStart)
                  }}
                />
                <button
                  type="button"
                  className={cx(
                    'inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-950 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800',
                    FOCUS,
                  )}
                >
                  <Icon
                    d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                    className="text-gray-400"
                  />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
            </div>
            <nav
              aria-label="Dashboard sections"
              className="flex gap-1 overflow-x-auto border-t border-gray-200 px-4 py-1.5 sm:px-6 lg:hidden dark:border-gray-800"
            >
              {SECTIONS.map((section) => navLink(section, true))}
            </nav>
          </div>

          <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
            <section id="overview" aria-labelledby="overview-title" className={sectionClass}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1
                    id="overview-title"
                    className="text-xl font-semibold tracking-tight text-gray-950 dark:text-white"
                  >
                    Product analytics
                  </h1>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {months[0]} – {months[months.length - 1]} · all workspaces · updated 4 min ago
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                {kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
                  >
                    <p className="text-sm text-gray-500 dark:text-gray-400">{kpi.label}</p>
                    <div className="mt-2 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xl font-semibold tracking-tight text-gray-950 tabular-nums sm:text-2xl dark:text-white">
                          {kpi.value}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          {compare && kpi.delta !== null ? (
                            <Delta
                              value={kpi.delta}
                              suffix={kpi.suffix}
                              goodWhenUp={kpi.goodWhenUp}
                            />
                          ) : null}
                          <span className="truncate text-xs text-gray-500 dark:text-gray-400">
                            {kpi.note}
                          </span>
                        </div>
                      </div>
                      <Sparkline values={kpi.spark} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="acquisition" aria-labelledby="acquisition-title" className={sectionClass}>
              <SectionHeading
                id="acquisition"
                title="Acquisition"
                description="Where new workspaces come from, bucketed by month."
              />
              <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Panel
                  title="Signups by channel"
                  meta={<span className="tabular-nums">{formatNumber(periodSignups)} total</span>}
                >
                  <SignupsChart start={start} months={months} />
                </Panel>
                <Panel title="Top sources" meta="Last 30 days">
                  <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                    {TOP_SOURCES.map((source) => (
                      <li key={source.name} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="truncate text-gray-950 dark:text-white">
                            {source.name}
                          </span>
                          <span className="font-medium text-gray-950 tabular-nums dark:text-white">
                            {formatNumber(source.signups)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                            <div
                              className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                              style={{
                                width: `${(source.signups / TOP_SOURCES[0].signups) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="w-14 text-right text-xs text-gray-500 dark:text-gray-400">
                            {source.channel}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-3 border-t border-gray-200 dark:border-gray-800">
                    {CHANNELS.map((channel, index) => (
                      <div
                        key={channel.key}
                        className={cx(
                          'px-4 py-3',
                          index > 0 && 'border-l border-gray-200 dark:border-gray-800',
                        )}
                      >
                        <p className="text-xs text-gray-500 dark:text-gray-400">{channel.label}</p>
                        <p className="mt-0.5 text-sm font-medium text-gray-950 tabular-nums dark:text-white">
                          {Math.round((channelTotals[index] / periodSignups) * 100)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            </section>

            <section id="revenue" aria-labelledby="revenue-title" className={sectionClass}>
              <SectionHeading
                id="revenue"
                title="Revenue"
                description="Monthly recurring revenue from Stripe, net of refunds."
              />
              <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Panel title="MRR" meta={compare ? 'vs same period last year' : undefined}>
                  <MrrChart start={start} months={months} compare={compare} />
                </Panel>
                <Panel title="Net new MRR" meta="December">
                  <dl className="divide-y divide-gray-100 dark:divide-gray-800">
                    {MRR_MOVEMENT.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <dt>
                          <span className="block text-sm text-gray-950 dark:text-white">
                            {item.label}
                          </span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            {item.note}
                          </span>
                        </dt>
                        <dd
                          className={cx(
                            'text-sm font-medium tabular-nums',
                            item.value >= 0
                              ? 'text-gray-950 dark:text-white'
                              : 'text-red-600 dark:text-red-400',
                          )}
                        >
                          {item.value >= 0 ? '+' : '−'}
                          {formatK(Math.abs(item.value))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900/60">
                    <span className="text-sm font-medium text-gray-950 dark:text-white">
                      Net new
                    </span>
                    <span className="text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      +{formatK(sum(MRR_MOVEMENT.map((item) => item.value)))}
                    </span>
                  </div>
                </Panel>
              </div>
            </section>

            <section id="retention" aria-labelledby="retention-title" className={sectionClass}>
              <SectionHeading
                id="retention"
                title="Retention"
                description="Share of each signup cohort still active, by day since signup."
                action={
                  <div
                    role="tablist"
                    aria-label="Cohort"
                    className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-0.5 dark:border-gray-800 dark:bg-gray-900"
                  >
                    {COHORTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={item.id === cohortId}
                        onClick={() => setCohortId(item.id)}
                        className={cx(
                          'rounded-md px-2.5 py-1 text-sm',
                          item.id === cohortId
                            ? 'bg-white font-medium text-gray-950 shadow-sm dark:bg-gray-800 dark:text-white'
                            : 'text-gray-600 hover:text-gray-950 dark:text-gray-400 dark:hover:text-white',
                          FOCUS,
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                }
              />
              <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Panel
                  title={`${cohort.label} · ${formatNumber(cohort.size)} signups`}
                  meta="Benchmark D30: 30%"
                >
                  <div className="p-4">
                    <RetentionChart values={cohort.values} />
                  </div>
                </Panel>
                <Panel title="Cohort comparison">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-900/60">
                      <tr>
                        <th
                          scope="col"
                          className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                        >
                          Cohort
                        </th>
                        <th
                          scope="col"
                          className="h-9 px-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400"
                        >
                          D1
                        </th>
                        <th
                          scope="col"
                          className="h-9 px-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400"
                        >
                          D7
                        </th>
                        <th
                          scope="col"
                          className="h-9 px-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400"
                        >
                          D30
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {COHORTS.map((item) => (
                        <tr
                          key={item.id}
                          className={
                            item.id === cohortId ? 'bg-blue-50/60 dark:bg-blue-500/10' : undefined
                          }
                        >
                          <td className="h-11 border-t border-gray-100 px-4 text-gray-950 dark:border-gray-800 dark:text-white">
                            {item.label.replace(' cohort', '')}
                          </td>
                          <td className="h-11 border-t border-gray-100 px-4 text-right text-gray-600 tabular-nums dark:border-gray-800 dark:text-gray-300">
                            {item.values[1]}%
                          </td>
                          <td className="h-11 border-t border-gray-100 px-4 text-right text-gray-600 tabular-nums dark:border-gray-800 dark:text-gray-300">
                            {item.values[3]}%
                          </td>
                          <td className="h-11 border-t border-gray-100 px-4 text-right font-medium text-gray-950 tabular-nums dark:border-gray-800 dark:text-white">
                            {item.values[6]}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="border-t border-gray-200 px-4 py-3 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    October is the first cohort with the new onboarding checklist: day-30 retention
                    is up 6 points on August.
                  </p>
                </Panel>
              </div>
            </section>

            <section id="accounts" aria-labelledby="accounts-title" className={sectionClass}>
              <SectionHeading
                id="accounts"
                title="Accounts"
                description="Top paying workspaces. Select a column to sort."
              />
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <AccountsTable />
              </div>
            </section>
          </div>
        </div>
      </div>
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
