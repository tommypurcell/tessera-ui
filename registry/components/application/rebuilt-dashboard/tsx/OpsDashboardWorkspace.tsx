'use client'

import { useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type OpsDashboardWorkspaceProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

type DashboardTab = 'overview' | 'network' | 'capacity' | 'exceptions' | 'incidents'
type IconName = 'home' | 'route' | 'truck' | 'alert' | 'siren' | 'search' | 'download' | 'arrow'
type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-500'

const tabs: Array<{
  id: DashboardTab
  label: string
  icon: IconName
  count?: string
  title: string
  summary: string
}> = [
  {
    id: 'overview',
    label: 'Overview',
    icon: 'home',
    title: 'Keep the network on schedule',
    summary:
      'The AM shift is ahead on outbound volume. East hub exceptions still need clearing before the 2:30 PM cutoff.',
  },
  {
    id: 'network',
    label: 'Network',
    icon: 'route',
    count: '5',
    title: 'Lane performance',
    summary:
      'Where shipments are slowing down across the five active corridors, and what is queued at each dock.',
  },
  {
    id: 'capacity',
    label: 'Capacity',
    icon: 'truck',
    title: 'Staffing, docks and reserve',
    summary: 'Labor coverage, dock utilization and carrier reserve for the rest of the shift.',
  },
  {
    id: 'exceptions',
    label: 'Exceptions',
    icon: 'alert',
    count: '74',
    title: 'Exception queue',
    summary: 'Aging work ranked by orders at risk, with root causes for the 74 open cases.',
  },
  {
    id: 'incidents',
    label: 'Incident room',
    icon: 'siren',
    count: '2',
    title: 'Incident room',
    summary: 'Active disruptions, owners and response timers, plus notes for the 2:00 PM handoff.',
  },
]

const hubs: Array<{ name: string; done: number; plan: number; tone: Tone }> = [
  { name: 'West', done: 4210, plan: 5010, tone: 'success' },
  { name: 'Central', done: 3380, plan: 4690, tone: 'success' },
  { name: 'East', done: 2460, plan: 4240, tone: 'warning' },
  { name: 'Returns', done: 430, plan: 1190, tone: 'neutral' },
]

const hourly: Array<{ hour: string; actual: number | null; plan: number }> = [
  { hour: '6a', actual: 820, plan: 780 },
  { hour: '7a', actual: 1340, plan: 1200 },
  { hour: '8a', actual: 1610, plan: 1500 },
  { hour: '9a', actual: 1720, plan: 1650 },
  { hour: '10a', actual: 1580, plan: 1700 },
  { hour: '11a', actual: 1210, plan: 1650 },
  { hour: '12p', actual: null, plan: 1500 },
  { hour: '1p', actual: null, plan: 1380 },
  { hour: '2p', actual: null, plan: 1100 },
]

const atRisk: Array<{
  id: string
  lane: string
  carrier: string
  cutoff: string
  status: string
  tone: Tone
  owner: string
}> = [
  {
    id: 'SHP-48213',
    lane: 'Newark → Boston',
    carrier: 'Ridgeway Freight',
    cutoff: '2:30 PM',
    status: 'Barcode hold',
    tone: 'danger',
    owner: 'PK',
  },
  {
    id: 'SHP-48207',
    lane: 'Newark → Philadelphia',
    carrier: 'Ridgeway Freight',
    cutoff: '2:30 PM',
    status: 'No pickup slot',
    tone: 'warning',
    owner: 'MR',
  },
  {
    id: 'SHP-48190',
    lane: 'Columbus → Detroit',
    carrier: 'Lakeshore Logistics',
    cutoff: '3:15 PM',
    status: 'Short pick',
    tone: 'warning',
    owner: 'AT',
  },
  {
    id: 'SHP-48176',
    lane: 'Newark → Hartford',
    carrier: 'Coastline Parcel',
    cutoff: '2:30 PM',
    status: 'Barcode hold',
    tone: 'danger',
    owner: 'PK',
  },
  {
    id: 'SHP-48152',
    lane: 'Reno → Sacramento',
    carrier: 'Sierra Express',
    cutoff: '4:00 PM',
    status: 'Re-routed',
    tone: 'accent',
    owner: 'JL',
  },
  {
    id: 'SHP-48139',
    lane: 'Columbus → Chicago',
    carrier: 'Lakeshore Logistics',
    cutoff: '3:15 PM',
    status: 'On track',
    tone: 'success',
    owner: 'AT',
  },
]

const exceptionMix: Array<{ label: string; value: number; note: string }> = [
  { label: 'Routing', value: 28, note: 'Hub reassignments and lane mapping' },
  { label: 'Carrier capacity', value: 21, note: 'Pickup compression on the east coast' },
  { label: 'Inventory mismatch', value: 13, note: 'Short picks in Newark and Columbus' },
  { label: 'Other', value: 12, note: 'Long tail of smaller issues' },
]

function Icon({ name, className = 'size-4' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, string> = {
    home: 'm2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
    route:
      'M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z',
    truck:
      'M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12',
    alert:
      'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z',
    siren:
      'M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0',
    search: 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z',
    download:
      'M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3',
    arrow: 'M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3',
  }

  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.75"
      stroke="currentColor"
      className={`shrink-0 ${className}`}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={paths[name]} />
    </svg>
  )
}

function Chip({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const toneClass: Record<Tone, string> = {
    neutral: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    warning: 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400',
    danger: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
    accent: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClass[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

function Avatar({ initials }: { initials: string }) {
  return (
    <span className="inline-grid size-6 shrink-0 place-items-center rounded-full bg-gray-200 text-[10px] font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
      {initials}
    </span>
  )
}

function Panel({
  title,
  meta,
  actions,
  className = '',
  children,
}: {
  title: string
  meta?: string
  actions?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-gray-950 dark:text-white">{title}</h2>
          {meta ? <p className="text-xs text-gray-500 dark:text-gray-400">{meta}</p> : null}
        </div>
        {actions}
      </header>
      {children}
    </section>
  )
}

function StatStrip({
  stats,
}: {
  stats: Array<{ label: string; value: string; delta: string; tone: Tone; trend?: number[] }>
}) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-gray-200 bg-white lg:grid-cols-4 dark:border-gray-800 dark:bg-gray-900">
      {stats.map((stat, index) => (
        <div
          key={stat.label}
          className={`p-4 ${index % 2 === 1 ? 'border-l' : ''} ${index >= 2 ? 'border-t lg:border-t-0' : ''} ${index === 2 ? 'lg:border-l' : ''} border-gray-200 dark:border-gray-800`}
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <p className="text-2xl font-semibold tracking-tight text-gray-950 tabular-nums dark:text-white">
              {stat.value}
            </p>
            {stat.trend ? <Sparkline values={stat.trend} /> : null}
          </div>
          <div className="mt-2">
            <Chip tone={stat.tone}>{stat.delta}</Chip>
          </div>
        </div>
      ))}
    </div>
  )
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const points = values
    .map(
      (value, index) =>
        `${((index / (values.length - 1)) * 64).toFixed(1)},${(22 - ((value - min) / (max - min || 1)) * 20).toFixed(1)}`,
    )
    .join(' ')

  return (
    <svg aria-hidden="true" viewBox="0 0 64 24" className="mb-1 hidden h-6 w-16 shrink-0 sm:block">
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

function BarList({
  rows,
  unit = '',
}: {
  rows: Array<{ label: string; value: number; note?: string; tone?: Tone }>
  unit?: string
}) {
  const max = Math.max(...rows.map((row) => row.value))

  return (
    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
      {rows.map((row) => (
        <li key={row.label} className="px-4 py-3">
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="font-medium text-gray-950 dark:text-white">{row.label}</span>
            <span className="text-gray-500 tabular-nums dark:text-gray-400">
              {row.value}
              {unit}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className={`h-full rounded-full ${row.tone === 'warning' ? 'bg-amber-500' : row.tone === 'danger' ? 'bg-red-500' : 'bg-blue-600 dark:bg-blue-500'}`}
              style={{ width: `${Math.round((row.value / max) * 100)}%` }}
            />
          </div>
          {row.note ? (
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{row.note}</p>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function ListRows({
  rows,
}: {
  rows: Array<{
    title: string
    detail: string
    meta?: string
    owner?: string
    tone?: Tone
    status?: string
  }>
}) {
  return (
    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
      {rows.map((row) => (
        <li key={row.title} className="flex items-start gap-3 px-4 py-3">
          {row.owner ? <Avatar initials={row.owner} /> : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-gray-950 dark:text-white">{row.title}</p>
              {row.status ? <Chip tone={row.tone}>{row.status}</Chip> : null}
            </div>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{row.detail}</p>
          </div>
          {row.meta ? (
            <span className="shrink-0 text-xs text-gray-500 tabular-nums dark:text-gray-400">
              {row.meta}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function OutboundChart() {
  const width = 560
  const height = 200
  const left = 36
  const bottom = 24
  const max = 2000
  const slot = (width - left) / hourly.length
  const top = 10
  const y = (value: number) => top + (height - bottom - top) * (1 - value / max)
  const planPath = hourly
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${(left + slot * index + slot / 2).toFixed(1)},${y(point.plan).toFixed(1)}`,
    )
    .join(' ')

  return (
    <div className="px-4 pt-4 pb-3">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-blue-600 dark:bg-blue-500" /> Shipped
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full bg-gray-950 dark:bg-white" /> Plan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-gray-200 dark:bg-gray-700" /> Remaining
        </span>
      </div>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[480px]"
          role="img"
          aria-label="Outbound shipments by hour against plan. 8,280 shipped so far against a plan of 8,480."
        >
          {[0, 500, 1000, 1500, 2000].map((tick) => (
            <g key={tick}>
              <line
                x1={left}
                x2={width}
                y1={y(tick)}
                y2={y(tick)}
                strokeWidth="1"
                className="stroke-gray-200 dark:stroke-gray-800"
              />
              <text
                x={left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                className="fill-gray-500 text-[11px] dark:fill-gray-400"
              >
                {tick === 0 ? '0' : `${tick / 1000}k`}
              </text>
            </g>
          ))}
          {hourly.map((point, index) => {
            const x = left + slot * index + slot * 0.25
            const value = point.actual ?? point.plan
            return (
              <g key={point.hour}>
                <rect
                  x={x}
                  y={y(value)}
                  width={slot * 0.5}
                  height={height - bottom - y(value)}
                  rx="3"
                  className={
                    point.actual === null
                      ? 'fill-gray-200 dark:fill-gray-800'
                      : 'fill-blue-600 dark:fill-blue-500'
                  }
                />
                <text
                  x={x + slot * 0.25}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-gray-500 text-[11px] dark:fill-gray-400"
                >
                  {point.hour}
                </text>
              </g>
            )
          })}
          <path
            d={planPath}
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            className="stroke-gray-950 dark:stroke-white"
          />
        </svg>
      </div>
    </div>
  )
}

function ShipmentTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-gray-50 dark:bg-gray-900/60">
          <tr>
            {['Shipment', 'Lane', 'Carrier', 'Cutoff', 'Status', 'Owner'].map((heading) => (
              <th
                key={heading}
                scope="col"
                className="h-9 px-4 text-left text-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {atRisk.map((row) => (
            <tr
              key={row.id}
              className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/40"
            >
              <td className="h-11 border-t border-gray-100 px-4 font-medium whitespace-nowrap text-gray-950 tabular-nums dark:border-gray-800 dark:text-white">
                <a
                  href={`#${row.id}`}
                  className={`rounded-sm hover:text-blue-600 dark:hover:text-blue-400 ${focusRing}`}
                >
                  {row.id}
                </a>
              </td>
              <td className="h-11 border-t border-gray-100 px-4 whitespace-nowrap text-gray-700 dark:border-gray-800 dark:text-gray-300">
                {row.lane}
              </td>
              <td className="h-11 border-t border-gray-100 px-4 whitespace-nowrap text-gray-500 dark:border-gray-800 dark:text-gray-400">
                {row.carrier}
              </td>
              <td className="h-11 border-t border-gray-100 px-4 whitespace-nowrap text-gray-700 tabular-nums dark:border-gray-800 dark:text-gray-300">
                {row.cutoff}
              </td>
              <td className="h-11 border-t border-gray-100 px-4 dark:border-gray-800">
                <Chip tone={row.tone}>{row.status}</Chip>
              </td>
              <td className="h-11 border-t border-gray-100 px-4 dark:border-gray-800">
                <Avatar initials={row.owner} />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td
              colSpan={6}
              className="border-t border-gray-200 px-4 py-2.5 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400"
            >
              6 of 31 shipments at risk · sorted by cutoff
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function OverviewView() {
  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center dark:border-amber-500/20 dark:bg-amber-500/10">
        <Icon name="alert" className="size-5 text-amber-600 dark:text-amber-400" />
        <p className="flex-1 text-sm text-amber-900 dark:text-amber-200">
          <span className="font-medium">31 orders blocked at East hub.</span> Barcode holds put the
          2:30 PM outbound cutoff at risk.
        </p>
        <button
          type="button"
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-lg px-2.5 text-sm font-medium text-amber-900 hover:bg-amber-100 sm:self-auto dark:text-amber-200 dark:hover:bg-amber-500/15 ${focusRing}`}
        >
          Review exceptions
          <Icon name="arrow" className="size-3.5" />
        </button>
      </div>

      <StatStrip
        stats={[
          {
            label: 'Orders routed',
            value: '12,480',
            delta: '+6.2% vs yesterday',
            tone: 'success',
            trend: [62, 70, 66, 74, 79, 77, 86],
          },
          {
            label: 'On-time fulfillment',
            value: '97.4%',
            delta: '+0.8 pts',
            tone: 'success',
            trend: [93, 94, 95, 94, 96, 97, 97],
          },
          {
            label: 'Late departures',
            value: '14',
            delta: '−9 vs target',
            tone: 'success',
            trend: [30, 26, 24, 21, 19, 16, 14],
          },
          {
            label: 'Open exceptions',
            value: '74',
            delta: '+12 since 8 AM',
            tone: 'danger',
            trend: [48, 52, 55, 61, 64, 70, 74],
          },
        ]}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Outbound by hour"
          meta="8,280 shipped · plan 8,480 by 11 AM"
          className="xl:col-span-2"
        >
          <OutboundChart />
        </Panel>
        <Panel
          title="Hub progress to cutoff"
          meta="Shipped vs plan, all hubs"
          className="flex flex-col"
        >
          <ul className="flex-1 divide-y divide-gray-100 dark:divide-gray-800">
            {hubs.map((hub) => {
              const percent = Math.round((hub.done / hub.plan) * 100)
              return (
                <li key={hub.name} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-gray-950 dark:text-white">{hub.name}</span>
                    {hub.tone === 'warning' ? <Chip tone="warning">Behind plan</Chip> : null}
                    <span className="ml-auto text-gray-500 tabular-nums dark:text-gray-400">
                      {hub.done.toLocaleString('en-US')} / {hub.plan.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className={`h-full rounded-full ${hub.tone === 'warning' ? 'bg-amber-500' : 'bg-blue-600 dark:bg-blue-500'}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm dark:border-gray-800">
            <span className="text-gray-500 dark:text-gray-400">All hubs</span>
            <span className="font-medium text-gray-950 tabular-nums dark:text-white">
              10,480 / 15,130 · 69%
            </span>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Shipments at risk"
          meta="Cutoff today"
          className="xl:col-span-2"
          actions={
            <a
              href="#exceptions"
              className={`rounded-md text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 ${focusRing}`}
            >
              View all 31
            </a>
          }
        >
          <ShipmentTable />
        </Panel>
        <Panel title="Exception mix" meta="74 open cases">
          <BarList rows={exceptionMix} />
        </Panel>
      </div>
    </div>
  )
}

function NetworkView() {
  return (
    <div className="grid gap-4">
      <StatStrip
        stats={[
          { label: 'Loads in transit', value: '864', delta: '+38 since 6 AM', tone: 'neutral' },
          { label: 'Late loads', value: '22', delta: '12 on returns lane', tone: 'warning' },
          { label: 'Avg dwell', value: '41 min', delta: '−6 min vs last week', tone: 'success' },
          { label: 'Active carriers', value: '17', delta: '2 on reserve', tone: 'neutral' },
        ]}
      />
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="On-time loads by lane" meta="Rolling 4 hours" className="xl:col-span-2">
          <BarList
            unit="%"
            rows={[
              { label: 'West express', value: 95, note: 'Reno, Sacramento, Portland' },
              {
                label: 'East corridor',
                value: 91,
                note: 'Newark to Boston, Hartford, Philadelphia',
              },
              { label: 'Midwest relay', value: 86, note: 'Columbus, Detroit, Chicago' },
              { label: 'South parcel', value: 79, note: 'Atlanta, Charlotte, Nashville' },
              {
                label: 'Returns reverse',
                value: 62,
                note: '12 loads waiting on carrier scans',
                tone: 'warning',
              },
            ]}
          />
        </Panel>
        <Panel title="Dock queues" meta="Waiting right now">
          <ListRows
            rows={[
              {
                title: 'Dock 3 releases',
                detail: '41 shipments waiting for carrier assignment',
                meta: '10:20',
                status: 'Queued',
                tone: 'warning',
              },
              {
                title: 'East cross-dock',
                detail: '19 shipments blocked on exception review',
                meta: '11:00',
                status: 'Blocked',
                tone: 'danger',
              },
              {
                title: 'Returns intake',
                detail: '27 units waiting for barcode remediation',
                meta: '11:30',
                status: 'Queued',
                tone: 'warning',
              },
            ]}
          />
        </Panel>
      </div>
    </div>
  )
}

function CapacityView() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Staffing coverage" meta="Against shift plan">
        <BarList
          unit="%"
          rows={[
            { label: 'Central dock labor', value: 94 },
            { label: 'Carrier dispatch desk', value: 88 },
            {
              label: 'East hub pick team',
              value: 82,
              note: '6 pickers short until 11:30',
              tone: 'warning',
            },
            { label: 'Returns audit', value: 76, note: 'Needs one backup auditor', tone: 'danger' },
          ]}
        />
      </Panel>
      <Panel title="Dock utilization" meta="Doors in use">
        <BarList
          unit="%"
          rows={[
            { label: 'Dock C', value: 91, note: 'Over the 85% comfort line', tone: 'warning' },
            { label: 'Dock A', value: 78 },
            { label: 'Dock B', value: 64 },
            { label: 'Dock D', value: 56 },
          ]}
        />
      </Panel>
      <Panel title="Reserve" meta="Available to deploy" className="xl:col-span-2">
        <ListRows
          rows={[
            {
              title: 'Overflow carrier capacity',
              detail: 'Can absorb east hub variance through 4 PM',
              meta: '11 lanes',
            },
            {
              title: 'Flexible labor pool',
              detail: 'Deploy to exception clearing if aging worsens',
              meta: '18 staff-hours',
            },
            {
              title: 'Returns specialist backup',
              detail: 'Use only if the barcode queue passes 40 units',
              meta: '2 on call',
            },
          ]}
        />
      </Panel>
    </div>
  )
}

function ExceptionsView() {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Panel title="Clear first" meta="Ranked by orders at risk" className="xl:col-span-2">
        <ListRows
          rows={[
            {
              title: 'East hub barcode mismatch',
              detail: '31 blocked orders · aging 2h 10m',
              owner: 'PK',
              status: 'Critical',
              tone: 'danger',
              meta: '82%',
            },
            {
              title: 'Carrier pickup overbooked',
              detail: '14 shipments at risk on Ridgeway Freight',
              owner: 'MR',
              status: 'High',
              tone: 'warning',
              meta: '56%',
            },
            {
              title: 'Returns queue growth',
              detail: '8 staff-hours behind plan',
              owner: 'JL',
              status: 'High',
              tone: 'warning',
              meta: '48%',
            },
            {
              title: 'Inventory routing mismatch',
              detail: '9 cases across Columbus and Newark',
              owner: 'AT',
              status: 'Medium',
              tone: 'neutral',
              meta: '41%',
            },
          ]}
        />
      </Panel>
      <Panel title="Root causes" meta="74 active cases">
        <BarList rows={exceptionMix} />
      </Panel>
    </div>
  )
}

function IncidentsView() {
  return (
    <div className="grid gap-4">
      <StatStrip
        stats={[
          { label: 'Open', value: '2', delta: '1 critical', tone: 'danger' },
          { label: 'Watching', value: '3', delta: 'No change', tone: 'neutral' },
          { label: 'Time to respond', value: '41m', delta: 'SLA 60m', tone: 'success' },
          { label: 'Handoff in', value: '48m', delta: '2:00 PM', tone: 'neutral' },
        ]}
      />
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Current escalations" className="xl:col-span-2">
          <ListRows
            rows={[
              {
                title: 'Priority lane congestion',
                detail: 'Carrier ETA instability across 2 east routes',
                owner: 'AR',
                status: 'Critical',
                tone: 'danger',
                meta: 'now',
              },
              {
                title: 'API sync retry loop',
                detail: 'Three warehouse updates waiting to settle',
                owner: 'MO',
                status: 'Open',
                tone: 'warning',
                meta: '15 min',
              },
              {
                title: 'East hub staging overflow',
                detail: 'Dock compression building ahead of cutoff prep',
                owner: 'PK',
                status: 'Watching',
                tone: 'neutral',
                meta: '30 min',
              },
            ]}
          />
        </Panel>
        <Panel title="Handoff notes" meta="For the PM shift">
          <ListRows
            rows={[
              {
                title: 'Staffing check',
                detail: 'Confirm east hub staffing before the final outbound push.',
              },
              {
                title: 'Remediation watch',
                detail: 'Track barcode remediation throughput after lunch.',
              },
              {
                title: 'Carrier backup',
                detail: 'Re-check reserve allocation if delays pass 45 minutes.',
              },
            ]}
          />
        </Panel>
      </div>
    </div>
  )
}

/**
 * Copy-and-own Tailwind component. Add application-specific state and event handlers where needed.
 */
export function OpsDashboardWorkspace({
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
}: OpsDashboardWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')

  const active = useMemo(() => tabs.find((tab) => tab.id === activeTab) ?? tabs[0], [activeTab])

  const defaultContent = (
    <>
      <section className="flex min-h-[calc(100dvh-4rem)] bg-white dark:bg-gray-950">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-gray-200 bg-gray-50 lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] dark:border-gray-800 dark:bg-gray-900">
          <div className="flex h-14 items-center gap-2.5 border-b border-gray-200 px-4 dark:border-gray-800">
            <span className="grid size-7 place-items-center rounded-lg bg-gray-950 text-xs font-semibold text-white dark:bg-white dark:text-gray-950">
              N
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-gray-950 dark:text-white">
                Northstar Logistics
              </p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">Ops Console</p>
            </div>
          </div>

          <nav aria-label="Workspace navigation" className="flex-1 space-y-6 overflow-y-auto p-3">
            <div className="space-y-0.5">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors ${focusRing} ${
                      isActive
                        ? 'bg-white font-medium text-gray-950 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:text-white dark:ring-gray-700'
                        : 'text-gray-600 hover:bg-gray-200/60 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      name={tab.icon}
                      className={`size-4 ${isActive ? 'text-blue-600 dark:text-blue-400' : ''}`}
                    />
                    {tab.label}
                    {tab.count ? (
                      <span className="ml-auto text-xs text-gray-400 tabular-nums dark:text-gray-500">
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            <div>
              <p className="px-2 text-xs font-medium text-gray-400 dark:text-gray-500">Hubs</p>
              <ul className="mt-1.5 space-y-0.5">
                {hubs.map((hub) => (
                  <li
                    key={hub.name}
                    className="flex h-8 items-center gap-2.5 px-2 text-sm text-gray-600 dark:text-gray-400"
                  >
                    <span
                      className={`size-1.5 rounded-full ${hub.tone === 'warning' ? 'bg-amber-500' : hub.tone === 'success' ? 'bg-emerald-500' : 'bg-gray-400'}`}
                    />
                    {hub.name}
                    <span className="ml-auto text-xs text-gray-400 tabular-nums dark:text-gray-500">
                      {Math.round((hub.done / hub.plan) * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="border-t border-gray-200 p-4 dark:border-gray-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-gray-950 dark:text-white">AM shift</span>
              <span className="text-gray-500 dark:text-gray-400">Handoff in 48 min</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
              <div className="h-full w-[88%] rounded-full bg-gray-950 dark:bg-white" />
            </div>
            <div className="mt-4 flex items-center gap-2.5">
              <Avatar initials="DW" />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium text-gray-950 dark:text-white">
                  Dana Whitfield
                </p>
                <p className="truncate text-xs text-gray-500 dark:text-gray-400">Shift lead</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-16 z-30 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90">
            <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
              <span className="grid size-7 place-items-center rounded-lg bg-gray-950 text-xs font-semibold text-white lg:hidden dark:bg-white dark:text-gray-950">
                N
              </span>
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
                <span className="hidden text-gray-500 sm:inline dark:text-gray-400">Northstar</span>
                <span
                  aria-hidden="true"
                  className="hidden text-gray-300 sm:inline dark:text-gray-600"
                >
                  /
                </span>
                <span className="truncate font-medium text-gray-950 dark:text-white">
                  {active.label}
                </span>
              </nav>
              <span className="hidden items-center gap-1.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700 sm:inline-flex dark:bg-emerald-500/10 dark:text-emerald-400">
                <span className="size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none" />
                Live · 10:42 AM
              </span>
              <label className="relative ml-auto hidden w-64 md:block">
                <span className="sr-only">Search shipments</span>
                <Icon
                  name="search"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="search"
                  placeholder="Search shipments, lanes…"
                  className="h-8 w-full rounded-lg border border-gray-200 bg-white pr-12 pl-8 text-sm text-gray-950 placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500 dark:focus:border-blue-500"
                />
                <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-gray-200 px-1 font-sans text-[11px] text-gray-400 dark:border-gray-700">
                  ⌘K
                </kbd>
              </label>
              <span className="ml-auto md:ml-0">
                <Avatar initials="DW" />
              </span>
            </div>
            <nav
              aria-label="Workspace navigation"
              className="flex gap-1 overflow-x-auto px-4 pb-2 sm:px-6 lg:hidden"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm transition-colors ${focusRing} ${
                      isActive
                        ? 'bg-gray-100 font-medium text-gray-950 dark:bg-gray-800 dark:text-white'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                    {tab.count ? (
                      <span className="text-xs text-gray-400 tabular-nums dark:text-gray-500">
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-gray-950 dark:text-white">
                  {active.title}
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
                  {active.summary}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-950 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 ${focusRing}`}
                >
                  <Icon name="download" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('incidents')}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400 ${focusRing}`}
                >
                  Open incident room
                </button>
              </div>
            </div>

            <div className="mt-6">
              {activeTab === 'overview' && <OverviewView />}
              {activeTab === 'network' && <NetworkView />}
              {activeTab === 'capacity' && <CapacityView />}
              {activeTab === 'exceptions' && <ExceptionsView />}
              {activeTab === 'incidents' && <IncidentsView />}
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
