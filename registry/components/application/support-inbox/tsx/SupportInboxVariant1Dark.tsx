import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export type InboxChannel = 'email' | 'chat' | 'phone'
export type InboxTag = 'bug' | 'billing' | 'onboarding' | 'feature'
export type InboxStatus = 'open' | 'snoozed' | 'resolved'
export type SlaTone = 'danger' | 'warn' | 'ok' | 'met'
export type InboxView = 'all' | 'mine' | 'unassigned' | 'snoozed' | 'resolved'

export type InboxMessage = {
  /** c = customer, a = agent, n = internal note, s = system line */
  kind: 'c' | 'a' | 'n' | 's'
  who: string
  time: string
  text: string
}

export type InboxConversation = {
  id: string
  name: string
  org: string
  email: string
  channel: InboxChannel
  tag: InboxTag
  subject: string
  sla: [SlaTone, string]
  assignee: string
  status: InboxStatus
  snooze?: string
  unread?: boolean
  time: string
  plan: string
  since: string
  messages: InboxMessage[]
}

export type SupportInboxVariant1DarkProps = {
  conversations?: InboxConversation[]
  /** The signed-in agent. */
  me?: string
  teammates?: string[]
  onSend?: (conversationId: string, message: InboxMessage) => void
  onStatusChange?: (conversationId: string, status: InboxStatus) => void
  onAssign?: (conversationId: string, assignee: string) => void
  className?: string
}

/*A*/const AV = ['bg-violet-500/20 text-violet-300', 'bg-sky-500/20 text-sky-300', 'bg-emerald-500/20 text-emerald-300', 'bg-amber-500/20 text-amber-300', 'bg-rose-500/20 text-rose-300']/*/A*/
const CH: Record<InboxChannel, [string, string]> = {
  email: ['Email', 'M3 4a2 2 0 0 0-2 2v1.16l8.47 4.24a1.5 1.5 0 0 0 1.06 0L19 7.16V6a2 2 0 0 0-2-2H3Zm16 4.84-7.8 3.9a3 3 0 0 1-2.4 0L1 8.84V14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.84Z'],
  chat: ['Chat', 'M10 2c-2.24 0-4.44.18-6.6.53C1.88 2.78 1 4.07 1 5.5v5c0 1.43.88 2.72 2.4 2.97.66.1 1.33.19 2 .26v3.52a.75.75 0 0 0 1.28.53l3.65-3.65A40.2 40.2 0 0 0 16.6 13.47c1.52-.25 2.4-1.54 2.4-2.97v-5c0-1.43-.88-2.72-2.4-2.97A41.2 41.2 0 0 0 10 2Z'],
  phone: ['Phone', 'M2 3.5A1.5 1.5 0 0 1 3.5 2h1.15c.86 0 1.6.58 1.82 1.41l.7 2.6a1.88 1.88 0 0 1-.68 1.98l-.88.66a.6.6 0 0 0-.2.7 9.53 9.53 0 0 0 5.24 5.24.6.6 0 0 0 .7-.2l.66-.88a1.88 1.88 0 0 1 1.98-.68l2.6.7c.83.22 1.41.96 1.41 1.82v1.15A1.5 1.5 0 0 1 16.5 18H15C7.82 18 2 12.18 2 5V3.5Z'],
}
const TAGS: Record<InboxTag, [string, string]> = {
  bug: ['Bug', 'bg-red-500'],
  billing: ['Billing', 'bg-amber-400'],
  onboarding: ['Onboarding', 'bg-sky-500'],
  feature: ['Feature request', 'bg-violet-500'],
}
const SLA: Record<SlaTone, string> = {
  danger: 'bg-red-500/10 text-red-400 ring-red-500/25',
  warn: 'bg-amber-500/10 text-amber-400 ring-amber-500/25',
  ok: 'bg-gray-800/60 text-gray-400 ring-gray-500/20',
  met: 'bg-green-500/10 text-green-400 ring-green-500/25',
}
const VIEWS: [InboxView, string, string][] = [
  ['all', 'All open', 'M1 11.27c0-.25.03-.5.1-.74l1.84-6.43A2.75 2.75 0 0 1 5.59 2h8.82c1.23 0 2.3.81 2.65 2l1.84 6.43c.07.24.1.49.1.74V15a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-3.73Zm3.94-6.76a1.25 1.25 0 0 1 1.2-.91h8.82c.56 0 1.04.37 1.2.9l1.67 5.85h-3.43a1 1 0 0 0-.87.51l-.6 1.06a1 1 0 0 1-.87.5H8.94a1 1 0 0 1-.87-.5l-.6-1.06a1 1 0 0 0-.87-.51H3.27l1.67-5.84Z'],
  ['mine', 'Mine', 'M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.47 15.15a.83.83 0 0 1-.37-.94 7.02 7.02 0 0 1 13.8 0 .83.83 0 0 1-.37.94A13.43 13.43 0 0 1 10 17c-2.38 0-4.6-.66-6.53-1.85Z'],
  ['unassigned', 'Unassigned', 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-2.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z'],
  ['snoozed', 'Snoozed', 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .2.08.39.22.53l3 3a.75.75 0 1 0 1.06-1.06l-2.78-2.78V5Z'],
  ['resolved', 'Resolved', 'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.86-9.86a.75.75 0 0 0-1.22-.88l-3.24 4.5-1.6-1.6a.75.75 0 1 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.09l3.73-5.24Z'],
]
const SNOOZE: [string, string, string][] = [
  ['in 1 hour', '1 hour', '11:02 AM'],
  ['until tomorrow, 9:00 AM', 'Tomorrow', 'Fri 9:00 AM'],
  ['until Monday, 9:00 AM', 'Next week', 'Mon 9:00 AM'],
]
const ME = 'Jordan Lee'
const m = (kind: InboxMessage['kind'], who: string, time: string, text: string): InboxMessage => ({ kind, who, time, text })
const defaultConversations: InboxConversation[] = [
  { id: 'c1', name: 'Hannah Okafor', org: 'Northgate Labs', email: 'hannah@northgatelabs.io', channel: 'email', tag: 'bug', subject: 'CSV export stops at 10,000 rows', sla: ['danger', 'Overdue 6m'], assignee: ME, status: 'open', time: '8:57 AM', plan: 'Scale · 210 seats', since: 'Customer since Mar 2024', messages: [m('c', 'Hannah Okafor', '8:12 AM', 'Exporting our roadmap items to CSV cuts off at exactly 10,000 rows. We have 14,212. Is there a limit we can raise?'), m('a', ME, '8:40 AM', 'Hi Hannah, there is a 10k cap on synchronous exports. I have asked engineering whether we can lift it for your workspace.'), m('n', 'Priya Shah', '8:57 AM', 'Async export is ready behind exports_v2. Safe to enable for Northgate, I checked their row count.')] },
  { id: 'c2', name: 'Elena Marquez', org: 'Alder Health', email: 'elena@alderhealth.com', channel: 'email', tag: 'bug', subject: 'SSO login loops back to the sign-in page', sla: ['warn', '18m left'], assignee: ME, status: 'open', unread: true, time: '9:42 AM', plan: 'Enterprise · 640 seats', since: 'Customer since Aug 2023', messages: [m('c', 'Elena Marquez', '9:12 AM', 'Hi team, since this morning about a third of our clinicians land back on the Kestrel login page right after Okta sign-in. Clearing cookies does not help, and it is blocking our 10:00 standup.'), m('n', 'Sam Ortiz', '9:20 AM', 'Same pattern as KES-4182. Okta raised their default session lifetime last night and our SAML check rejects anything over 8h.'), m('a', ME, '9:31 AM', 'Thanks Elena, we can reproduce it. As a workaround, have affected people sign in from alderhealth.kestrel.app/sso directly while we ship the fix.'), m('c', 'Elena Marquez', '9:42 AM', 'That works for everyone I tried. Do you have an ETA on the real fix?')] },
  { id: 'c3', name: 'Aisha Rahman', org: 'Fieldwork', email: 'aisha@fieldwork.dev', channel: 'phone', tag: 'bug', subject: 'Webhook retries are hitting our rate limit', sla: ['warn', '42m left'], assignee: ME, status: 'open', unread: true, time: '8:15 AM', plan: 'Scale · 48 seats', since: 'Customer since Jan 2026', messages: [m('c', 'Aisha Rahman', '8:15 AM', 'Call summary: Kestrel retries failed webhooks every 5 seconds, which trips our 60 per minute limit during deploys. Could you back off exponentially, or let us set the retry window?')] },
  { id: 'c4', name: 'Tomás Rivera', org: 'Brightline Freight', email: 'tomas@brightline.eu', channel: 'chat', tag: 'billing', subject: 'Can we switch to annual billing mid-cycle?', sla: ['ok', '1h 40m'], assignee: '', status: 'open', unread: true, time: '9:38 AM', plan: 'Scale · 36 seats', since: 'Customer since Jun 2025', messages: [m('c', 'Tomás Rivera', '9:35 AM', 'Hey! We are on monthly Scale with 36 seats. If we switch to annual today, do we get credit for the 12 days left this month?'), m('c', 'Tomás Rivera', '9:38 AM', 'Also, the invoice needs to go to our Rotterdam entity, Brightline Freight B.V.')] },
  { id: 'c5', name: 'Wei Chen', org: 'Lumen Studio', email: 'wei@lumen.studio', channel: 'chat', tag: 'onboarding', subject: 'Invite link expired for our new designer', sla: ['ok', '3h 05m'], assignee: 'Sam Ortiz', status: 'open', time: '8:41 AM', plan: 'Team · 12 seats', since: 'Customer since Oct 2026', messages: [m('c', 'Wei Chen', '8:30 AM', 'Our new designer says her invite link has expired. It was sent on Friday.'), m('a', 'Sam Ortiz', '8:41 AM', 'Invites expire after 72 hours. I have sent a fresh one to ana@lumen.studio and it is valid until Thursday.')] },
  { id: 'c6', name: 'Daniel Kim', org: 'Harbor & Co', email: 'daniel@harborco.com', channel: 'email', tag: 'billing', subject: 'Can guests comment without a paid seat?', sla: ['ok', '5h 10m'], assignee: '', status: 'open', time: '7:52 AM', plan: 'Trial · day 9 of 14', since: 'Trial started Nov 3', messages: [m('c', 'Daniel Kim', '7:52 AM', 'Before we upgrade: can external guests comment on docs without taking a paid seat? We work with about 30 agency partners.')] },
  { id: 'c7', name: 'Marcus Bell', org: 'Copperleaf', email: 'marcus@copperleaf.co', channel: 'email', tag: 'feature', subject: 'Request: export the Gantt view to PDF', sla: ['met', 'Replied'], assignee: '', status: 'open', time: 'Yesterday', plan: 'Scale · 95 seats', since: 'Customer since Feb 2025', messages: [m('c', 'Marcus Bell', 'Wed 4:10 PM', 'We present the roadmap to our board every month. A PDF export of the Gantt view with our logo would save us an hour of screenshots.'), m('a', ME, 'Wed 4:32 PM', 'Love this, Marcus. I have added your vote to the PDF export request and linked this conversation so you hear when it ships.')] },
  { id: 'c8', name: 'Lukas Weber', org: 'Orbit Bank', email: 'lukas.weber@orbitbank.de', channel: 'email', tag: 'billing', subject: 'Invoice shows our old VAT number', sla: ['ok', 'Snoozed'], assignee: ME, status: 'snoozed', snooze: 'until tomorrow, 9:00 AM', time: 'Mon', plan: 'Enterprise · 1,200 seats', since: 'Customer since May 2022', messages: [m('c', 'Lukas Weber', 'Mon 10:02 AM', 'Invoice INV-20931 still shows DE811907980. Our new VAT ID is DE326115744.'), m('a', ME, 'Mon 10:20 AM', 'Updated, Lukas. Finance will reissue INV-20931 tomorrow morning.')] },
  { id: 'c9', name: 'Sofia Russo', org: 'Palette Co', email: 'sofia@palette.co', channel: 'chat', tag: 'onboarding', subject: 'Thanks, that fixed it!', sla: ['met', 'Resolved'], assignee: ME, status: 'resolved', time: 'Mon', plan: 'Team · 8 seats', since: 'Customer since Nov 2026', messages: [m('c', 'Sofia Russo', 'Mon 2:14 PM', 'Our Notion import got stuck at 92%.'), m('a', ME, 'Mon 2:20 PM', 'I restarted the import job and it finished in 4 minutes. Everything should be there now.'), m('c', 'Sofia Russo', 'Mon 2:26 PM', 'Thanks, that fixed it!')] },
]

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'
const initials = (n: string) => n.split(' ').map((p) => p[0]).join('')

function Icon({ d, className = 'size-4' }: { d: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" clipRule="evenodd" d={d} />
    </svg>
  )
}

type Toast = { text: string; undo?: () => void } | null

export default function SupportInboxVariant1Dark({
  conversations = defaultConversations,
  me = ME,
  teammates = ['Sam Ortiz', 'Priya Shah'],
  onSend,
  onStatusChange,
  onAssign,
  className = '',
}: SupportInboxVariant1DarkProps) {
  const [convs, setConvs] = useState<InboxConversation[]>(conversations)
  const [view, setView] = useState<InboxView>('all')
  const [chF, setChF] = useState<InboxChannel | ''>('')
  const [tagF, setTagF] = useState<InboxTag | ''>('')
  const [selId, setSelId] = useState(conversations[1]?.id ?? conversations[0]?.id)
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [text, setText] = useState('')
  const [menu, setMenu] = useState<'assign' | 'snooze' | null>(null)
  const [mobileThread, setMobileThread] = useState(false)
  const [available, setAvailable] = useState(true)
  const [toast, setToast] = useState<Toast>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const inView = (c: InboxConversation, v: InboxView) =>
    v === 'snoozed' ? c.status === 'snoozed' : v === 'resolved' ? c.status === 'resolved' : c.status === 'open' && (v === 'all' || (v === 'mine' ? c.assignee === me : !c.assignee))
  const filterList = (all: InboxConversation[]) => all.filter((c) => inView(c, view) && (!chF || c.channel === chF) && (!tagF || c.tag === tagF))
  const list = filterList(convs)
  const sel = list.find((c) => c.id === selId) ?? list[0] ?? convs.find((c) => c.id === selId) ?? convs[0]
  const avatar = (c: InboxConversation) => AV[convs.indexOf(c) % AV.length]

  useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight
  }, [sel?.id, sel?.messages.length])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(t)
  }, [toast])

  function update(id: string, fn: (c: InboxConversation) => InboxConversation) {
    setConvs((all) => all.map((c) => (c.id === id ? fn(c) : c)))
  }

  function select(id: string) {
    setSelId(id)
    update(id, (c) => ({ ...c, unread: false }))
  }

  function setStatus(c: InboxConversation, status: InboxStatus, snooze?: string) {
    const before = c
    const i = list.indexOf(c)
    const line = status === 'resolved' ? 'You resolved this conversation' : status === 'snoozed' ? `You snoozed this ${snooze}` : 'You reopened this conversation'
    update(c.id, (x) => ({ ...x, status, snooze, unread: false, messages: [...x.messages, m('s', '', '10:02 AM', line)] }))
    if (status !== 'open' && i > -1 && view !== status) setSelId((list[i + 1] ?? list[i - 1] ?? c).id)
    setToast({
      text: status === 'resolved' ? `Resolved · ${c.name}` : status === 'snoozed' ? `Snoozed ${snooze}` : 'Reopened',
      undo: () => {
        update(c.id, () => before)
        setSelId(c.id)
      },
    })
    onStatusChange?.(c.id, status)
  }

  function assign(to: string) {
    if (!sel) return
    const line = to ? (to === me ? 'You assigned this to yourself' : `You assigned this to ${to}`) : 'You unassigned this conversation'
    update(sel.id, (x) => ({ ...x, assignee: to, messages: [...x.messages, m('s', '', '10:02 AM', line)] }))
    setMenu(null)
    setToast({ text: to ? `Assigned to ${to === me ? 'you' : to}` : 'Unassigned' })
    onAssign?.(sel.id, to)
  }

  function send() {
    const body = text.trim()
    if (!body || !sel) return
    const msg = m(mode === 'note' ? 'n' : 'a', me, '10:02 AM', body)
    update(sel.id, (x) => ({ ...x, sla: mode === 'reply' ? ['met', 'Replied'] : x.sla, messages: [...x.messages, msg] }))
    setText('')
    onSend?.(sel.id, msg)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') return setMenu(null)
      const target = e.target as HTMLElement
      if (target.closest('textarea, input') || e.metaKey || e.ctrlKey || e.altKey || !list.length || !sel) return
      const i = list.indexOf(sel)
      if (e.key === 'j' || e.key === 'k') {
        const next = list[Math.min(list.length - 1, Math.max(0, i + (e.key === 'j' ? 1 : -1)))]
        select(next.id)
        window.requestAnimationFrame(() => listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }))
      } else if (e.key === 'e') setStatus(sel, 'resolved')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  function navItem(key: string, active: boolean, icon: ReactNode, label: string, count: number, onClick: () => void) {
    return (
      <li key={key}>
        <button
          type="button"
          aria-pressed={active}
          onClick={onClick}
          className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-gray-800 ${ring} ${active ? 'bg-gray-800 font-medium text-gray-100' : 'text-gray-300'}`}
        >
          {icon}
          <span className="flex-1 truncate text-left">{label}</span>
          <span className="text-xs text-gray-400 tabular-nums">{count}</span>
        </button>
      </li>
    )
  }

  function bubble(msg: InboxMessage, c: InboxConversation, key: number) {
    if (msg.kind === 's')
      return (
        <p key={key} className="flex items-center gap-3 text-xs text-gray-400">
          <span className="h-px flex-1 bg-gray-800" />
          {msg.text} · {msg.time}
          <span className="h-px flex-1 bg-gray-800" />
        </p>
      )
    if (msg.kind === 'n')
      return (
        <div key={key} className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-[11px] font-medium text-amber-300">{initials(msg.who)}</span>
          <div className="max-w-[85%] rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
              <Icon className="size-3" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" />
              Internal note · {msg.who}
              <span className="font-normal text-amber-400 tabular-nums">{msg.time}</span>
            </p>
            <p className="mt-1 text-sm text-gray-200">{msg.text}</p>
          </div>
        </div>
      )
    const agent = msg.kind === 'a'
    return (
      <div key={key} className={`flex gap-3 ${agent ? 'flex-row-reverse' : ''}`}>
        <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium ${agent ? 'bg-violet-500/20 text-violet-300' : avatar(c)}`}>{initials(msg.who)}</span>
        <div className={`flex max-w-[80%] flex-col ${agent ? 'items-end' : 'items-start'}`}>
          <p className="text-xs text-gray-400">
            <span className="font-medium text-gray-100">{agent && msg.who === me ? 'You' : msg.who}</span> · <span className="tabular-nums">{msg.time}</span>
          </p>
          <div className={`mt-1 rounded-2xl px-3.5 py-2.5 text-sm ${agent ? 'rounded-tr-md bg-violet-600 text-white' : 'rounded-tl-md bg-gray-800 text-gray-200'}`}>{msg.text}</div>
        </div>
      </div>
    )
  }

  const viewTitle = `${VIEWS.find((v) => v[0] === view)?.[1]}${chF ? ` · ${CH[chF][0]}` : ''}${tagF ? ` · ${TAGS[tagF][0]}` : ''}`
  const statusChip = sel
    ? sel.status === 'resolved'
      ? { cls: SLA.met, label: 'Resolved' }
      : sel.status === 'snoozed'
        ? { cls: SLA.ok, label: `Snoozed ${sel.snooze ?? ''}` }
        : { cls: SLA[sel.sla[0]], label: sel.sla[1] === 'Replied' ? 'Open' : sel.sla[1], due: sel.sla[1] !== 'Replied' }
    : null

  const defaultContent = (
    <>
      <nav className="hidden w-56 shrink-0 flex-col border-r border-gray-800 bg-gray-950 lg:flex" aria-label="Inbox views">
        <div className="flex h-14 items-center gap-2 border-b border-gray-800 px-4">
          <span className="flex size-7 items-center justify-center rounded-lg bg-violet-600 text-white">
            <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 17 12 5l9 12h-5.5L12 12l-3.5 5H3Z" />
            </svg>
          </span>
          <span className="text-sm font-medium text-gray-100">Kestrel Support</span>
        </div>
        <ul className="flex flex-col gap-0.5 px-2 pt-3">
          {VIEWS.map(([k, label, d]) => navItem(k, view === k, <Icon d={d} className="size-4 shrink-0 text-gray-400" />, label, convs.filter((c) => inView(c, k)).length, () => setView(k)))}
        </ul>
        <p className="mt-6 px-4 text-xs font-medium text-gray-400">Channels</p>
        <ul className="mt-1.5 flex flex-col gap-0.5 px-2">
          {(Object.keys(CH) as InboxChannel[]).map((k) =>
            navItem(k, chF === k, <Icon d={CH[k][1]} className="size-4 shrink-0 text-gray-400" />, CH[k][0], convs.filter((c) => c.channel === k && c.status === 'open').length, () => setChF((f) => (f === k ? '' : k))),
          )}
        </ul>
        <p className="mt-6 px-4 text-xs font-medium text-gray-400">Tags</p>
        <ul className="mt-1.5 flex flex-col gap-0.5 px-2">
          {(Object.keys(TAGS) as InboxTag[]).map((k) =>
            navItem(k, tagF === k, <span className={`mx-1 size-2 shrink-0 rounded-full ${TAGS[k][1]}`} />, TAGS[k][0], convs.filter((c) => c.tag === k && c.status === 'open').length, () => setTagF((f) => (f === k ? '' : k))),
          )}
        </ul>
        <div className="mt-auto flex items-center gap-2.5 border-t border-gray-800 px-4 py-3">
          <span className="relative flex size-7 items-center justify-center rounded-full bg-violet-500/20 text-xs font-medium text-violet-300">
            {initials(me)}
            <span className={`absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-gray-950 ${available ? 'bg-green-500' : 'bg-gray-500'}`} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-100">{me}</p>
            <p className="text-xs text-gray-400">{available ? 'Available' : 'Away'}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={available}
            aria-label="Available for new conversations"
            onClick={() => setAvailable((a) => !a)}
            className="group relative h-5 w-9 shrink-0 rounded-full bg-violet-600 transition-colors aria-[checked=false]:bg-gray-600 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
          >
            <span className="absolute top-0.5 left-0.5 size-4 rounded-full bg-gray-900 shadow-sm transition-transform group-aria-checked:translate-x-4" />
          </button>
        </div>
      </nav>

      <section className={`w-full min-w-0 flex-col border-gray-800 md:flex md:w-80 md:shrink-0 md:border-r xl:w-[22rem] ${mobileThread ? 'hidden' : 'flex'}`} aria-label="Conversations">
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-800 px-4">
          <h1 className="text-sm font-medium text-gray-100">
            {viewTitle} <span className="ml-1 text-xs text-gray-400 tabular-nums">{list.length}</span>
          </h1>
          <span className="text-xs text-gray-400">Oldest SLA first</span>
        </div>
        <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-gray-800 px-4 py-2 lg:hidden">
          {VIEWS.map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={view === k}
              onClick={() => setView(k)}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${view === k ? 'border-violet-400 bg-violet-500/10 text-violet-300' : 'border-gray-800 text-gray-400'}`}
            >
              {label} <span className="tabular-nums opacity-70">{convs.filter((c) => inView(c, k)).length}</span>
            </button>
          ))}
        </div>
        <ul ref={listRef} className="min-h-0 flex-1 divide-y divide-gray-800 overflow-y-auto" role="listbox" aria-label="Conversations">
          {list.length ? (
            list.map((c) => {
              const on = c.id === sel?.id
              const last = c.messages[c.messages.length - 1]
              return (
                <li
                  key={c.id}
                  role="option"
                  aria-selected={on}
                  onClick={() => {
                    select(c.id)
                    setMobileThread(true)
                  }}
                  className={`relative flex cursor-pointer gap-3 px-4 py-3 ${on ? 'bg-violet-500/10' : 'hover:bg-gray-800/60'}`}
                >
                  {on && <span className="absolute inset-y-0 left-0 w-0.5 bg-violet-600" />}
                  <span className={`relative flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${avatar(c)}`}>
                    {initials(c.name)}
                    <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-gray-900 text-gray-400 ring-1 ring-gray-200">
                      <Icon d={CH[c.channel][1]} className="size-2.5" />
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline gap-2">
                      <span className={`truncate text-sm ${c.unread ? 'font-medium text-gray-100' : 'text-gray-300'}`}>{c.name}</span>
                      {c.unread && <span className="size-1.5 shrink-0 rounded-full bg-violet-600" aria-label="Unread" />}
                      <span className="ml-auto shrink-0 text-xs text-gray-400 tabular-nums">{c.time}</span>
                    </p>
                    <p className={`truncate text-xs ${c.unread ? 'text-gray-100' : 'text-gray-300'}`}>{c.subject}</p>
                    <p className="mt-0.5 truncate text-xs text-gray-400">
                      {last.kind === 'a' ? 'You: ' : last.kind === 'n' ? 'Note: ' : ''}
                      {last.text}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset tabular-nums ${SLA[c.status === 'snoozed' ? 'ok' : c.sla[0]]}`}>
                        {c.status === 'resolved' ? 'Resolved' : c.status === 'snoozed' ? 'Snoozed' : c.sla[1]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                        <span className={`size-1.5 rounded-full ${TAGS[c.tag][1]}`} />
                        {TAGS[c.tag][0]}
                      </span>
                      {c.assignee && c.assignee !== me && <span className="ml-auto text-[11px] text-gray-400">{c.assignee.split(' ')[0]}</span>}
                    </p>
                  </div>
                </li>
              )
            })
          ) : (
            <li className="px-4 py-16 text-center">
              <p className="text-sm font-medium text-gray-100">Nothing here</p>
              <p className="mt-1 text-xs text-gray-400">Every conversation in this view is handled.</p>
            </li>
          )}
        </ul>
        <p className="hidden shrink-0 items-center gap-1.5 border-t border-gray-800 px-4 py-2 text-xs text-gray-400 md:flex">
          <kbd className="rounded border border-gray-800 bg-gray-800/60 px-1 font-mono text-[11px] text-gray-300">j</kbd>
          <kbd className="rounded border border-gray-800 bg-gray-800/60 px-1 font-mono text-[11px] text-gray-300">k</kbd> to move <span className="mx-1 text-gray-600">·</span>
          <kbd className="rounded border border-gray-800 bg-gray-800/60 px-1 font-mono text-[11px] text-gray-300">e</kbd> to resolve
        </p>
      </section>

      {sel && (
        <section className={`min-w-0 flex-1 flex-col md:flex ${mobileThread ? 'flex' : 'hidden'}`} aria-label="Conversation">
          <header className="flex shrink-0 items-start gap-3 border-b border-gray-800 px-4 py-3 sm:px-6 md:h-14 md:items-center md:py-0">
            <button type="button" onClick={() => setMobileThread(false)} className={`-ml-1 rounded-md p-1 text-gray-400 hover:bg-gray-800 hover:text-gray-100 md:hidden ${ring}`} aria-label="Back to conversations">
              <Icon d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z" className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-100">{sel.subject}</p>
              <p className="truncate text-xs text-gray-400">
                {sel.name} · {sel.org} · via {CH[sel.channel][0]}
              </p>
            </div>
            {statusChip && (
              <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusChip.cls}`}>
                {statusChip.due && <span className="hidden sm:inline">Reply due · </span>}
                {statusChip.label}
              </span>
            )}
          </header>
          <div ref={messagesRef} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-6 sm:px-6">
            {sel.messages.map((msg, i) => bubble(msg, sel, i))}
          </div>
          <div className="shrink-0 px-4 pb-4 sm:px-6">
            <div className={`rounded-xl border shadow-sm transition-colors ${mode === 'note' ? 'border-amber-500/40 bg-amber-500/10' : 'border-gray-800 bg-gray-900'}`}>
              <div className="flex items-center gap-1 px-2 pt-2" role="tablist" aria-label="Message type">
                <button type="button" role="tab" aria-selected={mode === 'reply'} onClick={() => setMode('reply')} className={`rounded-md px-2.5 py-1 text-xs font-medium text-gray-400 hover:text-gray-100 aria-selected:bg-gray-800 aria-selected:text-gray-100 ${ring}`}>
                  Reply
                </button>
                <button type="button" role="tab" aria-selected={mode === 'note'} onClick={() => setMode('note')} className={`rounded-md px-2.5 py-1 text-xs font-medium text-gray-400 hover:text-gray-100 aria-selected:bg-amber-500/15 aria-selected:text-amber-300 ${ring}`}>
                  Internal note
                </button>
              </div>
              <label htmlFor="si-reply" className="sr-only">
                Message
              </label>
              <textarea
                id="si-reply"
                rows={2}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault()
                    send()
                  }
                }}
                placeholder={mode === 'note' ? 'Add an internal note. Only your team sees this.' : `Reply to ${sel.name.split(' ')[0]}…`}
                className="block w-full resize-none border-0 bg-transparent px-3.5 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-1.5 px-2 pb-2">
                <div className="relative">
                  <button type="button" aria-haspopup="menu" aria-expanded={menu === 'assign'} onClick={() => setMenu((x) => (x === 'assign' ? null : 'assign'))} className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 ${ring}`}>
                    <Icon d={VIEWS[1][2]} />
                    {sel.assignee ? (sel.assignee === me ? 'Assigned to you' : sel.assignee) : 'Assign'}
                  </button>
                  {menu === 'assign' && (
                    <div className="absolute bottom-full left-0 z-30 mb-1 w-48 rounded-lg border border-gray-800 bg-gray-900 p-1 shadow-sm" role="menu">
                      {[me, ...teammates].map((name) => (
                        <button key={name} type="button" role="menuitem" onClick={() => assign(name)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-gray-300 hover:bg-gray-800 focus-visible:bg-gray-800 focus-visible:outline-none">
                          <span className={`flex size-5 items-center justify-center rounded-full text-[10px] font-medium ${name === me ? 'bg-violet-500/20 text-violet-300' : 'bg-gray-800 text-gray-300'}`}>{initials(name)}</span>
                          {name === me ? `Me (${me})` : name}
                        </button>
                      ))}
                      <button type="button" role="menuitem" onClick={() => assign('')} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-gray-400 hover:bg-gray-800 focus-visible:bg-gray-800 focus-visible:outline-none">
                        <span className="flex size-5 items-center justify-center rounded-full border border-dashed border-gray-700" />
                        Unassign
                      </button>
                    </div>
                  )}
                </div>
                <div className="relative">
                  <button type="button" aria-haspopup="menu" aria-expanded={menu === 'snooze'} onClick={() => setMenu((x) => (x === 'snooze' ? null : 'snooze'))} className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 ${ring}`}>
                    <Icon d={VIEWS[3][2]} />
                    Snooze
                  </button>
                  {menu === 'snooze' && (
                    <div className="absolute bottom-full left-0 z-30 mb-1 w-52 rounded-lg border border-gray-800 bg-gray-900 p-1 shadow-sm" role="menu">
                      {SNOOZE.map(([value, label, when]) => (
                        <button
                          key={value}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenu(null)
                            setStatus(sel, 'snoozed', value)
                          }}
                          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-gray-300 hover:bg-gray-800 focus-visible:bg-gray-800 focus-visible:outline-none"
                        >
                          {label}
                          <span className="text-gray-400 tabular-nums">{when}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <button type="button" onClick={() => setStatus(sel, sel.status === 'resolved' ? 'open' : 'resolved')} className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900 px-2.5 text-xs font-medium text-gray-300 hover:bg-gray-800/60 ${ring}`}>
                    <Icon d={VIEWS[4][2]} className="size-4 text-green-400" />
                    {sel.status === 'resolved' ? 'Reopen' : 'Resolve'}
                  </button>
                  <button
                    type="button"
                    onClick={send}
                    disabled={!text.trim()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-medium text-white shadow-sm hover:bg-violet-500 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                  >
                    {mode === 'note' ? 'Add note' : 'Send'}
                    <kbd className="hidden font-sans text-[10px] text-violet-200 sm:inline">⌘↵</kbd>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {sel && (
        <aside className="hidden w-72 shrink-0 flex-col gap-5 overflow-y-auto border-l border-gray-800 px-5 py-5 xl:flex" aria-label="Customer details">
          <div className="flex items-center gap-3">
            <span className={`flex size-10 items-center justify-center rounded-full text-sm font-medium ${avatar(sel)}`}>{initials(sel.name)}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-100">{sel.name}</p>
              <p className="truncate text-xs text-gray-400">{sel.email}</p>
            </div>
          </div>
          <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2 text-xs">
            <dt className="text-gray-400">Company</dt>
            <dd className="text-gray-100">{sel.org}</dd>
            <dt className="text-gray-400">Plan</dt>
            <dd className="text-gray-100">{sel.plan}</dd>
            <dt className="text-gray-400">Assignee</dt>
            <dd className="text-gray-100">{sel.assignee || 'Unassigned'}</dd>
            <dt className="text-gray-400">Tag</dt>
            <dd className="flex items-center gap-1.5 text-gray-100">
              <span className={`size-1.5 rounded-full ${TAGS[sel.tag][1]}`} />
              {TAGS[sel.tag][0]}
            </dd>
          </dl>
          <p className="border-t border-gray-800 pt-4 text-xs text-gray-400">
            {sel.since} · {convs.filter((o) => o.org === sel.org).length} open conversation
          </p>
        </aside>
      )}

      <div className="pointer-events-none absolute inset-x-4 top-4 z-40 flex justify-center md:top-auto md:bottom-40" role="status" aria-live="polite">
        {toast && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-gray-800 py-2 pr-2 pl-3.5 text-xs text-white ring-1 ring-white/10 shadow-sm">
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.()
                  setToast(null)
                }}
                className="rounded-md px-2 py-1 font-medium text-violet-300 hover:bg-white/10"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
  const content = defaultContent

  return (
    <div className={`relative flex bg-gray-900 text-gray-100 md:h-[max(720px,100vh)] ${className}`} onClick={(e) => !(e.target as HTMLElement).closest('[role=menu], [aria-haspopup]') && setMenu(null)}>
      {content}
    </div>
  )
}
