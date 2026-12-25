import { useEffect, useRef, useState, type FormEvent } from 'react'

export type SpecSection = { id: string; heading: string; text: string }

export type AiSidePanelVariant1DarkProps = {
  title?: string
  meta?: string
  sections?: SpecSection[]
  /** Scripted edits the assistant proposes, keyed by section id. Swap for your model call. */
  edits?: Record<string, string>
  /** Scripted answers: first line is the lead, the rest render as bullets. */
  answers?: Record<'summary' | 'open' | 'explain' | 'none', string[]>
  defaultOpen?: boolean
  onApply?: (sectionId: string, text: string) => void
  className?: string
}

type Message =
  | { id: number; role: 'user'; text: string; quote?: string }
  | { id: number; role: 'answer'; lines: string[] }
  | { id: number; role: 'edit'; section: string; lead: string; status: 'pending' | 'applied' | 'skipped' | 'undone'; previous?: string }

type Diff = { kind: '=' | '-' | '+'; word: string }

const DEFAULT_SECTIONS: SpecSection[] = [
  { id: 'summary', heading: 'Summary', text: 'Auto-assignment routes each new conversation in a shared inbox to the teammate with the fewest open threads, so that nothing ends up waiting in an unowned queue.' },
  {
    id: 'problem',
    heading: 'Problem',
    text: 'Right now, conversations that come in to shared inboxes sit there unassigned until someone on the team notices them and decides to pick them up by hand, which in practice means the median first response is 3 h 40 min and around 18% of threads are not picked up by anyone on the same day.',
  },
  { id: 'goals', heading: 'Goals', text: 'Make response times better and make sure fewer conversations get missed.' },
  { id: 'rollout', heading: 'Rollout', text: 'Beta for 40 workspaces on January 12, 2027. General availability on February 2, as long as the reassignment rate stays under 8% during the beta.' },
]
const DEFAULT_EDITS: Record<string, string> = {
  problem: 'Right now, conversations in shared inboxes sit unassigned until someone picks them up by hand, so the median first response is 3 h 40 min and 18% of threads are not picked up on the same day.',
  goals: 'Cut the median first response from 3 h 40 min to under 1 h, and same-day unassigned threads from 18% to under 3%, by March 2027.',
  summary: 'Auto-assignment routes each new shared inbox conversation to the teammate with the fewest open threads, so nothing waits in an unowned queue.',
  rollout: 'Beta for 40 workspaces on January 12, 2027. General availability on February 2 if reassignment stays under 8%.',
}
const DEFAULT_ANSWERS: Record<'summary' | 'open' | 'explain' | 'none', string[]> = {
  summary: [
    'This spec adds auto-assignment to shared inboxes:',
    'New conversations go to the teammate with the fewest open threads, skipping anyone set to away.',
    'Today the median first response is 3 h 40 min and 18% of threads wait all day.',
    'Beta opens to 40 workspaces on January 12, 2027; GA follows on February 2 if reassignment stays under 8%.',
  ],
  open: ['Two things the page leaves open:', 'Goals has no numbers yet, so the beta has nothing to be measured against.', 'The 12-thread cap is off by default, and the page does not say who can turn it on.'],
  explain: ['That passage sets the baseline the feature has to beat.', 'It is the only place the page states today’s numbers, so the Goals section should reuse them.'],
  none: ['This page does not cover that.', 'The closest section is Rules, which lists the three assignment defaults.'],
}
const IDLE_CHIPS = [
  ['Summarize this page', 'summary'],
  ['Tighten the problem', 'edit:problem'],
  ['Make goals measurable', 'edit:goals'],
  ['What is still open?', 'open'],
]
const PICKED_CHIPS = [
  ['Tighten this', 'edit:sel'],
  ['Explain this', 'explain'],
]
const RULES = [
  ['Round robin by open threads', 'All inboxes', 'On'],
  ['Skip teammates set to away', 'All inboxes', 'On'],
  ['Cap at 12 open threads', 'Support, Billing', 'Off'],
]

function wordDiff(a: string, b: string): Diff[] {
  const A = a.split(' ')
  const B = b.split(' ')
  const T: number[][] = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0))
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1])
  const raw: Diff[] = []
  for (let i = 0, j = 0; i < A.length || j < B.length; ) {
    if (i < A.length && j < B.length && A[i] === B[j]) raw.push({ kind: '=', word: A[i++] }), j++
    else if (i < A.length && (j === B.length || T[i + 1][j] >= T[i][j + 1])) raw.push({ kind: '-', word: A[i++] })
    else raw.push({ kind: '+', word: B[j++] })
  }
  for (let i = 1; i < raw.length - 1; i++)
    if (raw[i].kind === '=' && raw[i].word.length <= 3 && raw[i - 1].kind !== '=' && raw[i + 1].kind !== '=') raw.splice(i, 1, { kind: '-', word: raw[i].word }, { kind: '+', word: raw[i].word })
  const out: Diff[] = []
  let run: Diff[] = []
  for (const d of [...raw, { kind: '=', word: '' } as Diff]) {
    if (d.kind !== '=') {
      run.push(d)
      continue
    }
    out.push(...run.filter((r) => r.kind === '-'), ...run.filter((r) => r.kind === '+'))
    run = []
    if (d.word) out.push(d)
  }
  return out
}

const Spark = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4zM12.5 10.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
  </svg>
)
const GHOST_BTN = 'rounded-md px-2 py-1 text-xs font-medium text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'

/**
 * Copy-and-own Tailwind component. A product spec with an assistant docked on the right: it
 * summarises the page, answers about a selected passage, and proposes edits as word-diff cards you
 * apply or skip; applied edits flash into the page. The panel collapses; chips suggest questions.
 */
export function AiSidePanelVariant1Dark({
  title = 'Shared inbox: auto-assignment',
  meta = 'Priya Raman · Updated Dec 18, 2026',
  sections = DEFAULT_SECTIONS,
  edits = DEFAULT_EDITS,
  answers = DEFAULT_ANSWERS,
  defaultOpen = true,
  onApply,
  className,
}: AiSidePanelVariant1DarkProps) {
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries(sections.map((s) => [s.id, s.text])))
  const [messages, setMessages] = useState<Message[]>([])
  const [streamed, setStreamed] = useState<Record<number, number>>({})
  const [thinking, setThinking] = useState(false)
  const [picked, setPicked] = useState<{ quote: string; section: string } | null>(null)
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(defaultOpen)
  const [flash, setFlash] = useState<string | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const nextId = useRef(1)
  const heading = (id: string) => sections.find((s) => s.id === id)?.heading ?? id

  const words = (m: Message) => (m.role === 'answer' ? m.lines.join(' ').split(' ').length : m.role === 'edit' ? m.lead.split(' ').length : 0)
  const last = messages[messages.length - 1]
  const streaming = !!last && last.role !== 'user' && (streamed[last.id] ?? 0) < words(last)
  const busy = thinking || streaming

  // Reveal the newest assistant message a word at a time.
  useEffect(() => {
    if (!last || !streaming) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const id = window.setTimeout(() => setStreamed((s) => ({ ...s, [last.id]: reduced ? words(last) : (s[last.id] ?? 0) + 1 })), 28 + Math.random() * 45)
    return () => window.clearTimeout(id)
  }, [last, streamed])
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [messages, streamed, thinking])

  const ask = (question: string, intent: string) => {
    if (busy) return
    const quote = picked
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: question, quote: quote?.quote }])
    setPicked(null)
    setThinking(true)
    window.setTimeout(() => {
      setThinking(false)
      const target = intent === 'edit:sel' ? quote?.section ?? 'problem' : intent.startsWith('edit:') ? intent.slice(5) : ''
      const id = nextId.current++
      setMessages((m) => [
        ...m,
        target
          ? { id, role: 'edit', section: target, status: 'pending', lead: target === 'goals' ? 'Goals has no numbers. This reuses the baseline from Problem:' : `Here is a tighter version of ${heading(target)}:` }
          : { id, role: 'answer', lines: answers[intent as keyof typeof answers] ?? answers.none },
      ])
    }, 650)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = draft.trim()
    const l = v.toLowerCase()
    if (!v) return
    setDraft('')
    ask(v, picked && /tight|short|rewrite|clear|edit/.test(l) ? 'edit:sel' : picked ? 'explain' : /summar|overview/.test(l) ? 'summary' : /goal|measur|metric/.test(l) ? 'edit:goals' : /tight|problem/.test(l) ? 'edit:problem' : /open|risk|question|missing/.test(l) ? 'open' : 'none')
  }
  const settle = (msg: Extract<Message, { role: 'edit' }>, status: 'applied' | 'skipped' | 'undone') => {
    if (status === 'applied') {
      setMessages((m) => m.map((x) => (x.id === msg.id ? { ...msg, status, previous: text[msg.section] } : x)))
      setText((t) => ({ ...t, [msg.section]: edits[msg.section] }))
      onApply?.(msg.section, edits[msg.section])
      setFlash(msg.section)
      window.setTimeout(() => setFlash(null), 1400)
    } else {
      if (status === 'undone' && msg.previous) setText((t) => ({ ...t, [msg.section]: msg.previous as string }))
      setMessages((m) => m.map((x) => (x.id === msg.id ? { ...msg, status } : x)))
    }
  }
  const onPageMouseUp = () => {
    const sel = window.getSelection()
    const t = sel?.toString().trim()
    const node = sel?.anchorNode?.parentElement?.closest('[data-sec]')
    if (!t || !node) return
    setPicked({ quote: `“${t}”`, section: node.getAttribute('data-sec') ?? '' })
    setOpen(true)
  }

  const label = (
    <p className="mb-1 flex items-center gap-1.5 text-xs text-gray-400">
      <Spark className="size-3 text-violet-400" />
      Assistant
    </p>
  )
  const chips = picked ? PICKED_CHIPS : IDLE_CHIPS

  return (
    <section className={`flex flex-col overflow-hidden rounded-xl border border-gray-800 bg-gray-900 lg:h-[640px] lg:flex-row ${className ?? ''}`} aria-label="Spec with assistant panel">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="hidden text-gray-400 sm:inline">Specs</span>
            <span className="hidden text-gray-600 sm:inline" aria-hidden="true">
              /
            </span>
            <span className="truncate font-medium text-gray-100">Shared inbox auto-assignment</span>
            <span className="ml-1 shrink-0 rounded-md bg-gray-800 px-1.5 py-0.5 text-[11px] font-medium text-gray-400">Draft</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-100 aria-expanded:text-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
          >
            <Spark className="size-3.5" />
            Assistant
          </button>
        </header>
        <article className="flex-1 overflow-y-auto px-5 py-7 text-[14px] leading-6 text-gray-300 sm:px-10" onMouseUp={onPageMouseUp}>
          <h1 className="text-xl font-medium tracking-tight text-gray-100">{title}</h1>
          <p className="mt-1 text-[13px] text-gray-400">{meta}</p>
          {sections.map((s) => (
            <div key={s.id}>
              {s.id === 'rollout' && (
                <>
                  <h2 className="mt-5 text-[13px] font-medium text-gray-100">Rules</h2>
                  <table className="mt-2 w-full text-left text-[13px]">
                    <thead className="text-xs text-gray-400">
                      <tr className="border-b border-gray-800">
                        <th className="py-1.5 font-normal">Rule</th>
                        <th className="hidden py-1.5 font-normal sm:table-cell">Applies to</th>
                        <th className="py-1.5 text-right font-normal">Default</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {RULES.map((r) => (
                        <tr key={r[0]}>
                          <td className="py-2 text-gray-100">{r[0]}</td>
                          <td className="hidden py-2 sm:table-cell">{r[1]}</td>
                          <td className="py-2 text-right">{r[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              <h2 className={`${s.id === 'summary' ? 'mt-6' : 'mt-5'} text-[13px] font-medium text-gray-100`}>{s.heading}</h2>
              <p data-sec={s.id} className={`-mx-2 mt-1.5 rounded-md px-2 transition-colors duration-1000 ${flash === s.id ? 'bg-violet-500/10' : ''}`}>
                {text[s.id]}
              </p>
            </div>
          ))}
        </article>
      </div>

      <aside
        className={`shrink-0 overflow-hidden border-t border-gray-800 transition-[width] duration-300 ease-out motion-reduce:transition-none lg:border-t-0 lg:border-l ${open ? 'lg:w-[22rem]' : 'hidden lg:block lg:w-0 lg:border-l-0'}`}
        aria-label="Assistant"
      >
        <div className="flex h-full flex-col lg:w-[22rem]">
          <div className="flex items-center justify-between gap-2 border-b border-gray-800 px-4 py-2.5">
            <div className="flex items-center gap-2 text-[13px]">
              <span className="flex size-5 items-center justify-center rounded-md bg-violet-500/10 text-violet-400">
                <Spark className="size-3" />
              </span>
              <span className="font-medium text-gray-100">Assistant</span>
              <span className="text-xs text-gray-400">Reads this page</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Collapse assistant"
              aria-expanded={open}
              className="flex size-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
            >
              <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <rect x="2" y="2.75" width="12" height="10.5" rx="2" />
                <path d="M10 2.75v10.5M6 6.5 7.5 8 6 9.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div ref={logRef} className="flex min-h-[18rem] flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 max-lg:max-h-[30rem]" aria-live="polite">
            {!messages.length && (
              <div className="mt-auto">
                <p className="text-[13px] font-medium text-gray-100">Ask about this spec</p>
                <p className="mt-0.5 text-xs text-gray-400">Answers come from this page. Edits wait for your review.</p>
              </div>
            )}
            {messages.map((m) => {
              if (m.role === 'user')
                return (
                  <div key={m.id} className="ml-8 self-end rounded-lg bg-gray-800 px-3 py-2">
                    {m.quote && <p className="mb-1 truncate border-l-2 border-gray-800 pl-2 text-xs text-gray-400">{m.quote}</p>}
                    <p className="text-[13px] leading-5 text-gray-100">{m.text}</p>
                  </div>
                )
              let budget = streamed[m.id] ?? 0
              const take = (s: string) => {
                const w = s.split(' ')
                const out = w.slice(0, Math.max(0, budget)).join(' ')
                budget -= w.length
                return out
              }
              if (m.role === 'answer') {
                const lead = take(m.lines[0])
                const bullets = m.lines.slice(1).map(take)
                return (
                  <div key={m.id}>
                    {label}
                    <p className="text-[13px] leading-5 text-gray-100">{lead}</p>
                    <ul className="mt-1.5 space-y-1 text-[13px] leading-5 text-gray-300">
                      {bullets.map((b, i) =>
                        b ? (
                          <li key={i} className="flex gap-2 before:mt-2 before:size-1 before:shrink-0 before:rounded-full before:bg-gray-400">
                            <span>{b}</span>
                          </li>
                        ) : null,
                      )}
                    </ul>
                  </div>
                )
              }
              const lead = take(m.lead)
              const ready = budget >= 0
              const ops = wordDiff(m.status === 'applied' && m.previous ? m.previous : text[m.section], edits[m.section])
              return (
                <div key={m.id}>
                  {label}
                  <p className="mb-2 text-[13px] leading-5 text-gray-100">{lead}</p>
                  <div className={`overflow-hidden rounded-lg border border-gray-800 transition-opacity duration-300 ${ready ? '' : 'opacity-0'}`}>
                    <div className="flex items-center justify-between border-b border-gray-800 px-3 py-1.5 text-xs">
                      <span className="font-medium text-gray-100">Edit · {heading(m.section)}</span>
                      <span className="font-mono tabular-nums">
                        <span className="text-green-400">+{ops.filter((o) => o.kind === '+').length}</span> <span className="text-red-400">−{ops.filter((o) => o.kind === '-').length}</span>
                      </span>
                    </div>
                    <p className="px-3 py-2.5 text-[13px] leading-6 text-gray-300">
                      {ops.map((o, i) => (
                        <span key={i}>
                          {o.kind === '-' ? (
                            <del className="rounded-sm bg-red-500/10 text-red-400 line-through decoration-red-400/70">{o.word}</del>
                          ) : o.kind === '+' ? (
                            <ins className="rounded-sm bg-green-500/10 text-green-300 no-underline">{o.word}</ins>
                          ) : (
                            o.word
                          )}{' '}
                        </span>
                      ))}
                    </p>
                    <div className="flex items-center justify-end gap-1.5 border-t border-gray-800 px-2 py-1.5">
                      {m.status === 'pending' ? (
                        <>
                          <button type="button" className={GHOST_BTN} onClick={() => settle(m, 'skipped')}>
                            Skip
                          </button>
                          <button
                            type="button"
                            onClick={() => settle(m, 'applied')}
                            className="rounded-md bg-violet-400 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                          >
                            Apply edit
                          </button>
                        </>
                      ) : m.status === 'applied' ? (
                        <>
                          <span className="mr-auto flex items-center gap-1.5 pl-1 text-xs text-green-400">
                            <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Applied to {heading(m.section)}
                          </span>
                          <button type="button" className={GHOST_BTN} onClick={() => settle(m, 'undone')}>
                            Undo
                          </button>
                        </>
                      ) : (
                        <span className="mr-auto pl-1 text-xs text-gray-400">{m.status === 'skipped' ? 'Skipped' : 'Undone'}</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            {thinking && (
              <div>
                {label}
                <p className="flex items-center gap-1 text-xs text-gray-400">
                  <span className="size-1 animate-pulse rounded-full bg-gray-400" />
                  Reading the page…
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-gray-800 p-3">
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {chips.map(([chip, intent]) => (
                <button
                  key={chip}
                  type="button"
                  disabled={busy}
                  onClick={() => ask(chip, intent)}
                  className="rounded-full border border-gray-800 px-2.5 py-1 text-xs text-gray-300 transition-colors hover:bg-gray-800/60 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="rounded-lg border border-gray-800 bg-gray-900 focus-within:border-violet-400 focus-within:ring-1 focus-within:ring-violet-400">
              {picked && (
                <div className="mx-2 mt-2 flex items-center gap-1.5 rounded-md bg-gray-800/60 py-1 pr-1 pl-2 text-xs text-gray-400">
                  <span className="min-w-0 flex-1 truncate">{picked.quote}</span>
                  <button type="button" onClick={() => setPicked(null)} className="flex size-5 items-center justify-center rounded text-gray-500 hover:bg-gray-700 hover:text-gray-300" aria-label="Remove selected passage">
                    <svg className="size-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m4.5 4.5 7 7m0-7-7 7" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] text-gray-100 placeholder:text-gray-500 focus:ring-0"
                  placeholder={picked ? 'Ask about the selection' : 'Ask about this page'}
                  aria-label="Ask the assistant"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  className="flex size-7 shrink-0 items-center justify-center rounded-md bg-violet-400 text-gray-950 transition-colors hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                    <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </form>
          </div>
        </div>
      </aside>
    </section>
  )
}
