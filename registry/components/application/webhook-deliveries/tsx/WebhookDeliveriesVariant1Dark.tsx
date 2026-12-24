import { Fragment, useState } from 'react'

export type DeliveryStatus = 200 | 500 | 'pending'

export type WebhookDelivery = {
  id: string
  event: string
  status: DeliveryStatus
  durationMs: number | null
  attempts: number
  time: string
  retrying?: boolean
}

export type WebhookDeliveriesVariant1DarkProps = {
  endpointUrl?: string
  signingSecret?: string
  events?: string[]
  deliveries?: WebhookDelivery[]
  onRetry?: (delivery: WebhookDelivery) => void
  onSendTest?: () => void
  className?: string
}

const defaultDeliveries: WebhookDelivery[] = [
  { id: 'dlv_8Kq2mZ', event: 'invoice.paid', status: 200, durationMs: 182, attempts: 1, time: '14:32:08' },
  { id: 'dlv_7Hn4tW', event: 'member.invited', status: 200, durationMs: 96, attempts: 1, time: '14:05:51' },
  { id: 'dlv_6Gm1sQ', event: 'invoice.payment_failed', status: 500, durationMs: 3004, attempts: 3, time: '13:48:17' },
  { id: 'dlv_5Fk9rP', event: 'project.deleted', status: 200, durationMs: 211, attempts: 1, time: '12:20:44' },
  { id: 'dlv_4Dj3qN', event: 'key.revoked', status: 500, durationMs: 1240, attempts: 2, time: '11:02:09' },
  { id: 'dlv_3Ch8pM', event: 'invoice.paid', status: 200, durationMs: 158, attempts: 1, time: '09:41:33' },
]

const EVENT_DATA: Record<string, Record<string, string | number>> = {
  'invoice.paid': { invoice: 'in_1Qx7Lm', amount: 4900, currency: 'usd', customer: 'cus_northwind' },
  'member.invited': { email: 'aiko@northwind.dev', role: 'viewer', invited_by: 'priya@northwind.dev' },
  'invoice.payment_failed': { invoice: 'in_1Qw2Ka', amount: 12900, currency: 'usd', attempt: 3 },
  'project.deleted': { project: 'prj_atlas', name: 'Atlas redesign', deleted_by: 'marcus.bell@northwind.dev' },
  'key.revoked': { key: 'tsk_live_c41e', revoked_by: 'priya@northwind.dev' },
  'test.ping': { message: 'Test event from Tessera' },
}

const PILL = {
  200: 'bg-green-500/10 text-green-400',
  500: 'bg-red-500/10 text-red-400',
  pending: 'bg-amber-500/10 text-amber-400',
}
const ROW = 'cursor-pointer hover:bg-gray-800/50 data-[open=true]:bg-gray-800/50'
const TAB = 'h-7 rounded-md px-2.5 text-xs font-medium text-gray-400 hover:text-gray-100 aria-selected:bg-gray-700 aria-selected:text-gray-100 aria-selected:shadow-sm'
const BTN = 'inline-flex h-7 items-center gap-1.5 rounded-md border border-gray-700 bg-gray-900 px-2.5 text-xs font-medium text-gray-200 hover:bg-gray-800 disabled:cursor-wait disabled:opacity-60'
const CHIP = 'rounded bg-gray-800 px-1.5 py-0.5 font-mono text-[11px] text-gray-300'
const KEY = 'text-gray-400'
const MASK = 'whsec_••••••••••••••••••••••'

function requestBody(d: WebhookDelivery) {
  return JSON.stringify({ id: `evt_${d.id.slice(4)}`, type: d.event, created: `2026-12-24T${d.time}Z`, data: EVENT_DATA[d.event] ?? {} }, null, 2)
}

function responseBody(d: WebhookDelivery) {
  return d.status === 500 ? JSON.stringify({ error: 'upstream_timeout', message: 'Billing service did not respond in 3000 ms' }, null, 2) : JSON.stringify({ received: true }, null, 2)
}

function headerRows(d: WebhookDelivery, tab: 'request' | 'response'): [string, string][] {
  return tab === 'request'
    ? [
        ['POST', '/webhooks/tessera'],
        ['Content-Type', 'application/json'],
        ['User-Agent', 'Tessera-Webhooks/2.1'],
        ['Tessera-Event', d.event],
        ['Tessera-Delivery', d.id],
        ['Tessera-Signature', 't=1798122728,v1=5f1c09e4…a9e2'],
      ]
    : [
        ['Status', d.status === 500 ? '500 Internal Server Error' : '200 OK'],
        ['Content-Type', 'application/json'],
        ['X-Request-Id', `req_${d.id.slice(4).toLowerCase()}`],
        ['Server', 'nginx/1.27'],
      ]
}

function JsonBlock({ json }: { json: string }) {
  return (
    <code>
      {json.split('\n').map((line, i) => {
        const match = line.match(/^(\s*)("[^"]+")(:.*)$/)
        return (
          <Fragment key={i}>
            {match ? (
              <>
                {match[1]}
                <span className={KEY}>{match[2]}</span>
                {match[3]}
              </>
            ) : (
              line
            )}
            {'\n'}
          </Fragment>
        )
      })}
    </code>
  )
}

/**
 * Copy-and-own Tailwind component. Webhook endpoint card with a maskable signing secret,
 * event chips, and a deliveries table with retry, test events and a request/response inspector.
 */
export function WebhookDeliveriesVariant1Dark({
  endpointUrl = 'https://api.northwind.dev/webhooks/tessera',
  signingSecret = 'whsec_5Jd9Qk2LmX7vR3tB8nY1pZ4c',
  events = ['invoice.paid', 'invoice.payment_failed', 'member.invited', 'project.deleted', 'key.revoked'],
  deliveries: initialDeliveries = defaultDeliveries,
  onRetry,
  onSendTest,
  className,
}: WebhookDeliveriesVariant1DarkProps) {
  const [rows, setRows] = useState(initialDeliveries)
  const [openId, setOpenId] = useState<string | null>(null)
  const [tab, setTab] = useState<'request' | 'response'>('request')
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [testCount, setTestCount] = useState(0)

  const update = (id: string, patch: Partial<WebhookDelivery>) => setRows((current) => current.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const copy = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 1500)
  }

  const retry = (d: WebhookDelivery) => {
    update(d.id, { status: 'pending', retrying: true, attempts: d.attempts + 1 })
    setAnnouncement(`Retrying ${d.event}.`)
    onRetry?.(d)
    setTimeout(() => {
      update(d.id, { status: 200, retrying: false, durationMs: 164 })
      setAnnouncement(`${d.event} delivered on retry.`)
    }, 1000)
  }

  const sendTest = () => {
    const pad = (n: number) => String(n).padStart(2, '0')
    const seq = testCount + 1
    const id = `dlv_9T${seq}xQe`
    setTestCount(seq)
    setRows((current) => [{ id, event: 'test.ping', status: 'pending', durationMs: null, attempts: 1, time: `14:${pad(35 + seq)}:${pad((seq * 17) % 60)}` }, ...current])
    setAnnouncement('Test event sent.')
    onSendTest?.()
    setTimeout(() => {
      update(id, { status: 200, durationMs: 142 })
      setAnnouncement('Test event delivered with status 200.')
    }, 1200)
  }

  const toggle = (id: string) => {
    setOpenId(openId === id ? null : id)
    setTab('request')
  }

  const failed = rows.filter((r) => r.status === 500).length

  return (
    <section className={'rounded-xl border border-gray-800 bg-gray-900 ' + (className ?? '')}>
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-medium text-gray-100">Webhook endpoint</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[11px] font-medium text-green-400">
              <span className="size-1.5 rounded-full bg-green-500" />
              Enabled
            </span>
          </div>
          <p className="mt-1 font-mono text-xs break-all text-gray-300 sm:text-[13px]">{endpointUrl}</p>
        </div>
        <button
          type="button"
          onClick={sendTest}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-900 px-3 text-[13px] font-medium text-gray-200 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none focus-visible:ring-offset-gray-900"
        >
          <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <path d="M14 2 7 9M14 2l-4.5 12L7 9 2 6.5 14 2Z" strokeLinejoin="round" />
          </svg>
          Send test event
        </button>
      </div>

      <dl className="divide-y divide-gray-800 border-t border-gray-800 text-[13px]">
        <div className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
          <dt className="w-32 shrink-0 text-xs font-medium text-gray-400">Signing secret</dt>
          <dd className="flex min-w-0 items-center gap-1">
            <code className="min-w-0 truncate font-mono text-[13px] text-gray-100">{revealed ? signingSecret : MASK}</code>
            <button type="button" aria-pressed={revealed} onClick={() => setRevealed(!revealed)} className="ml-2 h-7 shrink-0 rounded-md px-2 text-xs font-medium text-blue-400 hover:bg-blue-500/10">
              {revealed ? 'Hide' : 'Reveal'}
            </button>
            <button type="button" onClick={() => copy('secret', signingSecret)} className="h-7 shrink-0 rounded-md px-2 text-xs font-medium text-gray-300 hover:bg-gray-800">
              {copied === 'secret' ? 'Copied' : 'Copy'}
            </button>
          </dd>
        </div>
        <div className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
          <dt className="w-32 shrink-0 text-xs font-medium text-gray-400">Events</dt>
          <dd className="flex flex-wrap gap-1">
            {events.map((event) => (
              <span key={event} className={CHIP}>
                {event}
              </span>
            ))}
          </dd>
        </div>
      </dl>

      <div className="flex items-baseline justify-between gap-3 border-t border-gray-800 px-4 pt-4 pb-2 sm:px-5">
        <h3 className="text-[13px] font-medium whitespace-nowrap text-gray-100">Recent deliveries</h3>
        <p className="text-xs text-gray-400 tabular-nums">
          <span className="hidden sm:inline">Last 24 hours · </span>
          {rows.length} deliveries{failed ? ` · ${failed} failed` : ''}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="border-y border-gray-800 bg-gray-950/40 text-xs text-gray-400">
            <tr>
              <th scope="col" className="py-2 pr-2 pl-4 font-medium sm:px-3 sm:pl-5">Event</th>
              <th scope="col" className="px-1.5 py-2 font-medium sm:px-3">Status</th>
              <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Attempts</th>
              <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">Duration</th>
              <th scope="col" className="hidden px-3 py-2 font-medium sm:table-cell">Time</th>
              <th scope="col" className="px-4 py-2 sm:pr-5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {rows.map((d) => {
              const open = openId === d.id
              const ms = d.durationMs == null ? '—' : `${d.durationMs.toLocaleString('en-US')} ms`
              const code = tab === 'request' ? requestBody(d) : responseBody(d)
              return (
                <Fragment key={d.id}>
                  <tr data-open={open} onClick={() => toggle(d.id)} className={ROW}>
                    <td className="py-2.5 pr-2 pl-4 sm:px-3 sm:pl-5">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`panel-${d.id}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          toggle(d.id)
                        }}
                        className="flex items-center gap-2 rounded text-left focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                      >
                        <svg className={`size-3 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-90' : ''}`} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                          <path d="M6 3.5 10.5 8 6 12.5z" />
                        </svg>
                        <span>
                          <span className="block font-mono text-xs text-gray-100 sm:text-[13px]">{d.event}</span>
                          <span className="block text-xs text-gray-400 tabular-nums sm:hidden">
                            {d.time} · {ms}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="px-1.5 py-2.5 sm:px-3">
                      {d.status === 'pending' ? (
                        <span className={'inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ' + PILL.pending}>
                          <span className="hidden size-1.5 animate-pulse rounded-full bg-amber-500 sm:block" />
                          Pending
                        </span>
                      ) : (
                        <span className={'rounded px-1.5 py-0.5 font-mono text-xs font-medium ' + PILL[d.status]}>{d.status}</span>
                      )}
                    </td>
                    <td className="hidden px-3 py-2.5 text-right text-gray-300 tabular-nums sm:table-cell">{d.attempts}</td>
                    <td className="hidden px-3 py-2.5 text-right text-gray-300 tabular-nums sm:table-cell">{ms}</td>
                    <td className="hidden px-3 py-2.5 whitespace-nowrap text-gray-400 tabular-nums sm:table-cell">Dec 24, {d.time}</td>
                    <td className="py-2.5 pr-4 pl-1.5 text-right whitespace-nowrap sm:pr-5 sm:pl-3" onClick={(event) => event.stopPropagation()}>
                      {d.status === 500 && (
                        <button type="button" aria-label={`Retry ${d.event}`} onClick={() => retry(d)} className={BTN}>
                          <svg className="size-3 sm:hidden" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M13.5 8A5.5 5.5 0 1 1 11.9 4M12 1.5V4.5H9" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          <span className="hidden sm:inline">Retry</span>
                        </button>
                      )}
                      {d.retrying && (
                        <button type="button" disabled className={BTN}>
                          <svg className="size-3 animate-spin" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M8 2a6 6 0 1 1-6 6" strokeLinecap="round" />
                          </svg>
                          <span className="hidden sm:inline">Retrying…</span>
                        </button>
                      )}
                    </td>
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={6} className="bg-gray-950/40 px-4 pt-1 pb-4 sm:px-5">
                        <div className="w-0 min-w-full rounded-lg border border-gray-800 bg-gray-900">
                          <div className="flex items-center justify-between gap-2 border-b border-gray-800 p-1.5">
                            <div role="tablist" aria-label="Delivery details" className="flex gap-0.5 rounded-lg bg-gray-800 p-0.5">
                              {(['request', 'response'] as const).map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  role="tab"
                                  id={`tab-${d.id}-${t}`}
                                  aria-selected={tab === t}
                                  aria-controls={`panel-${d.id}`}
                                  onClick={() => setTab(t)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') setTab(tab === 'request' ? 'response' : 'request')
                                  }}
                                  className={TAB}
                                >
                                  {t === 'request' ? 'Request' : 'Response'}
                                </button>
                              ))}
                            </div>
                            <button type="button" onClick={() => copy('body', code)} className="h-7 rounded-md px-2 text-xs font-medium text-gray-300 hover:bg-gray-800">
                              {copied === 'body' ? 'Copied' : 'Copy body'}
                            </button>
                          </div>
                          <div role="tabpanel" id={`panel-${d.id}`} aria-labelledby={`tab-${d.id}-${tab}`} className="grid gap-4 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                            <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-3 gap-y-1 font-mono text-xs">
                              {headerRows(d, tab).map(([name, value]) => (
                                <Fragment key={name}>
                                  <dt className="text-gray-400">{name}</dt>
                                  <dd className="break-all text-gray-100">{value}</dd>
                                </Fragment>
                              ))}
                            </dl>
                            <pre className="overflow-x-auto rounded-md bg-gray-950 p-3 font-mono text-xs leading-5 text-gray-100">
                              <JsonBlock json={code} />
                            </pre>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
