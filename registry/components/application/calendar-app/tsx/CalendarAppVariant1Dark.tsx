import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

export type CalendarId = 'product' | 'design' | 'eng' | 'personal' | 'ooo'

export type CalendarEvent = {
  id: string
  calendar: CalendarId
  title: string
  /** ISO date, e.g. 2026-11-12 */
  start: string
  /** Inclusive ISO end date for all-day and multi-day events. */
  end?: string
  /** Start hour for timed events, e.g. 9.5 for 9:30. Omit for all-day. */
  hour?: number
  /** Duration in hours for timed events. */
  duration?: number
}

export type CalendarAppVariant1DarkProps = {
  events?: CalendarEvent[]
  /** The date treated as today (ISO). */
  today?: string
  /** Hour of the current-time line in week view. */
  nowHour?: number
  defaultView?: 'month' | 'week'
  user?: { name: string; email: string; initials: string }
  onCreateEvent?: (event: CalendarEvent) => void
  className?: string
}

/*C*/const CALENDARS: Record<CalendarId, [string, string, string, string]> = {
  product: ['Product', 'bg-violet-400', 'bg-violet-500/25 text-violet-100 hover:bg-violet-500/35', 'bg-violet-500/15 text-violet-100 border-violet-400 hover:bg-violet-500/25'],
  design: ['Design', 'bg-sky-400', 'bg-sky-500/25 text-sky-100 hover:bg-sky-500/35', 'bg-sky-500/15 text-sky-100 border-sky-400 hover:bg-sky-500/25'],
  eng: ['Engineering', 'bg-emerald-400', 'bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35', 'bg-emerald-500/15 text-emerald-100 border-emerald-400 hover:bg-emerald-500/25'],
  personal: ['Personal', 'bg-amber-400', 'bg-amber-500/25 text-amber-100 hover:bg-amber-500/35', 'bg-amber-500/15 text-amber-100 border-amber-400 hover:bg-amber-500/25'],
  ooo: ['Time off', 'bg-rose-400', 'bg-rose-500/25 text-rose-100 hover:bg-rose-500/35', 'bg-rose-500/15 text-rose-100 border-rose-400 hover:bg-rose-500/25'],
}/*/C*/

const RAW: [CalendarId, string, string, string | number, number?][] = [
  ['product', 'Pricing experiment live', '2026-10-26', '2026-11-06'], ['product', 'Lisbon offsite', '2026-11-02', '2026-11-04'],
  ['eng', 'Kestrel 4.3 code freeze', '2026-11-09', '2026-11-13'], ['design', 'Onboarding design sprint', '2026-11-16', '2026-11-18'],
  ['ooo', 'Priya out of office', '2026-11-25', '2026-11-27'], ['personal', 'Thanksgiving', '2026-11-26', '2026-11-26'],
  ['product', 'Q1 planning week', '2026-11-30', '2026-12-04'], ['eng', 'Kestrel 4.3 launch', '2026-12-08', '2026-12-08'],
  ['product', 'Partner dinner', '2026-11-03', 19.5, 2], ['product', 'Roadmap review', '2026-11-05', 10, 1], ['personal', 'Dentist', '2026-11-06', 16.5, 1],
  ['eng', 'Freeze kickoff', '2026-11-09', 9.5, 0.5], ['design', 'Design crit', '2026-11-09', 14, 1], ['product', 'Hiring sync', '2026-11-10', 11, 0.5],
  ['design', 'Pricing page review', '2026-11-10', 15, 1], ['eng', 'Incident review: sync lag', '2026-11-11', 10, 1], ['design', 'Icon set handoff', '2026-11-11', 10.5, 1],
  ['product', 'Lunch with Alder Health', '2026-11-11', 12.5, 1.5], ['eng', 'Standup', '2026-11-12', 9, 0.5], ['product', '1:1 with Daniel', '2026-11-12', 11.5, 0.5],
  ['design', 'Mobile nav critique', '2026-11-12', 14, 1], ['product', 'Release notes draft', '2026-11-12', 16, 1.5], ['personal', 'Climbing', '2026-11-12', 18.5, 1.5],
  ['eng', 'Sprint demo', '2026-11-13', 10, 1], ['eng', 'Release go/no-go', '2026-11-13', 15, 0.5], ['personal', 'Farmers market', '2026-11-14', 9, 1.5],
  ['design', 'Sprint kickoff', '2026-11-16', 9.5, 1], ['product', 'Customer call: Northgate', '2026-11-18', 13, 1], ['product', 'Board prep', '2026-11-19', 15, 1.5],
  ['personal', 'Climbing', '2026-11-19', 18.5, 1.5], ['eng', 'Sprint retro', '2026-11-23', 10, 1], ['product', 'Roadmap review', '2026-11-24', 10, 1],
  ['product', 'OKR draft due', '2026-12-01', 17, 0.5], ['personal', 'Team holiday dinner', '2026-12-03', 19, 2],
]
const defaultEvents: CalendarEvent[] = RAW.map(([calendar, title, start, x, duration], i) =>
  typeof x === 'string' ? { id: `e${i}`, calendar, title, start, end: x } : { id: `e${i}`, calendar, title, start, hour: x, duration },
)

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const START = 7
const END = 22
const HOUR = 48
const ring = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'

type Ev = CalendarEvent & { s: Date; e: Date; t: number | null; d: number }
type Seg = { ev: Ev; a: number; b: number; lane: number; cl: boolean; cr: boolean }

function parse(s: string) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const diff = (a: Date, b: Date) => Math.round((a.getTime() - b.getTime()) / 864e5)
const same = (a: Date, b: Date) => diff(a, b) === 0
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
function fmt(h: number, long = false) {
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  const s = `${hh % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}`
  return s + (long ? (hh < 12 ? ' AM' : ' PM') : hh < 12 ? 'a' : 'p')
}
const plus = 'M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z'
const chevL = 'M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z'
const chevR = 'M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z'

function Icon({ d, className = 'size-4' }: { d: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" clipRule="evenodd" d={d} />
    </svg>
  )
}

export default function CalendarAppVariant1Dark({
  events: initialEvents = defaultEvents,
  today: todayIso = '2026-11-12',
  nowHour = 10.7,
  defaultView = 'month',
  user = { name: 'Maya Lindqvist', email: 'maya@alderhealth.com', initials: 'ML' },
  onCreateEvent,
  className = '',
}: CalendarAppVariant1DarkProps) {
  const TODAY = useMemo(() => parse(todayIso), [todayIso])
  const [list, setList] = useState<CalendarEvent[]>(initialEvents)
  const [view, setView] = useState<'month' | 'week'>(defaultView)
  const [focus, setFocus] = useState(TODAY)
  const [sel, setSel] = useState(TODAY)
  const [hidden, setHidden] = useState<Partial<Record<CalendarId, boolean>>>({})
  const [fresh, setFresh] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const weekRef = useRef<HTMLElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  const events: Ev[] = useMemo(
    () =>
      list.map((ev) => ({
        ...ev,
        s: parse(ev.start),
        e: parse(ev.end ?? ev.start),
        t: ev.hour ?? null,
        d: ev.duration ?? 0,
      })),
    [list],
  )
  const vis = (ev: Ev) => !hidden[ev.calendar]
  const timedOn = (d: Date) => events.filter((ev) => vis(ev) && ev.t !== null && same(ev.s, d)).sort((a, b) => (a.t ?? 0) - (b.t ?? 0))
  function lanes(ws: Date, n: number) {
    const ends: number[] = []
    const segs: Seg[] = events
      .filter((ev) => vis(ev) && ev.t === null && diff(ev.e, ws) >= 0 && diff(ev.s, add(ws, n - 1)) <= 0)
      .map((ev) => ({ ev, a: Math.max(0, diff(ev.s, ws)), b: Math.min(n - 1, diff(ev.e, ws)), lane: 0, cl: ev.s < ws, cr: ev.e > add(ws, n - 1) }))
      .sort((x, y) => x.a - y.a || y.b - y.a - (x.b - x.a))
    segs.forEach((g) => {
      let l = 0
      while (ends[l] !== undefined && ends[l] >= g.a) l++
      ends[l] = g.b
      g.lane = l
    })
    return { segs, n: ends.length }
  }

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(t)
  }, [toast])

  useLayoutEffect(() => {
    if (view !== 'week') return
    if (bodyRef.current) bodyRef.current.scrollTop = HOUR * 1.5
    const sec = weekRef.current
    if (sec) {
      const col = diff(TODAY, add(focus, -focus.getDay()))
      sec.scrollLeft = col > 0 && col < 7 ? ((col - 1) * (sec.scrollWidth - 56)) / 7 : 0
    }
  }, [view, focus, TODAY])

  function addEvent(d: Date) {
    let hour = 10
    while (timedOn(d).some((ev) => (ev.t ?? 0) < hour + 1 && (ev.t ?? 0) + ev.d > hour)) hour++
    const ev: CalendarEvent = { id: `new-${Date.now()}`, calendar: 'product', title: 'Untitled event', start: toIso(d), hour, duration: 1 }
    setList((l) => [...l, ev])
    setHidden((h) => ({ ...h, product: false }))
    setFresh(ev.id)
    setSel(d)
    setToast(`Untitled event added to ${DOW[d.getDay()]}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()} at ${fmt(hour, true)}`)
    onCreateEvent?.(ev)
  }

  function nav(dir: number, byMonth: boolean) {
    setFocus((f) => (byMonth ? new Date(f.getFullYear(), f.getMonth() + dir, 1) : add(f, dir * 7)))
  }

  function barEl(g: Seg, left: string, unit: string, mobile: boolean) {
    const inset = (g.cl ? 0 : 3) + (g.cr ? 0 : 3)
    return (
      <button
        key={`${g.ev.id}-${g.a}`}
        type="button"
        title={g.ev.title}
        className={`absolute z-10 truncate px-1.5 text-left text-[11px] leading-5 font-medium ${CALENDARS[g.ev.calendar][2]}${g.cl ? '' : ' rounded-l-md'}${g.cr ? '' : ' rounded-r-md'} ${
          mobile ? 'top-[calc(30px+var(--lane)*6px)] h-1 text-transparent md:top-[calc(30px+var(--lane)*22px)] md:h-5 md:text-inherit' : 'top-[calc(4px+var(--lane)*22px)] h-5'
        }`}
        style={{ '--lane': g.lane, left: `calc(${left} + ${g.a} * ${unit} + ${g.cl ? 0 : 3}px)`, width: `calc(${g.b - g.a + 1} * ${unit} - ${inset}px)` } as CSSProperties}
      >
        {g.ev.title}
      </button>
    )
  }

  const y = focus.getFullYear()
  const m = focus.getMonth()
  const first = new Date(y, m, 1)
  const ws = add(focus, -focus.getDay())
  const we = add(ws, 6)
  const title =
    view === 'month'
      ? `${MON[m]} ${y}`
      : `${MON[ws.getMonth()].slice(0, 3)} ${ws.getDate()} – ${ws.getMonth() === we.getMonth() ? '' : `${MON[we.getMonth()].slice(0, 3)} `}${we.getDate()}, ${we.getFullYear()}`
  const counts: Partial<Record<CalendarId, number>> = {}
  events.forEach((ev) => {
    if (ev.s.getMonth() === m || ev.e.getMonth() === m) counts[ev.calendar] = (counts[ev.calendar] ?? 0) + 1
  })
  const agenda = events
    .filter((ev) => vis(ev) && diff(sel, ev.s) >= 0 && diff(ev.e, sel) >= 0)
    .sort((a, b) => (a.t === null ? -1 : a.t) - (b.t === null ? -1 : b.t))

  function monthView() {
    const start = add(first, -first.getDay())
    const rows = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7)
    return Array.from({ length: rows }, (_, r) => {
      const rowStart = add(start, r * 7)
      const L = lanes(rowStart, 7)
      return (
        <div key={r} className="relative grid min-h-16 flex-1 grid-cols-7 border-b border-gray-800 last:border-b-0" style={{ '--lanes': L.n } as CSSProperties}>
          {Array.from({ length: 7 }, (_, c) => {
            const d = add(rowStart, c)
            const items = timedOn(d)
            const out = d.getMonth() !== m
            const isToday = same(d, TODAY)
            const num = isToday ? 'bg-violet-600 text-white' : same(d, sel) ? 'text-violet-300 ring-1 ring-violet-400 ring-inset' : out ? 'text-gray-500' : 'text-gray-300'
            return (
              <div
                key={c}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button')) return
                  setSel(d)
                  setFocus(d)
                }}
                className={`group min-w-0 border-r border-gray-800 px-1 pt-1 pb-1.5 last:border-r-0 ${out ? 'bg-gray-950/40' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${num}`} aria-current={isToday ? 'date' : undefined}>
                    {d.getDate()}
                  </span>
                  <button
                    type="button"
                    onClick={() => addEvent(d)}
                    aria-label={`Add event on ${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`}
                    className="hidden size-6 items-center justify-center rounded-md text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-gray-800 hover:text-gray-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none md:flex"
                  >
                    <Icon d={plus} className="size-3.5" />
                  </button>
                </div>
                <div className="mt-[calc(var(--lanes)*22px+2px)] hidden flex-col gap-px md:flex">
                  {items.slice(0, 3).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      title={ev.title}
                      className={`flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left text-[11px] hover:bg-gray-800${fresh === ev.id ? ' bg-violet-500/10 ring-1 ring-violet-500/40' : ''}`}
                    >
                      <span className={`size-1.5 shrink-0 rounded-full ${CALENDARS[ev.calendar][1]}`} />
                      <span className="shrink-0 text-gray-400 tabular-nums">{fmt(ev.t ?? 0)}</span>
                      <span className="truncate text-gray-200">{ev.title}</span>
                    </button>
                  ))}
                  {items.length > 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSel(d)
                        setFocus(d)
                        setView('week')
                      }}
                      className="rounded px-1 py-0.5 text-left text-[11px] font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100"
                    >
                      +{items.length - 3} more
                    </button>
                  )}
                </div>
                <div className="mt-[calc(var(--lanes)*6px+4px)] flex flex-wrap justify-center gap-0.5 md:hidden">
                  {items.slice(0, 4).map((ev) => (
                    <span key={ev.id} className={`size-1.5 rounded-full ${CALENDARS[ev.calendar][1]}`} />
                  ))}
                </div>
              </div>
            )
          })}
          {L.segs.map((g) => barEl(g, '0px', '100% / 7', true))}
        </div>
      )
    })
  }

  function weekView() {
    const L = lanes(ws, 7)
    const hours = Array.from({ length: END - START }, (_, i) => START + i)
    return (
      <div className="flex min-h-0 min-w-[720px] flex-1 flex-col">
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-gray-800">
          <div className="sticky left-0 z-20 bg-gray-900" />
          {Array.from({ length: 7 }, (_, c) => {
            const d = add(ws, c)
            return (
              <div key={c} className="flex items-baseline justify-center gap-1.5 border-l border-gray-800 py-2 text-xs">
                <span className="text-gray-400">{DOW[c]}</span>
                <span className={`flex size-6 items-center justify-center rounded-full font-medium tabular-nums ${same(d, TODAY) ? 'bg-violet-600 text-white' : 'text-gray-100'}`}>{d.getDate()}</span>
              </div>
            )
          })}
        </div>
        <div
          className="relative grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-gray-800"
          style={{ '--lanes': L.n, minHeight: 'calc(var(--lanes) * 22px + 8px)' } as CSSProperties}
        >
          <div className="sticky left-0 z-20 bg-gray-900 py-1.5 pr-2 text-right text-[11px] text-gray-400">All day</div>
          {Array.from({ length: 7 }, (_, c) => (
            <div key={c} className="border-l border-gray-800" />
          ))}
          {L.segs.map((g) => barEl(g, '56px', '(100% - 56px) / 7', false))}
        </div>
        <div ref={bodyRef} className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <div className="relative grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
            <div className="sticky left-0 z-20 bg-gray-900">
              {hours.map((h) => (
                <div key={h} className="relative h-12 border-b border-gray-800">
                  <span className="absolute -top-2 right-2 bg-gray-900 px-1 text-[11px] text-gray-400 tabular-nums">{h === START ? '' : fmt(h, true).replace(':00', '')}</span>
                </div>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-0 left-14">
              {hours.map((h) => (
                <div key={h} className="relative h-12 border-b border-gray-800" />
              ))}
            </div>
            {Array.from({ length: 7 }, (_, c) => {
              const d = add(ws, c)
              const isToday = same(d, TODAY)
              const items = timedOn(d)
              const layout = new Map<string, { col: number; n: number }>()
              let group: string[] = []
              let ends: number[] = []
              let gEnd = 0
              const close = () => {
                group.forEach((id) => layout.set(id, { col: layout.get(id)?.col ?? 0, n: ends.length }))
                group = []
                ends = []
              }
              items.forEach((ev) => {
                const t = ev.t ?? 0
                if (t >= gEnd) close()
                let i = 0
                while (ends[i] !== undefined && ends[i] > t) i++
                ends[i] = t + ev.d
                layout.set(ev.id, { col: i, n: 1 })
                group.push(ev.id)
                gEnd = Math.max(gEnd, t + ev.d)
              })
              close()
              return (
                <div key={c} className={`relative border-l border-gray-800${isToday ? ' bg-violet-500/5' : ''}`}>
                  {items.map((ev) => {
                    const t = ev.t ?? 0
                    const { col, n } = layout.get(ev.id) ?? { col: 0, n: 1 }
                    const w = 100 / n
                    const short = ev.d <= 0.5
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        title={ev.title}
                        className={`absolute flex overflow-hidden rounded-md border-l-2 px-2 text-left text-[11px] leading-4 ${short ? 'items-center gap-1.5' : 'flex-col py-1'} ${CALENDARS[ev.calendar][3]}${fresh === ev.id ? ' ring-2 ring-violet-500/40' : ''}`}
                        style={{ top: (t - START) * HOUR + 1, height: Math.max(22, ev.d * HOUR - 2), left: `calc(${col * w}% + 2px)`, width: `calc(${w}% - 4px)` }}
                      >
                        <span className="truncate font-medium">{ev.title}</span>
                        <span className="truncate opacity-75 tabular-nums">{short ? fmt(t, true) : `${fmt(t, true)} – ${fmt(t + ev.d, true)}`}</span>
                      </button>
                    )
                  })}
                  {isToday && (
                    <div className="pointer-events-none absolute inset-x-0 z-10 h-px bg-red-500" style={{ top: (nowHour - START) * HOUR }}>
                      <span className="absolute -top-1 -left-1 size-2 rounded-full bg-red-500" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  const miniDays = Array.from({ length: 42 }, (_, i) => add(first, i - first.getDay()))

  const defaultContent = (
    <>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-800 bg-gray-950 lg:flex">
        <div className="flex h-14 items-center gap-2 border-b border-gray-800 px-4">
          <span className="flex size-7 items-center justify-center rounded-lg bg-violet-600 text-white">
            <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 17 12 5l9 12h-5.5L12 12l-3.5 5H3Z" />
            </svg>
          </span>
          <span className="text-sm font-medium text-gray-100">Kestrel</span>
          <span className="ml-auto rounded-md border border-gray-800 bg-gray-900 px-1.5 py-0.5 font-mono text-[11px] text-gray-400">⌘K</span>
        </div>
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-100">
              {MON[m]} {y}
            </p>
            <div className="flex">
              <button type="button" onClick={() => nav(-1, true)} className={`rounded-md p-1 text-gray-400 hover:bg-gray-800 hover:text-gray-100 ${ring}`} aria-label="Previous month">
                <Icon d={chevL} />
              </button>
              <button type="button" onClick={() => nav(1, true)} className={`rounded-md p-1 text-gray-400 hover:bg-gray-800 hover:text-gray-100 ${ring}`} aria-label="Next month">
                <Icon d={chevR} />
              </button>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-7 text-center text-[11px] text-gray-400">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-y-0.5 text-center text-xs tabular-nums">
            {miniDays.map((d) => {
              const isToday = same(d, TODAY)
              const has = events.some((ev) => vis(ev) && diff(d, ev.s) >= 0 && diff(ev.e, d) >= 0)
              return (
                <button
                  key={toIso(d)}
                  type="button"
                  onClick={() => {
                    setSel(d)
                    setFocus(d)
                  }}
                  className={`relative mx-auto flex size-7 items-center justify-center rounded-full hover:bg-gray-800 ${ring} ${
                    isToday ? 'bg-violet-600 font-medium text-white hover:bg-violet-500' : same(d, sel) ? 'bg-gray-700 text-gray-100' : d.getMonth() !== m ? 'text-gray-500' : 'text-gray-300'
                  }`}
                >
                  {d.getDate()}
                  {has && !isToday && <span className="absolute bottom-0.5 size-0.5 rounded-full bg-current opacity-60" />}
                </button>
              )
            })}
          </div>
        </div>
        <div className="mt-6 px-4">
          <p className="text-xs font-medium text-gray-400">My calendars</p>
          <ul className="mt-2 flex flex-col gap-0.5">
            {(Object.keys(CALENDARS) as CalendarId[]).map((k) => (
              <li key={k}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!hidden[k]}
                  onClick={() => setHidden((h) => ({ ...h, [k]: !h[k] }))}
                  className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-gray-300 hover:bg-gray-800 ${ring}`}
                >
                  <span className={`flex size-3.5 items-center justify-center rounded ${hidden[k] ? 'border border-gray-700' : CALENDARS[k][1]}`}>
                    {!hidden[k] && (
                      <svg className="size-2.5 text-white" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  <span className={`flex-1 text-left ${hidden[k] ? 'text-gray-500' : ''}`}>{CALENDARS[k][0]}</span>
                  <span className="text-xs text-gray-400 tabular-nums">{counts[k] ?? 0}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-auto flex items-center gap-2.5 border-t border-gray-800 px-4 py-3">
          <span className="flex size-7 items-center justify-center rounded-full bg-violet-500/20 text-xs font-medium text-violet-300">{user.initials}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-100">{user.name}</p>
            <p className="truncate text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-800 px-4 py-3 sm:px-5 lg:h-14 lg:py-0">
          <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
            <h1 className="truncate text-base font-medium text-gray-100 tabular-nums">{title}</h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setSel(TODAY)
              setFocus(TODAY)
            }}
            className={`h-8 rounded-lg border border-gray-800 bg-gray-900 px-3 text-xs font-medium text-gray-300 hover:bg-gray-800/60 ${ring}`}
          >
            Today
          </button>
          <div className="flex rounded-lg border border-gray-800 bg-gray-900">
            <button type="button" onClick={() => nav(-1, view === 'month')} className={`rounded-l-lg px-2 text-gray-400 hover:bg-gray-800/60 hover:text-gray-100 ${ring}`} aria-label="Previous">
              <Icon d={chevL} className="size-4 h-8" />
            </button>
            <button type="button" onClick={() => nav(1, view === 'month')} className={`rounded-r-lg border-l border-gray-800 px-2 text-gray-400 hover:bg-gray-800/60 hover:text-gray-100 ${ring}`} aria-label="Next">
              <Icon d={chevR} className="size-4 h-8" />
            </button>
          </div>
          <div className="flex rounded-lg bg-gray-800 p-0.5" role="radiogroup" aria-label="Calendar view">
            {(['week', 'month'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                onClick={() => {
                  setView(v)
                  setFocus(sel)
                }}
                className={`h-7 rounded-md px-3 text-xs font-medium text-gray-400 capitalize aria-checked:bg-gray-900 aria-checked:text-gray-100 aria-checked:shadow-sm ${ring}`}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => addEvent(sel)}
            aria-label="New event"
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-medium text-white shadow-sm hover:bg-violet-500 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
          >
            <Icon d={plus} className="size-3.5" />
            <span className="hidden sm:inline">New event</span>
          </button>
        </div>

        {view === 'month' ? (
          <section className="flex min-h-0 flex-1 flex-col" aria-label="Month view">
            <div className="grid grid-cols-7 border-b border-gray-800 text-[11px] font-medium text-gray-400">
              {DOW.map((d) => (
                <span key={d} className="px-2 py-1.5">
                  {d}
                </span>
              ))}
            </div>
            <div className="flex min-h-0 flex-1 flex-col">{monthView()}</div>
            <div className="border-t border-gray-800 px-4 py-4 md:hidden">
              <p className="text-xs font-medium text-gray-400">
                {DOW[sel.getDay()]}, {MON[sel.getMonth()].slice(0, 3)} {sel.getDate()}
              </p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {agenda.length ? (
                  agenda.map((ev) => (
                    <li key={ev.id} className="flex items-center gap-2.5 text-sm">
                      <span className={`size-2 shrink-0 rounded-full ${CALENDARS[ev.calendar][1]}`} />
                      <span className="w-20 shrink-0 text-xs text-gray-400 tabular-nums">{ev.t === null ? 'All day' : fmt(ev.t, true)}</span>
                      <span className="truncate text-gray-100">{ev.title}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-gray-400">Nothing scheduled.</li>
                )}
              </ul>
            </div>
          </section>
        ) : (
          <section ref={weekRef} className="flex min-h-0 flex-1 flex-col overflow-x-auto" aria-label="Week view">
            {weekView()}
          </section>
        )}

        <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex justify-center sm:left-auto" role="status" aria-live="polite">
          {toast && <p className="pointer-events-auto rounded-lg bg-gray-100 px-3.5 py-2 text-xs text-gray-900 shadow-sm">{toast}</p>}
        </div>
      </main>
    </>
  )
  const content = defaultContent

  return <div className={`relative flex bg-gray-900 text-gray-100 lg:h-[max(720px,100vh)] ${className}`}>{content}</div>
}
