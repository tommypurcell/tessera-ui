import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export type PromptVersion = { id: string; who: string; when: string; note: string; text: string }
export type PromptModel = { name: string; meta: string; ttft: number; rate: number; price: [number, number] }

export type PromptStudioVariant1DarkProps = {
  name?: string
  /** Newest first; the first entry is the draft being edited. `{{var}}` marks a variable. */
  versions?: PromptVersion[]
  defaultLive?: string
  variables?: Record<string, string>
  models?: PromptModel[]
  /** Builds the scripted reply from the sample values. Swap for your model call. */
  reply?: (vars: Record<string, string>) => string
  onShip?: (versionId: string) => void
  className?: string
}

type Diff = { kind: '=' | '-' | '+'; word: string }

const DEFAULT_VERSIONS: PromptVersion[] = [
  {
    id: 'v7',
    who: 'You',
    when: 'Just now',
    note: 'Word limit, next step, hand-off',
    text: 'You triage refund requests for {{store}}. Read the message from {{customer}} about order {{order_id}}. Reply in under 90 words: confirm what happened, say whether the refund qualifies under the 30-day policy, and give one clear next step. If the order is over {{limit}}, hand off to a person instead of deciding.',
  },
  {
    id: 'v6',
    who: 'Priya Raman',
    when: 'Dec 19',
    note: 'Policy check and escalation',
    text: 'You handle refund requests for {{store}}. Read the message from {{customer}} about order {{order_id}}. Reply in under 120 words, confirm what happened, and say whether the refund qualifies under the policy. If the order is over {{limit}}, escalate.',
  },
  { id: 'v5', who: 'Jonah Lee', when: 'Dec 11', note: 'Name and order number', text: 'You handle refund requests for {{store}}. Reply politely to {{customer}} about order {{order_id}} and explain the refund policy.' },
  { id: 'v4', who: 'Priya Raman', when: 'Nov 28', note: 'First draft', text: 'Answer refund questions for {{store}} customers. Be polite.' },
]
const DEFAULT_MODELS: PromptModel[] = [
  { name: 'Claude Haiku 4.5', meta: 'Fastest · $1 / $5 per M', ttft: 190, rate: 12, price: [1, 5] },
  { name: 'Claude Sonnet 4.5', meta: 'Balanced · $3 / $15 per M', ttft: 420, rate: 7, price: [3, 15] },
  { name: 'Claude Opus 4.1', meta: 'Most capable · $15 / $75 per M', ttft: 880, rate: 4, price: [15, 75] },
]
const DEFAULT_VARS = { store: 'Larkspur Outdoor', customer: 'Dana Whitfield', order_id: 'LK-20931', limit: '$400' }
const defaultReply = (v: Record<string, string>) =>
  `Hi ${v.customer.split(' ')[0]}, thanks for flagging order ${v.order_id}. It arrived 9 days late, so it qualifies for a full refund under our 30-day policy. I have started a refund of $86.40 to your original card, and you should see it within 3 to 5 business days. If anything arrived damaged, reply with a photo and we will sort it the same day. — ${v.store} Support`

function wordDiff(a: string, b: string): Diff[] {
  const A = a.split(' ')
  const B = b.split(' ')
  const T: number[][] = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0))
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1])
  const out: Diff[] = []
  for (let i = 0, j = 0; i < A.length || j < B.length; ) {
    if (i < A.length && j < B.length && A[i] === B[j]) out.push({ kind: '=', word: A[i++] }), j++
    else if (i < A.length && (j === B.length || T[i + 1][j] >= T[i][j + 1])) out.push({ kind: '-', word: A[i++] })
    else out.push({ kind: '+', word: B[j++] })
  }
  return out
}

const CHIP =
  'mx-px inline-flex items-baseline gap-1 rounded-md bg-violet-500/10 px-1.5 leading-6 text-violet-200 ring-1 ring-violet-500/30 transition-colors ring-inset hover:bg-violet-500/20 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'

/**
 * Copy-and-own Tailwind component. One card for a prompt template: variables render as chips with
 * sample values (click to edit), a model picker, Run test streams a scripted reply with latency,
 * token and cost stats, and a versions list ships or rolls back, with a diff against the live version.
 */
export function PromptStudioVariant1Dark({
  name = 'Refund triage',
  versions = DEFAULT_VERSIONS,
  defaultLive = 'v6',
  variables = DEFAULT_VARS,
  models = DEFAULT_MODELS,
  reply = defaultReply,
  onShip,
  className,
}: PromptStudioVariant1DarkProps) {
  const [vars, setVars] = useState<Record<string, string>>(variables)
  const [live, setLive] = useState(defaultLive)
  const [compare, setCompare] = useState(false)
  const [model, setModel] = useState(models[1] ?? models[0])
  const [menu, setMenu] = useState(false)
  const [editing, setEditing] = useState<{ key: string; value: string; left: number; top: number } | null>(null)
  const [output, setOutput] = useState<{ chunks: string[]; shown: number; started: number; ms: number } | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const draft = versions[0]
  const liveVersion = versions.find((v) => v.id === live) ?? versions[1]
  const liveIndex = versions.indexOf(liveVersion)
  const same = draft.text === liveVersion.text
  const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '')
  const tokens = Math.round(fill(draft.text).split(' ').length * 1.32)
  const running = !!output && output.shown < output.chunks.length

  // Stream the scripted reply at the chosen model's pace after its first-token delay.
  useEffect(() => {
    if (!output || !running) return
    const wait = output.shown === 0 ? model.ttft : 1000 / model.rate / 2 + Math.random() * 40
    const id = window.setTimeout(() => setOutput((o) => o && { ...o, shown: Math.min(o.chunks.length, o.shown + 1 + Math.floor(Math.random() * 2)), ms: Date.now() - o.started }), wait)
    return () => window.clearTimeout(id)
  }, [output, running])

  const run = () => {
    if (running) return
    setOutput({ chunks: reply(vars).match(/\S+\s*/g) ?? [], shown: 0, started: Date.now(), ms: 0 })
  }
  const word = (w: string, key: number): ReactNode => {
    const parts = w.split(/(\{\{\w+\}\})/)
    return parts.map((p, i) => {
      const m = p.match(/^\{\{(\w+)\}\}$/)
      if (!m) return p
      const k = m[1]
      return (
        <button
          key={`${key}-${i}`}
          type="button"
          className={CHIP}
          aria-label={`${k}: ${vars[k]}, edit sample value`}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            const box = boxRef.current?.getBoundingClientRect()
            if (!box) return
            setEditing({ key: k, value: vars[k], left: Math.max(8, Math.min(r.left - box.left, box.width - 248)), top: r.bottom - box.top + 6 })
            window.setTimeout(() => inputRef.current?.select(), 0)
          }}
        >
          <span className="font-mono text-[11px] text-violet-400">{k}</span>
          {vars[k]}
        </button>
      )
    })
  }
  const commit = () => {
    if (!editing) return
    setVars((v) => ({ ...v, [editing.key]: editing.value.trim() || v[editing.key] }))
    setEditing(null)
  }
  const ship = (id: string, verb: string) => {
    setLive(id)
    setFlash(id)
    setAnnounce(`${id} ${verb}`)
    onShip?.(id)
    window.setTimeout(() => setFlash(null), 1200)
  }
  const ops: Diff[] = compare && !same ? wordDiff(liveVersion.text, draft.text) : draft.text.split(' ').map((w) => ({ kind: '=', word: w }))
  const outTok = output ? Math.round(output.shown * 1.3) : 0
  const inTok = tokens + 164
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }

  return (
    <section onKeyDown={onKey} className={`grid overflow-hidden rounded-xl border border-gray-800 bg-gray-900 lg:grid-cols-[minmax(0,1fr)_15rem] ${className ?? ''}`} aria-label={`Prompt studio: ${name}`}>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-medium text-gray-100">{name}</h2>
            <span className="rounded-md bg-gray-800 px-1.5 py-0.5 text-[11px] font-medium text-gray-400">
              {draft.id} · {live === draft.id ? 'Live' : 'Draft'}
            </span>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenu((m) => !m)}
              aria-haspopup="listbox"
              aria-expanded={menu}
              className="flex items-center gap-1.5 rounded-md border border-gray-800 py-1 pr-1.5 pl-2 text-xs font-medium text-gray-300 transition-colors hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
            >
              <span className="size-1.5 rounded-full bg-violet-400" />
              {model.name}
              <svg className="size-3.5 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="m4.5 6.5 3.5 3.5 3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {menu && (
              <ul className="absolute top-full left-0 z-20 mt-1 w-60 rounded-lg border border-gray-800 bg-gray-900 p-1 shadow-sm shadow-black/40 sm:right-0 sm:left-auto" role="listbox" aria-label="Model">
                {models.map((m) => (
                  <li
                    key={m.name}
                    role="option"
                    tabIndex={0}
                    aria-selected={m === model}
                    onClick={() => (setModel(m), setMenu(false))}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ' ? (e.preventDefault(), setModel(m), setMenu(false)) : e.key === 'Escape' ? setMenu(false) : null)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-gray-800/60 focus:bg-gray-800/60"
                  >
                    <span>
                      <span className="block text-[13px] text-gray-100">{m.name}</span>
                      <span className="block text-[11px] text-gray-400">{m.meta}</span>
                    </span>
                    {m === model && (
                      <svg className="size-3.5 shrink-0 text-violet-400" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        <div ref={boxRef} className="relative border-b border-gray-800 px-4 pt-3 pb-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-gray-400">
              System prompt · <span className="tabular-nums">{tokens}</span> tokens
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-400">
              <span>Compare to {live}</span>
              <button
                type="button"
                role="switch"
                aria-checked={compare}
                onClick={() => setCompare((c) => !c)}
                className="group relative h-4 w-7 shrink-0 rounded-full bg-gray-700 transition-colors aria-checked:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
              >
                <span className="absolute top-0.5 left-0.5 size-3 rounded-full bg-gray-900 transition-transform group-aria-checked:translate-x-3" />
              </button>
            </label>
          </div>
          <div className="mt-2.5 text-[14px] leading-7 text-gray-200">
            {ops.map((o, i) => (
              <span key={i}>
                {o.kind === '-' ? (
                  <del className="rounded-sm bg-red-500/10 text-red-400 line-through decoration-red-400/70">{word(o.word, i)}</del>
                ) : o.kind === '+' ? (
                  <ins className="rounded-sm bg-green-500/10 text-green-300 no-underline">{word(o.word, i)}</ins>
                ) : (
                  word(o.word, i)
                )}{' '}
              </span>
            ))}
          </div>
          {compare && same && <p className="mt-1 text-xs text-gray-400">No changes from the live version.</p>}
          {editing && (
            <div className="absolute z-20 w-60 rounded-lg border border-gray-800 bg-gray-900 p-2.5 shadow-sm shadow-black/40" style={{ left: editing.left, top: editing.top }}>
              <label className="block font-mono text-[11px] text-gray-400" htmlFor="prompt-studio-var">
                {editing.key}
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  id="prompt-studio-var"
                  ref={inputRef}
                  value={editing.value}
                  onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                  onKeyDown={(e) => (e.key === 'Enter' ? (e.preventDefault(), commit()) : e.key === 'Escape' ? setEditing(null) : null)}
                  className="min-w-0 flex-1 rounded-md border-gray-800 px-2 py-1 text-[13px] text-gray-100 focus:border-violet-400 focus:ring-violet-400"
                  autoComplete="off"
                />
                <button type="button" onClick={commit} className="rounded-md bg-violet-400 px-2 text-xs font-medium text-white hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none">
                  Set
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="flex items-center gap-1.5 rounded-md bg-violet-400 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-violet-300 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
            >
              <svg className="size-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M4.5 2.75v10.5L13 8z" />
              </svg>
              {running ? 'Running…' : output ? 'Run again' : 'Run test'}
              <span className="hidden font-mono text-[11px] opacity-70 sm:inline">⌘↵</span>
            </button>
            <p className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-gray-400 tabular-nums" aria-live="polite">
              {output ? (
                <>
                  <span>{model.ttft} ms first token</span>
                  <span>{(output.ms / 1000).toFixed(1)} s</span>
                  <span>
                    {inTok} in · {outTok} out
                  </span>
                  {!running && <span>${((inTok * model.price[0] + outTok * model.price[1]) / 1e6).toFixed(4)}</span>}
                </>
              ) : (
                'Sample: late delivery'
              )}
            </p>
          </div>
          <div className="mt-3 min-h-[7.5rem] rounded-lg border border-gray-800 bg-gray-800/60 px-3 py-2.5 text-[13px] leading-6 text-gray-300">
            {output ? (
              <p className="text-gray-200">
                {output.chunks.slice(0, output.shown).join('')}
                {output.shown === 0 && <span className="inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-violet-400" />}
              </p>
            ) : (
              <p className="text-gray-500">Run the template against the sample message to see a reply.</p>
            )}
          </div>
        </div>
      </div>

      <aside className="border-t border-gray-800 lg:border-t-0 lg:border-l" aria-label="Versions">
        <p className="px-4 pt-3 pb-1 text-xs text-gray-400">Versions</p>
        <ul className="divide-y divide-gray-800 pb-1">
          {versions.map((v, i) => (
            <li key={v.id} className={`flex items-start justify-between gap-2 px-4 py-2.5 transition-colors duration-1000 ${flash === v.id ? 'bg-green-500/10' : ''}`}>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[13px] text-gray-100">
                  <span className="font-mono text-xs">{v.id}</span>
                  <span className="truncate">{v.note}</span>
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {v.who} · {v.when}
                </p>
              </div>
              {v.id === live ? (
                <span className="flex items-center gap-1 rounded-md bg-green-500/10 px-1.5 py-0.5 text-[11px] font-medium text-green-400">
                  <span className="size-1.5 rounded-full bg-green-400" />
                  Live
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => ship(v.id, i < liveIndex ? 'shipped to production' : 'is live again (rollback)')}
                  className="rounded-md border border-gray-800 px-2 py-0.5 text-[11px] font-medium text-gray-300 transition-colors hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                >
                  {i < liveIndex ? 'Ship' : 'Rollback'}
                </button>
              )}
            </li>
          ))}
        </ul>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      </aside>
    </section>
  )
}
