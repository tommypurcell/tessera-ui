import { useMemo, useState } from 'react'

export type NotificationChannel = 'inapp' | 'email' | 'push' | 'slack'
export type DigestFrequency = 'instant' | 'daily' | 'weekly'

export type NotificationEvent = {
  id: string
  name: string
  description: string
  initials: string
  title: string
  body: string
  /** Channels that start switched on. */
  defaultOn: NotificationChannel[]
  /** Locks the email switch on (e.g. security alerts). */
  lockEmail?: boolean
  /** Shows the Instant / Daily / Weekly select under the label. */
  hasFrequency?: boolean
}

export type NotificationPreferences = {
  channels: Record<string, boolean>
  muted: boolean
  frequency: DigestFrequency
}

export type NotificationMatrixVariant1DarkProps = {
  events?: NotificationEvent[]
  defaultFrequency?: DigestFrequency
  onSave?: (prefs: NotificationPreferences) => void
  className?: string
}

const CHANNELS: NotificationChannel[] = ['inapp', 'email', 'push', 'slack']
const CHANNEL_NAME: Record<NotificationChannel, string> = { inapp: 'In-app', email: 'Email', push: 'Push', slack: 'Slack' }

const DEFAULT_EVENTS: NotificationEvent[] = [
  { id: 'mentions', name: 'Mentions', description: 'Someone @mentions you', initials: 'MC', title: 'Maya Chen mentioned you in #launch-q1', body: '@tommy can you sign off on the Q1 pricing copy before Friday?', defaultOn: ['inapp', 'email', 'push'] },
  { id: 'replies', name: 'Replies', description: 'Replies to your threads', initials: 'DA', title: 'Diego Alvarez replied to your comment', body: 'Agreed. Ship annual at $79 and revisit in March.', defaultOn: ['inapp', 'push'] },
  { id: 'assignments', name: 'Assignments', description: 'Issues assigned to you', initials: 'PN', title: 'Priya Nair assigned you NW-1842', body: 'Migrate billing webhooks to v2 · Due Jan 9, 2027', defaultOn: ['inapp', 'email', 'slack'] },
  { id: 'billing', name: 'Billing', description: 'Invoices and payment issues', initials: '$', title: 'Invoice INV-2026-0412 paid', body: '$1,284.00 was charged to Visa ending 4242 on Dec 24.', defaultOn: ['email'] },
  { id: 'security', name: 'Security', description: 'Sign-ins and key changes', initials: '!', title: 'New sign-in from Chrome on macOS', body: 'Bangkok, TH at 12:41. Not you? Reset your password now.', defaultOn: ['inapp', 'email', 'push'], lockEmail: true },
  { id: 'digest', name: 'Digest', description: 'Summary of activity', initials: 'NW', title: 'Your daily digest is ready', body: '14 updates across 3 projects. 4 items need your review.', defaultOn: ['email'], hasFrequency: true },
]

const focusRing = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none'
const rowGrid = 'grid grid-cols-[minmax(0,1fr)_repeat(4,2.5rem)] items-center gap-x-1 sm:grid-cols-[minmax(0,1fr)_repeat(4,4.5rem)]'

function initialChannels(events: NotificationEvent[]) {
  const map: Record<string, boolean> = {}
  events.forEach((e) => CHANNELS.forEach((c) => (map[`${e.id}:${c}`] = e.defaultOn.includes(c))))
  return map
}

/**
 * Copy-and-own Tailwind component. Event × channel notification switches with a Mute all master
 * switch, a digest frequency select, a live preview of the last-touched notification and a save bar.
 */
export function NotificationMatrixVariant1Dark({ events = DEFAULT_EVENTS, defaultFrequency = 'daily', onSave, className }: NotificationMatrixVariant1DarkProps) {
  const [saved, setSaved] = useState<NotificationPreferences>(() => ({ channels: initialChannels(events), muted: false, frequency: defaultFrequency }))
  const [channels, setChannels] = useState(saved.channels)
  const [muted, setMuted] = useState(saved.muted)
  const [frequency, setFrequency] = useState<DigestFrequency>(saved.frequency)
  const [last, setLast] = useState<{ ev: string; ch: NotificationChannel }>({ ev: events[0].id, ch: 'email' })
  const [toast, setToast] = useState(false)

  const dirty = useMemo(() => {
    let n = Object.keys(channels).filter((k) => channels[k] !== saved.channels[k]).length
    if (muted !== saved.muted) n++
    if (frequency !== saved.frequency) n++
    return n
  }, [channels, muted, frequency, saved])

  const isOn = (e: NotificationEvent, c: NotificationChannel) => (e.lockEmail && c === 'email') || (channels[`${e.id}:${c}`] && (!muted || !!e.lockEmail))

  const ev = events.find((e) => e.id === last.ev) ?? events[0]
  const kind = isOn(ev, last.ch) ? last.ch : 'off'
  let title = ev.title
  if (ev.hasFrequency) title = frequency === 'instant' ? 'Digest: 1 new update in Launch Q1' : `Your ${frequency} digest is ready`
  const cta = ev.id === 'billing' ? 'View invoice' : ev.id === 'security' ? 'Review sign-in' : 'Open in Northwind'

  const save = () => {
    const next = { channels, muted, frequency }
    setSaved(next)
    onSave?.(next)
    setToast(true)
    window.setTimeout(() => setToast(false), 1600)
  }
  const discard = () => {
    setChannels(saved.channels)
    setMuted(saved.muted)
    setFrequency(saved.frequency)
  }

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px] ${className ?? ''}`}>
      <section className="relative overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        <header className="flex items-start justify-between gap-4 border-b border-gray-800 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-medium text-gray-100">Notifications</h2>
            <p className="mt-0.5 text-xs text-gray-400">Choose where Northwind reaches you for each kind of event.</p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-[13px] text-gray-400">
            <span>Mute all</span>
            <button type="button" role="switch" aria-checked={muted} onClick={() => setMuted(!muted)} className={`group relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-gray-700 transition-colors aria-checked:bg-blue-500 ${focusRing}`}>
              <span className="size-4 translate-x-0.5 rounded-full bg-[#fff] shadow-none transition-transform group-aria-checked:translate-x-[18px]" />
            </button>
          </label>
        </header>

        <div className={`${rowGrid} border-b border-gray-800 bg-gray-800/40 px-4 py-2 text-[11px] font-medium text-gray-400 sm:px-5 sm:text-xs`}>
          <span>Event</span>
          {CHANNELS.map((c) => (
            <span key={c} className="text-center">{CHANNEL_NAME[c]}</span>
          ))}
        </div>

        <div className="divide-y divide-gray-800 transition-opacity" style={{ opacity: muted ? 0.55 : 1 }}>
          {events.map((e) => (
            <div key={e.id} className={`${rowGrid} px-4 py-2.5 sm:px-5`}>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-gray-100">{e.name}</p>
                <p className="truncate text-xs text-gray-400">{e.description}</p>
                {e.hasFrequency && (
                  <select
                    aria-label={`${e.name} frequency`}
                    value={frequency}
                    onChange={(event) => {
                      setFrequency(event.target.value as DigestFrequency)
                      setLast({ ev: e.id, ch: channels[`${e.id}:email`] ? 'email' : last.ch })
                    }}
                    className="mt-1.5 rounded-md border-gray-800 bg-gray-900 py-0.5 pr-7 pl-2 text-xs text-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="instant">Instant</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                )}
              </div>
              {CHANNELS.map((c) => {
                const locked = !!e.lockEmail && c === 'email'
                return (
                  <button
                    key={c}
                    type="button"
                    role="switch"
                    aria-checked={isOn(e, c)}
                    aria-label={`${e.name} by ${CHANNEL_NAME[c]}`}
                    disabled={locked || (muted && !e.lockEmail)}
                    onClick={() => {
                      setChannels({ ...channels, [`${e.id}:${c}`]: !channels[`${e.id}:${c}`] })
                      setLast({ ev: e.id, ch: c })
                    }}
                    className={`group relative mx-auto inline-flex h-[18px] w-8 cursor-pointer items-center rounded-full bg-gray-700 transition-colors aria-checked:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
                  >
                    <span className="size-3.5 translate-x-0.5 rounded-full bg-[#fff] shadow-none transition-transform group-aria-checked:translate-x-4" />
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <p className="flex items-center gap-1.5 px-4 py-3 text-xs text-gray-400 sm:px-5">
          <svg className="size-3.5 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
          </svg>
          Security email can&apos;t be turned off while two-factor sign-in is enabled.
        </p>

        <div
          data-open={dirty > 0}
          aria-hidden={dirty === 0}
          className="flex max-h-0 items-center justify-between gap-3 overflow-hidden border-t border-transparent bg-gray-900 px-4 py-0 opacity-0 transition-all duration-200 data-[open=true]:max-h-16 data-[open=true]:border-gray-800 data-[open=true]:py-2.5 data-[open=true]:opacity-100 sm:px-5"
        >
          <span className="text-[13px] text-gray-400">
            <span className="font-medium text-gray-100 tabular-nums">{dirty}</span> {dirty === 1 ? 'unsaved change' : 'unsaved changes'}
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={discard} className={`rounded-lg px-3 py-1.5 text-[13px] font-medium text-gray-400 hover:bg-gray-800 ${focusRing}`}>
              Discard
            </button>
            <button type="button" onClick={save} className={`rounded-lg bg-blue-500 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-blue-400 ${focusRing}`}>
              Save changes
            </button>
          </div>
        </div>
      </section>

      <aside className="flex flex-col gap-2 lg:sticky lg:top-6">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-gray-400">Preview</span>
          <span className="rounded-md bg-gray-800 px-1.5 py-0.5 font-mono text-[11px] text-gray-400">
            {ev.id} · {CHANNEL_NAME[last.ch].toLowerCase()}
          </span>
        </div>
        <div className="min-h-50 rounded-xl border border-gray-800 bg-gray-800/40 p-3" aria-live="polite">
          {kind === 'off' && (
            <div className="flex h-44 flex-col items-center justify-center gap-1 text-center">
              <span className="text-[13px] font-medium text-gray-100">{muted ? 'All notifications paused' : `${CHANNEL_NAME[last.ch]} is off for ${ev.name}`}</span>
              <span className="max-w-52 text-xs text-gray-400">{muted ? 'Only security alerts get through while Mute all is on.' : 'Turn it on to see what this notification would look like.'}</span>
            </div>
          )}
          {kind === 'inapp' && (
            <div className="rounded-lg border border-gray-800 bg-gray-900">
              <div className="flex items-center justify-between border-b border-gray-800 px-3 py-2 text-xs font-medium text-gray-100">
                Inbox <span className="rounded bg-blue-500/15 px-1.5 text-[11px] text-blue-300 tabular-nums">3 new</span>
              </div>
              <div className="flex gap-2.5 bg-blue-500/5 px-3 py-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gray-700 text-[11px] font-medium text-gray-300">{ev.initials}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-gray-100">{title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-gray-400">{ev.body}</p>
                </div>
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500" />
              </div>
            </div>
          )}
          {kind === 'email' && (
            <div className="overflow-hidden rounded-lg border border-gray-800 bg-gray-900">
              <div className="space-y-0.5 border-b border-gray-800 px-3 py-2 text-xs text-gray-400">
                <p>
                  <span className="text-gray-500">From</span> Northwind &lt;<span className="font-mono text-[11px]">notify@northwind.app</span>&gt;
                </p>
                <p className="truncate">
                  <span className="text-gray-500">Subject</span> <span className="text-gray-100">{title}</span>
                </p>
              </div>
              <div className="space-y-3 px-3 py-3">
                <p className="text-[13px] text-gray-300">{ev.body}</p>
                <span className="inline-block rounded-md bg-blue-500 px-2.5 py-1 text-xs font-medium text-white">{cta}</span>
                <p className="border-t border-gray-800 pt-2 text-[11px] text-gray-500">You get this because Email is on for {ev.name}.</p>
              </div>
            </div>
          )}
          {kind === 'push' && (
            <div className="flex h-44 flex-col justify-start rounded-lg bg-gray-700 p-2.5">
              <p className="pb-3 text-center text-2xl font-medium text-gray-300 tabular-nums">9:41</p>
              <div className="flex gap-2.5 rounded-xl bg-gray-800/90 p-2.5 shadow-none">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gray-100 text-xs font-medium text-gray-900">N</span>
                <div className="min-w-0 flex-1">
                  <p className="flex justify-between text-[11px] text-gray-400">
                    <span>NORTHWIND</span>
                    <span>now</span>
                  </p>
                  <p className="truncate text-[13px] font-medium text-gray-100">{title}</p>
                  <p className="line-clamp-2 text-xs text-gray-400">{ev.body}</p>
                </div>
              </div>
            </div>
          )}
          {kind === 'slack' && (
            <div className="rounded-lg border border-gray-800 bg-gray-900 p-3">
              <p className="mb-2 font-mono text-[11px] text-gray-500">#northwind-alerts</p>
              <div className="flex gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-gray-100 text-xs font-medium text-gray-900">N</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-gray-100">
                    <span className="font-medium">Northwind</span> <span className="rounded bg-gray-800 px-1 text-[10px] text-gray-400">APP</span>{' '}
                    <span className="text-[11px] text-gray-500">9:41 AM</span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-gray-300">{title}</p>
                  <div className="mt-1.5 border-l-2 border-gray-700 pl-2 text-xs text-gray-400">{ev.body}</div>
                </div>
              </div>
            </div>
          )}
        </div>
        <p className="px-1 text-xs text-gray-400">Touch any switch to preview that notification.</p>
      </aside>

      <div role="status" aria-live="polite" className={`pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-gray-100 px-3 py-2 text-[13px] text-gray-900 shadow-none transition-opacity ${toast ? 'opacity-100' : 'opacity-0'}`}>
        Preferences saved
      </div>
    </div>
  )
}
