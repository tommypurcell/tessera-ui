'use client'

import { useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'

import { BillingPrice, BillingToggle } from '../../billing-toggle/tsx/BillingToggleVariant1'
import {
  BillingPrice as BillingPriceDark,
  BillingToggle as BillingToggleDark,
} from '../../billing-toggle/tsx/BillingToggleVariant1Dark'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type CrmWorkspaceProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

type View = 'pipeline' | 'contacts' | 'billing'
type StageId = 'qualified' | 'demo' | 'proposal' | 'negotiation' | 'won'
type Tone = 'neutral' | 'blue' | 'amber' | 'orange' | 'green' | 'red'
type IconName =
  | 'columns'
  | 'users'
  | 'card'
  | 'search'
  | 'bell'
  | 'plus'
  | 'chevron'
  | 'funnel'
  | 'download'
  | 'mail'
  | 'phone'
  | 'calendar'
  | 'arrow'
  | 'note'
  | 'star'
  | 'check'

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-500'
const BTN_PRIMARY = `inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400 ${FOCUS}`
const BTN_SECONDARY = `inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-950 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white ${FOCUS}`
const PANEL = 'rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
const PANEL_HEADER =
  'flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-3 dark:border-gray-800'

const iconPaths: Record<IconName, string> = {
  columns:
    'M9 4.5v15m6-15v15M4.5 19.5h15a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5h-15A1.5 1.5 0 0 0 3 6v12a1.5 1.5 0 0 0 1.5 1.5Z',
  users:
    'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z',
  card: 'M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z',
  search: 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z',
  bell: 'M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0',
  plus: 'M12 4.5v15m7.5-7.5h-15',
  chevron: 'm19.5 8.25-7.5 7.5-7.5-7.5',
  funnel:
    'M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z',
  download:
    'M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3',
  mail: 'M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75',
  phone:
    'M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z',
  calendar:
    'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5',
  arrow: 'M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3',
  note: 'm16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10',
  star: 'M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z',
  check: 'm4.5 12.75 6 6 9-13.5',
}

function Icon({ name, className = 'size-4' }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={`shrink-0 ${className}`}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={iconPaths[name]} />
    </svg>
  )
}

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  orange: 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400',
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  red: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
}

const dotClasses: Record<Tone, string> = {
  neutral: 'bg-gray-400',
  blue: 'bg-blue-500',
  amber: 'bg-amber-500',
  orange: 'bg-orange-500',
  green: 'bg-emerald-500',
  red: 'bg-red-500',
}

function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClasses[tone]}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dotClasses[tone]}`} />
      {children}
    </span>
  )
}

type Person = { name: string; initials: string }

const people: Record<'maya' | 'daniel' | 'ana' | 'sam', Person> = {
  maya: { name: 'Jordan Ellis', initials: 'JE' },
  daniel: { name: 'Daniel Kim', initials: 'DK' },
  ana: { name: 'Ana Reyes', initials: 'AR' },
  sam: { name: 'Sam Lindqvist', initials: 'SL' },
}

function Avatar({ initials, size = 'size-6' }: { initials: string; size?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${size} shrink-0 items-center justify-center rounded-full bg-gray-200 text-[10px] font-medium text-gray-700 ring-1 ring-black/5 dark:bg-gray-700 dark:text-gray-200 dark:ring-white/10`}
    >
      {initials}
    </span>
  )
}

function CompanyMark({ name }: { name: string }) {
  const letters = name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-[10px] font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
    >
      {letters}
    </span>
  )
}

const usd = (value: number) => `$${value.toLocaleString('en-US')}`

const stages: Array<{ id: StageId; label: string; tone: Tone }> = [
  { id: 'qualified', label: 'Qualified', tone: 'neutral' },
  { id: 'demo', label: 'Demo', tone: 'blue' },
  { id: 'proposal', label: 'Proposal', tone: 'amber' },
  { id: 'negotiation', label: 'Negotiation', tone: 'orange' },
  { id: 'won', label: 'Closed won', tone: 'green' },
]

const stageById = Object.fromEntries(stages.map((stage) => [stage.id, stage])) as Record<
  StageId,
  (typeof stages)[number]
>

const deals: Array<{
  company: string
  title: string
  value: number
  close: string
  owner: Person
  stage: StageId
}> = [
  {
    company: 'Kestrel Health',
    title: 'Clinic rollout, 40 seats',
    value: 48000,
    close: 'Jan 30',
    owner: people.maya,
    stage: 'qualified',
  },
  {
    company: 'Fernway Outdoor',
    title: 'Wholesale portal',
    value: 22500,
    close: 'Feb 12',
    owner: people.daniel,
    stage: 'qualified',
  },
  {
    company: 'Larkspur Dental',
    title: 'Front-desk seats',
    value: 9800,
    close: 'Feb 20',
    owner: people.ana,
    stage: 'qualified',
  },
  {
    company: 'Brightline Studio',
    title: 'Agency plan',
    value: 31200,
    close: 'Jan 22',
    owner: people.sam,
    stage: 'demo',
  },
  {
    company: 'Cobalt Mobility',
    title: 'Fleet dispatch pilot',
    value: 64000,
    close: 'Feb 3',
    owner: people.maya,
    stage: 'demo',
  },
  {
    company: 'Northwind Freight',
    title: 'Ops seats expansion',
    value: 86400,
    close: 'Jan 15',
    owner: people.daniel,
    stage: 'proposal',
  },
  {
    company: 'Tidewater Labs',
    title: 'Renewal + SSO',
    value: 41000,
    close: 'Jan 18',
    owner: people.ana,
    stage: 'proposal',
  },
  {
    company: 'Quill & Co',
    title: 'Editorial team',
    value: 18600,
    close: 'Jan 27',
    owner: people.sam,
    stage: 'proposal',
  },
  {
    company: 'Parcel & Pine',
    title: 'Enterprise, 3-year',
    value: 124000,
    close: 'Jan 9',
    owner: people.maya,
    stage: 'negotiation',
  },
  {
    company: 'Halden Logistics',
    title: 'EU region add-on',
    value: 57500,
    close: 'Jan 12',
    owner: people.daniel,
    stage: 'negotiation',
  },
  {
    company: 'Meridian Bank',
    title: 'Pilot to production',
    value: 96000,
    close: 'Dec 19',
    owner: people.ana,
    stage: 'won',
  },
  {
    company: 'Orchard Rx',
    title: 'Pharmacy network',
    value: 38400,
    close: 'Dec 17',
    owner: people.sam,
    stage: 'won',
  },
]

const activity: Array<{ icon: IconName; who: Person; text: ReactNode; time: string }> = [
  {
    icon: 'arrow',
    who: people.maya,
    text: (
      <>
        moved <b className="font-medium text-gray-950 dark:text-white">Parcel &amp; Pine</b> to
        Negotiation
      </>
    ),
    time: '12 min ago',
  },
  {
    icon: 'mail',
    who: people.daniel,
    text: (
      <>
        sent the revised proposal to{' '}
        <b className="font-medium text-gray-950 dark:text-white">Northwind Freight</b>
      </>
    ),
    time: '48 min ago',
  },
  {
    icon: 'phone',
    who: people.ana,
    text: (
      <>
        logged a 25 min call with Priya Nair at{' '}
        <b className="font-medium text-gray-950 dark:text-white">Tidewater Labs</b>
      </>
    ),
    time: '2h ago',
  },
  {
    icon: 'calendar',
    who: people.sam,
    text: (
      <>
        booked a demo with{' '}
        <b className="font-medium text-gray-950 dark:text-white">Brightline Studio</b> for Jan 6
      </>
    ),
    time: '3h ago',
  },
  {
    icon: 'check',
    who: people.ana,
    text: (
      <>
        closed <b className="font-medium text-gray-950 dark:text-white">Meridian Bank</b> for
        $96,000
      </>
    ),
    time: 'Yesterday',
  },
  {
    icon: 'note',
    who: people.maya,
    text: (
      <>
        added a note on <b className="font-medium text-gray-950 dark:text-white">Cobalt Mobility</b>
        : &ldquo;Needs SOC 2 report before pilot&rdquo;
      </>
    ),
    time: 'Yesterday',
  },
]

const initialTasks: Array<{
  id: number
  title: string
  account: string
  due: string
  tone: Tone
  done: boolean
}> = [
  {
    id: 1,
    title: 'Send redlines back to legal',
    account: 'Parcel & Pine',
    due: 'Overdue',
    tone: 'red',
    done: false,
  },
  {
    id: 2,
    title: 'Confirm EU data residency terms',
    account: 'Halden Logistics',
    due: 'Today',
    tone: 'amber',
    done: false,
  },
  {
    id: 3,
    title: 'Share SOC 2 report',
    account: 'Cobalt Mobility',
    due: 'Today',
    tone: 'amber',
    done: false,
  },
  {
    id: 4,
    title: 'Pricing call with procurement',
    account: 'Northwind Freight',
    due: 'Dec 29',
    tone: 'neutral',
    done: false,
  },
  {
    id: 5,
    title: 'Kickoff deck for onboarding',
    account: 'Meridian Bank',
    due: 'Dec 30',
    tone: 'neutral',
    done: true,
  },
]

const contacts: Array<{
  name: string
  email: string
  company: string
  role: string
  stage: StageId
  value: number
  owner: Person
  lastTouch: string
  hot?: boolean
}> = [
  {
    name: 'Priya Nair',
    email: 'priya@tidewaterlabs.com',
    company: 'Tidewater Labs',
    role: 'VP Engineering',
    stage: 'proposal',
    value: 41000,
    owner: people.ana,
    lastTouch: '2h ago',
    hot: true,
  },
  {
    name: 'Marcus Webb',
    email: 'marcus.webb@parcelpine.com',
    company: 'Parcel & Pine',
    role: 'COO',
    stage: 'negotiation',
    value: 124000,
    owner: people.maya,
    lastTouch: '12 min ago',
    hot: true,
  },
  {
    name: 'Elena Varga',
    email: 'elena@northwindfreight.com',
    company: 'Northwind Freight',
    role: 'Head of Operations',
    stage: 'proposal',
    value: 86400,
    owner: people.daniel,
    lastTouch: '48 min ago',
    hot: true,
  },
  {
    name: 'Tom Ashby',
    email: 'tom@kestrelhealth.org',
    company: 'Kestrel Health',
    role: 'IT Director',
    stage: 'qualified',
    value: 48000,
    owner: people.maya,
    lastTouch: 'Yesterday',
  },
  {
    name: 'Grace Liu',
    email: 'grace@brightline.studio',
    company: 'Brightline Studio',
    role: 'Founder',
    stage: 'demo',
    value: 31200,
    owner: people.sam,
    lastTouch: '3h ago',
  },
  {
    name: 'Rafael Ortiz',
    email: 'rortiz@cobaltmobility.io',
    company: 'Cobalt Mobility',
    role: 'Fleet Manager',
    stage: 'demo',
    value: 64000,
    owner: people.maya,
    lastTouch: 'Yesterday',
    hot: true,
  },
  {
    name: 'Hannah Becker',
    email: 'h.becker@halden.eu',
    company: 'Halden Logistics',
    role: 'Procurement Lead',
    stage: 'negotiation',
    value: 57500,
    owner: people.daniel,
    lastTouch: 'Dec 21',
  },
  {
    name: 'Oliver Grant',
    email: 'oliver@quillandco.com',
    company: 'Quill & Co',
    role: 'Managing Editor',
    stage: 'proposal',
    value: 18600,
    owner: people.sam,
    lastTouch: 'Dec 20',
  },
  {
    name: 'Sofia Marin',
    email: 'sofia@meridianbank.com',
    company: 'Meridian Bank',
    role: 'CIO',
    stage: 'won',
    value: 96000,
    owner: people.ana,
    lastTouch: 'Dec 19',
  },
  {
    name: 'Jonah Pierce',
    email: 'jonah@fernway.co',
    company: 'Fernway Outdoor',
    role: 'eCommerce Lead',
    stage: 'qualified',
    value: 22500,
    owner: people.daniel,
    lastTouch: 'Dec 18',
  },
  {
    name: 'Amara Diallo',
    email: 'amara@orchardrx.com',
    company: 'Orchard Rx',
    role: 'Director of Pharmacy',
    stage: 'won',
    value: 38400,
    owner: people.sam,
    lastTouch: 'Dec 17',
  },
  {
    name: 'Lucas Brandt',
    email: 'lucas@larkspurdental.com',
    company: 'Larkspur Dental',
    role: 'Practice Manager',
    stage: 'qualified',
    value: 9800,
    owner: people.ana,
    lastTouch: 'Dec 15',
  },
  {
    name: 'Noor Haddad',
    email: 'noor@kestrelhealth.org',
    company: 'Kestrel Health',
    role: 'CFO',
    stage: 'qualified',
    value: 0,
    owner: people.maya,
    lastTouch: 'Dec 14',
  },
  {
    name: 'Ben Okoro',
    email: 'ben@parcelpine.com',
    company: 'Parcel & Pine',
    role: 'Security Engineer',
    stage: 'negotiation',
    value: 0,
    owner: people.maya,
    lastTouch: 'Dec 12',
  },
]

const invoices: Array<{
  id: string
  date: string
  period: string
  amount: number
  status: 'Paid' | 'Upcoming'
}> = [
  {
    id: 'Upcoming',
    date: 'Jan 1, 2027',
    period: 'Jan 2027 · 18 seats',
    amount: 882,
    status: 'Upcoming',
  },
  {
    id: 'HRB-2026-012',
    date: 'Dec 1, 2026',
    period: 'Dec 2026 · 18 seats',
    amount: 882,
    status: 'Paid',
  },
  {
    id: 'HRB-2026-011',
    date: 'Nov 1, 2026',
    period: 'Nov 2026 · 16 seats',
    amount: 784,
    status: 'Paid',
  },
  {
    id: 'HRB-2026-010',
    date: 'Oct 1, 2026',
    period: 'Oct 2026 · 16 seats',
    amount: 784,
    status: 'Paid',
  },
  {
    id: 'HRB-2026-009',
    date: 'Sep 1, 2026',
    period: 'Sep 2026 · 14 seats',
    amount: 686,
    status: 'Paid',
  },
  {
    id: 'HRB-2026-008',
    date: 'Aug 1, 2026',
    period: 'Aug 2026 · 12 seats',
    amount: 588,
    status: 'Paid',
  },
]

const plans: Array<{
  id: string
  name: string
  blurb: string
  monthly: number
  yearly: number
  features: string[]
}> = [
  {
    id: 'starter',
    name: 'Starter',
    blurb: 'For small teams tracking their first pipeline.',
    monthly: 19,
    yearly: 15,
    features: ['1 pipeline', 'Contacts and companies', 'Email logging'],
  },
  {
    id: 'growth',
    name: 'Growth',
    blurb: 'For sales teams running a weekly forecast.',
    monthly: 49,
    yearly: 39,
    features: ['Unlimited pipelines', 'Forecasts and win rates', 'Sequences and tasks'],
  },
  {
    id: 'scale',
    name: 'Scale',
    blurb: 'For revenue orgs with territories and SSO.',
    monthly: 99,
    yearly: 79,
    features: ['Territories and roles', 'SAML SSO and audit log', 'Dedicated success manager'],
  },
]

const billingOptions = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly', badge: 'Save 20%' },
]

function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-gray-950 dark:text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
      </div>
      {action}
    </div>
  )
}

function PipelineView() {
  const [tasks, setTasks] = useState(initialTasks)
  const open = deals.filter((deal) => deal.stage !== 'won')
  const openTotal = open.reduce((sum, deal) => sum + deal.value, 0)
  const stats = [
    {
      label: 'Open pipeline',
      value: usd(openTotal),
      delta: '+12.4%',
      note: 'vs. last month',
      good: true,
    },
    {
      label: 'Weighted forecast',
      value: '$211,400',
      delta: '+8.1%',
      note: 'Q1 commit $180K',
      good: true,
    },
    { label: 'Win rate', value: '31%', delta: '+4 pts', note: 'last 90 days', good: true },
    {
      label: 'Avg. sales cycle',
      value: '38 days',
      delta: '-3 days',
      note: 'last 90 days',
      good: true,
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="Pipeline"
        description={`${open.length} open deals · Q1 FY27 · All owners`}
        action={
          <div className="flex gap-2">
            <button type="button" className={BTN_SECONDARY}>
              <Icon name="funnel" className="size-4 text-gray-400" />
              Filter
            </button>
            <button type="button" className={BTN_PRIMARY}>
              <Icon name="plus" />
              New deal
            </button>
          </div>
        }
      />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 lg:grid-cols-4 dark:border-gray-800 dark:bg-gray-800">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-4 sm:p-5 dark:bg-gray-900">
            <dt className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</dt>
            <dd className="mt-2 text-2xl font-semibold tracking-tight text-gray-950 tabular-nums dark:text-white">
              {stat.value}
            </dd>
            <dd className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
              <span className="font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                {stat.delta}
              </span>
              <span>{stat.note}</span>
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="board-title">
        <div className="flex items-center justify-between gap-4">
          <h2 id="board-title" className="text-sm font-medium text-gray-950 dark:text-white">
            Deals by stage
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Sorted by close date</p>
        </div>
        <div className="relative -mx-4 mt-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <div className="flex gap-3 xl:grid xl:grid-cols-5">
            {stages.map((stage) => {
              const stageDeals = deals.filter((deal) => deal.stage === stage.id)
              const total = stageDeals.reduce((sum, deal) => sum + deal.value, 0)
              return (
                <div
                  key={stage.id}
                  className="flex w-64 shrink-0 flex-col rounded-xl bg-gray-100/80 p-2 xl:w-auto dark:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between gap-2 px-1.5 py-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`size-2 rounded-full ${dotClasses[stage.tone]}`}
                      />
                      <h3 className="truncate text-sm font-medium text-gray-950 dark:text-white">
                        {stage.label}
                      </h3>
                      <span className="text-xs text-gray-400 tabular-nums dark:text-gray-500">
                        {stageDeals.length}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-gray-600 tabular-nums dark:text-gray-400">
                      {usd(total)}
                    </span>
                  </div>
                  <ul className="mt-1 space-y-2">
                    {stageDeals.map((deal) => (
                      <li key={deal.company}>
                        <a
                          href="#"
                          onClick={(event) => event.preventDefault()}
                          className={`block rounded-lg border border-gray-200 bg-white p-3 shadow-xs transition-colors hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700 ${FOCUS}`}
                        >
                          <div className="flex items-center gap-2">
                            <CompanyMark name={deal.company} />
                            <span className="truncate text-sm font-medium text-gray-950 dark:text-white">
                              {deal.company}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-sm text-gray-500 dark:text-gray-400">
                            {deal.title}
                          </p>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-gray-950 tabular-nums dark:text-white">
                              {usd(deal.value)}
                            </span>
                            <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                              {deal.close}
                              <Avatar initials={deal.owner.initials} size="size-5" />
                              <span className="sr-only">Owner {deal.owner.name}</span>
                            </span>
                          </div>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section aria-labelledby="activity-title" className={`${PANEL} lg:col-span-3`}>
          <div className={PANEL_HEADER}>
            <h2 id="activity-title" className="text-sm font-medium text-gray-950 dark:text-white">
              Recent activity
            </h2>
            <a
              href="#"
              onClick={(event) => event.preventDefault()}
              className={`rounded text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 ${FOCUS}`}
            >
              View all
            </a>
          </div>
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {activity.map((item, index) => (
              <li key={index} className="flex gap-3 px-4 py-3">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  <Icon name={item.icon} className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium text-gray-950 dark:text-white">
                      {item.who.name}
                    </span>{' '}
                    {item.text}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-500">{item.time}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="tasks-title" className={`${PANEL} lg:col-span-2`}>
          <div className={PANEL_HEADER}>
            <h2 id="tasks-title" className="text-sm font-medium text-gray-950 dark:text-white">
              Tasks due
            </h2>
            <span className="text-sm text-gray-500 tabular-nums dark:text-gray-400">
              {tasks.filter((task) => !task.done).length} open
            </span>
          </div>
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {tasks.map((task) => (
              <li key={task.id}>
                <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() =>
                      setTasks((current) =>
                        current.map((item) =>
                          item.id === task.id ? { ...item, done: !item.done } : item,
                        ),
                      )
                    }
                    className="mt-0.5 size-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600 dark:border-gray-600 dark:bg-gray-900 dark:checked:bg-blue-500"
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-sm ${task.done ? 'text-gray-400 line-through dark:text-gray-500' : 'text-gray-950 dark:text-white'}`}
                    >
                      {task.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                      {task.account}
                    </span>
                  </span>
                  {task.done ? (
                    <Chip tone="green">Done</Chip>
                  ) : (
                    <Chip tone={task.tone}>{task.due}</Chip>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

type ContactTab = 'all' | 'mine' | 'hot'

function ContactsView({ query, setQuery }: { query: string; setQuery: (value: string) => void }) {
  const [tab, setTab] = useState<ContactTab>('all')
  const tabs: Array<{ id: ContactTab; label: string; rows: typeof contacts }> = [
    { id: 'all', label: 'All contacts', rows: contacts },
    {
      id: 'mine',
      label: 'My contacts',
      rows: contacts.filter((contact) => contact.owner === people.maya),
    },
    { id: 'hot', label: 'Hot', rows: contacts.filter((contact) => contact.hot) },
  ]
  const current = tabs.find((item) => item.id === tab) ?? tabs[0]!
  const needle = query.trim().toLowerCase()
  const rows = current.rows.filter(
    (contact) =>
      !needle ||
      contact.name.toLowerCase().includes(needle) ||
      contact.company.toLowerCase().includes(needle),
  )
  const total = rows.reduce((sum, contact) => sum + contact.value, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contacts"
        description="People at the accounts your team is working."
        action={
          <div className="flex gap-2">
            <button type="button" className={BTN_SECONDARY}>
              <Icon name="download" className="size-4 text-gray-400" />
              Export
            </button>
            <button type="button" className={BTN_PRIMARY}>
              <Icon name="plus" />
              Add contact
            </button>
          </div>
        }
      />

      <section className={PANEL} aria-label="Contacts table">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-4 pt-2 md:flex-row md:items-center md:justify-between md:pt-0 dark:border-gray-800">
          <div
            role="tablist"
            aria-label="Contact lists"
            className="-mb-px flex gap-5 overflow-x-auto"
          >
            {tabs.map((item) => {
              const selected = item.id === tab
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(item.id)}
                  className={`flex h-11 shrink-0 items-center gap-1.5 border-b-2 text-sm transition-colors ${FOCUS} ${
                    selected
                      ? 'border-gray-950 font-medium text-gray-950 dark:border-white dark:text-white'
                      : 'border-transparent text-gray-500 hover:text-gray-950 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  <span
                    className={`text-xs tabular-nums ${selected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}
                  >
                    {item.rows.length}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="flex gap-2 pb-3 md:py-2">
            <label className="relative flex-1 md:w-60 md:flex-none">
              <span className="sr-only">Search contacts</span>
              <Icon
                name="search"
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name or company"
                className="h-9 w-full rounded-lg border border-gray-200 bg-white pr-3 pl-8 text-sm text-gray-950 placeholder:text-gray-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 focus:outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:placeholder:text-gray-500 dark:focus:border-blue-500 dark:focus:ring-blue-500"
              />
            </label>
            <button type="button" className={BTN_SECONDARY}>
              <Icon name="funnel" className="size-4 text-gray-400" />
              <span className="hidden sm:inline">Stage</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm [&_td]:whitespace-nowrap">
            <thead className="bg-gray-50 dark:bg-gray-900/60">
              <tr>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Name
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Company
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Stage
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Open deal
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Owner
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Last touch
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((contact) => (
                <tr key={contact.email} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <td className="border-t border-gray-100 px-4 py-2.5 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                      <Avatar
                        initials={contact.name
                          .split(' ')
                          .map((part) => part[0])
                          .join('')}
                        size="size-8"
                      />
                      <div className="min-w-0">
                        <a
                          href="#"
                          onClick={(event) => event.preventDefault()}
                          className={`flex items-center gap-1.5 rounded font-medium text-gray-950 hover:underline dark:text-white ${FOCUS}`}
                        >
                          {contact.name}
                          {contact.hot ? (
                            <span title="Hot lead" className="text-amber-500">
                              <Icon name="star" className="size-3.5 fill-current" />
                              <span className="sr-only">Hot lead</span>
                            </span>
                          ) : null}
                        </a>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {contact.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="border-t border-gray-100 px-4 py-2.5 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                      <CompanyMark name={contact.company} />
                      <div className="min-w-0">
                        <p className="text-gray-950 dark:text-white">{contact.company}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{contact.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="border-t border-gray-100 px-4 py-2.5 dark:border-gray-800">
                    <Chip tone={stageById[contact.stage].tone}>
                      {stageById[contact.stage].label}
                    </Chip>
                  </td>
                  <td className="border-t border-gray-100 px-4 py-2.5 text-right text-gray-950 tabular-nums dark:border-gray-800 dark:text-white">
                    {contact.value ? (
                      usd(contact.value)
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500">—</span>
                    )}
                  </td>
                  <td className="border-t border-gray-100 px-4 py-2.5 dark:border-gray-800">
                    <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                      <Avatar initials={contact.owner.initials} />
                      {contact.owner.name}
                    </div>
                  </td>
                  <td className="border-t border-gray-100 px-4 py-2.5 whitespace-nowrap text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    {contact.lastTouch}
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="border-t border-gray-100 px-4 py-12 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400"
                  >
                    No contacts match &ldquo;{query}&rdquo;.{' '}
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className={`rounded font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 ${FOCUS}`}
                    >
                      Clear search
                    </button>
                  </td>
                </tr>
              ) : null}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 dark:bg-gray-900/60">
                <td
                  colSpan={3}
                  className="h-10 border-t border-gray-200 px-4 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400"
                >
                  {rows.length} contacts
                </td>
                <td className="h-10 border-t border-gray-200 px-4 text-right text-xs text-gray-500 tabular-nums dark:border-gray-800 dark:text-gray-400">
                  Sum{' '}
                  <span className="font-medium text-gray-950 dark:text-white">{usd(total)}</span>
                </td>
                <td colSpan={2} className="h-10 border-t border-gray-200 dark:border-gray-800" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  )
}

function BillingView() {
  const [period, setPeriod] = useState('monthly')
  const yearly = period === 'yearly'
  const seatsUsed = 18
  const seatsTotal = 25

  return (
    <div className="space-y-8">
      <PageHeader
        title="Billing"
        description="Manage your plan, seats, payment method, and invoices."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="plan-title" className={`${PANEL} p-5 lg:col-span-2`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Current plan</p>
              <h2
                id="plan-title"
                className="mt-1 flex items-baseline gap-2 text-lg font-semibold text-gray-950 dark:text-white"
              >
                Growth
                <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                  $49 per seat / month
                </span>
              </h2>
            </div>
            <Chip tone="green">Active</Chip>
          </div>
          <div className="mt-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-gray-950 dark:text-white">Seats</span>
              <span className="text-gray-500 tabular-nums dark:text-gray-400">
                {seatsUsed} of {seatsTotal} used
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Seats used"
              aria-valuemin={0}
              aria-valuemax={seatsTotal}
              aria-valuenow={seatsUsed}
              className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
            >
              <div
                className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                style={{ width: `${(seatsUsed / seatsTotal) * 100}%` }}
              />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4 dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Renews on{' '}
              <span className="font-medium text-gray-950 dark:text-white">Jan 1, 2027</span> for{' '}
              <span className="font-medium text-gray-950 tabular-nums dark:text-white">
                $882.00
              </span>
            </p>
            <div className="flex gap-2">
              <button type="button" className={BTN_SECONDARY}>
                Manage plan
              </button>
              <button type="button" className={BTN_PRIMARY}>
                Upgrade
              </button>
            </div>
          </div>
        </section>

        <section aria-labelledby="payment-title" className={`${PANEL} flex flex-col p-5`}>
          <h2 id="payment-title" className="text-sm text-gray-500 dark:text-gray-400">
            Payment method
          </h2>
          <div className="mt-3 flex items-center gap-3">
            <span className="inline-flex h-8 w-12 items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-[11px] font-bold tracking-wide text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
              VISA
            </span>
            <div>
              <p className="text-sm font-medium text-gray-950 dark:text-white">Visa ending 4242</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Expires 08/2028</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            Invoices go to <span className="text-gray-950 dark:text-white">finance@harbor.app</span>
          </p>
          <div className="mt-auto pt-4">
            <button type="button" className={`${BTN_SECONDARY} w-full justify-center`}>
              Update payment method
            </button>
          </div>
        </section>
      </div>

      <section aria-labelledby="plans-title">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="plans-title" className="text-sm font-medium text-gray-950 dark:text-white">
              Plans
            </h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
              Prices are per seat. Change plans any time.
            </p>
          </div>
          <div className="dark:hidden">
            <BillingToggle value={period} onValueChange={setPeriod} options={billingOptions} />
          </div>
          <div className="hidden dark:block">
            <BillingToggleDark value={period} onValueChange={setPeriod} options={billingOptions} />
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = plan.id === 'growth'
            const amount = yearly ? plan.yearly : plan.monthly
            const was = yearly ? plan.monthly : undefined
            const label = yearly ? 'per seat / mo, billed yearly' : 'per seat / month'
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-xl border bg-white p-5 dark:bg-gray-900 ${
                  isCurrent
                    ? 'border-blue-600 ring-1 ring-blue-600 dark:border-blue-500 dark:ring-blue-500'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-gray-950 dark:text-white">
                    {plan.name}
                  </h3>
                  {isCurrent ? <Chip tone="blue">Current plan</Chip> : null}
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{plan.blurb}</p>
                <div className="mt-5 dark:hidden">
                  <BillingPrice amount={amount} was={was} period={label} />
                </div>
                <div className="mt-5 hidden dark:block">
                  <BillingPriceDark amount={amount} was={was} period={label} />
                </div>
                <ul className="mt-5 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Icon name="check" className="size-4 text-blue-600 dark:text-blue-400" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-6">
                  {isCurrent ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-gray-100 text-sm font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                    >
                      Your plan
                    </button>
                  ) : (
                    <button type="button" className={`${BTN_SECONDARY} w-full justify-center`}>
                      {plan.id === 'scale' ? 'Switch to Scale' : 'Downgrade to Starter'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="invoices-title" className={PANEL}>
        <div className={PANEL_HEADER}>
          <h2 id="invoices-title" className="text-sm font-medium text-gray-950 dark:text-white">
            Invoice history
          </h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">Billed monthly in USD</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm [&_td]:whitespace-nowrap">
            <thead className="bg-gray-50 dark:bg-gray-900/60">
              <tr>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Invoice
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Date
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Period
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Amount
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="h-9 px-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  <span className="sr-only">Download</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <td className="h-11 border-t border-gray-100 px-4 font-medium text-gray-950 tabular-nums dark:border-gray-800 dark:text-white">
                    {invoice.id}
                  </td>
                  <td className="h-11 border-t border-gray-100 px-4 text-gray-600 dark:border-gray-800 dark:text-gray-400">
                    {invoice.date}
                  </td>
                  <td className="h-11 border-t border-gray-100 px-4 text-gray-600 dark:border-gray-800 dark:text-gray-400">
                    {invoice.period}
                  </td>
                  <td className="h-11 border-t border-gray-100 px-4 text-right text-gray-950 tabular-nums dark:border-gray-800 dark:text-white">
                    ${invoice.amount.toFixed(2)}
                  </td>
                  <td className="h-11 border-t border-gray-100 px-4 dark:border-gray-800">
                    <Chip tone={invoice.status === 'Paid' ? 'green' : 'neutral'}>
                      {invoice.status}
                    </Chip>
                  </td>
                  <td className="h-11 border-t border-gray-100 px-4 text-right dark:border-gray-800">
                    {invoice.status === 'Paid' ? (
                      <a
                        href="#"
                        onClick={(event) => event.preventDefault()}
                        className={`inline-flex items-center gap-1.5 rounded text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 ${FOCUS}`}
                      >
                        <Icon name="download" className="size-4" />
                        PDF
                        <span className="sr-only">for {invoice.id}</span>
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-gray-500">Not issued</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

const navItems: Array<{ id: View; label: string; icon: IconName; count: number }> = [
  {
    id: 'pipeline',
    label: 'Pipeline',
    icon: 'columns',
    count: deals.filter((deal) => deal.stage !== 'won').length,
  },
  { id: 'contacts', label: 'Contacts', icon: 'users', count: contacts.length },
]

const favorites = ['Parcel & Pine', 'Northwind Freight', 'Kestrel Health']

const viewLabels: Record<View, string> = {
  pipeline: 'Pipeline',
  contacts: 'Contacts',
  billing: 'Billing',
}

function navClass(active: boolean) {
  return `flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors ${FOCUS} ${
    active
      ? 'bg-white font-medium text-gray-950 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:text-white dark:ring-gray-700'
      : 'text-gray-600 hover:bg-gray-200/60 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
  }`
}

function CrmApp() {
  const [view, setView] = useState<View>('pipeline')
  const [query, setQuery] = useState('')

  const allNav = useMemo(
    () => [
      ...navItems,
      { id: 'billing' as View, label: 'Billing', icon: 'card' as IconName, count: 0 },
    ],
    [],
  )

  function go(next: View) {
    setView(next)
  }

  function openFavorite(company: string) {
    setQuery(company)
    setView('contacts')
  }

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] bg-white dark:bg-gray-950">
      <div className="hidden w-60 shrink-0 border-r border-gray-200 bg-gray-50 lg:block dark:border-gray-800 dark:bg-gray-900">
        <aside className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col">
          <div className="flex h-14 items-center gap-2.5 border-b border-gray-200 px-4 dark:border-gray-800">
            <span
              aria-hidden="true"
              className="inline-flex size-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white dark:bg-blue-500"
            >
              H
            </span>
            <span className="truncate text-sm font-semibold text-gray-950 dark:text-white">
              Harbor
            </span>
            <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">Sales</span>
          </div>
          <nav aria-label="CRM" className="flex-1 space-y-6 overflow-y-auto p-3">
            <ul className="space-y-0.5">
              {navItems.map((item) => {
                const active = view === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => go(item.id)}
                      className={navClass(active)}
                    >
                      <Icon
                        name={item.icon}
                        className={`size-4 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}
                      />
                      {item.label}
                      <span className="ml-auto text-xs text-gray-400 tabular-nums dark:text-gray-500">
                        {item.count}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div>
              <p className="px-2 text-xs font-medium text-gray-400 dark:text-gray-500">Favorites</p>
              <ul className="mt-1.5 space-y-0.5">
                {favorites.map((company) => (
                  <li key={company}>
                    <button
                      type="button"
                      onClick={() => openFavorite(company)}
                      className={navClass(false)}
                    >
                      <CompanyMark name={company} />
                      <span className="truncate">{company}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="px-2 text-xs font-medium text-gray-400 dark:text-gray-500">Settings</p>
              <ul className="mt-1.5 space-y-0.5">
                <li>
                  <button
                    type="button"
                    aria-current={view === 'billing' ? 'page' : undefined}
                    onClick={() => go('billing')}
                    className={navClass(view === 'billing')}
                  >
                    <Icon
                      name="card"
                      className={`size-4 ${view === 'billing' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}
                    />
                    Billing
                  </button>
                </li>
              </ul>
            </div>
          </nav>
          <div className="flex items-center gap-2.5 border-t border-gray-200 p-3 dark:border-gray-800">
            <Avatar initials="JE" size="size-8" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-950 dark:text-white">
                Jordan Ellis
              </p>
              <p className="truncate text-xs text-gray-500 dark:text-gray-400">jordan@harbor.app</p>
            </div>
          </div>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-16 z-30 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <span
              aria-hidden="true"
              className="inline-flex size-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white lg:hidden dark:bg-blue-500"
            >
              H
            </span>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="text-gray-500 dark:text-gray-400">Harbor</span>
              <span aria-hidden="true" className="text-gray-300 dark:text-gray-600">
                /
              </span>
              <span className="truncate font-medium text-gray-950 dark:text-white">
                {viewLabels[view]}
              </span>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => go('contacts')}
                className={`hidden h-9 w-56 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-400 hover:border-gray-300 sm:flex dark:border-gray-700 dark:bg-gray-900 dark:text-gray-500 dark:hover:border-gray-600 ${FOCUS}`}
              >
                <Icon name="search" />
                Search Harbor
                <kbd className="ml-auto rounded border border-gray-200 px-1.5 font-sans text-[11px] text-gray-400 dark:border-gray-700">
                  ⌘K
                </kbd>
              </button>
              <button
                type="button"
                aria-label="Notifications, 3 unread"
                className={`relative inline-flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white ${FOCUS}`}
              >
                <Icon name="bell" className="size-5" />
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 size-2 rounded-full bg-blue-600 ring-2 ring-white dark:bg-blue-500 dark:ring-gray-950"
                />
              </button>
              <span className="lg:hidden">
                <Avatar initials="JE" size="size-8" />
              </span>
            </div>
          </div>
          <nav
            aria-label="CRM sections"
            className="flex gap-1 overflow-x-auto border-t border-gray-100 px-4 py-2 sm:px-6 lg:hidden dark:border-gray-800"
          >
            {allNav.map((item) => {
              const active = view === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => go(item.id)}
                  className={`flex h-8 shrink-0 items-center gap-2 rounded-md px-2.5 text-sm transition-colors ${FOCUS} ${
                    active
                      ? 'bg-gray-100 font-medium text-gray-950 dark:bg-gray-800 dark:text-white'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    name={item.icon}
                    className={`size-4 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}
                  />
                  {item.label}
                  {item.count ? (
                    <span className="text-xs text-gray-400 tabular-nums dark:text-gray-500">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>
        </header>

        <div className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {view === 'pipeline' ? <PipelineView /> : null}
          {view === 'contacts' ? <ContactsView query={query} setQuery={setQuery} /> : null}
          {view === 'billing' ? <BillingView /> : null}
        </div>
      </div>
    </div>
  )
}

/**
 * Copy-and-own Tailwind component. A sales CRM workspace with a deal pipeline, a contacts table,
 * and a billing settings view. Add application-specific state and event handlers where needed.
 */
export function CrmWorkspace({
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
}: CrmWorkspaceProps) {
  const defaultContent = (
    <>
      <CrmApp />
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
