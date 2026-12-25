import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type AgentEdit = { label: string; from: string; to: string }

export type SharedDocAgentCursorVariant1DarkProps = {
  title?: string
  meta?: string
  agentName?: string
  humanName?: string
  /** Three scripted edits the agent makes in order; `from: ''` appends at the end of the last line. */
  edits?: [AgentEdit, AgentEdit, AgentEdit]
  autoStart?: boolean
  onKeep?: () => void
  className?: string
}

type Status = 'idle' | 'running' | 'stopped' | 'done' | 'kept' | 'undone'
type Caret = { left: number; top: number }

const DEFAULT_EDITS: [AgentEdit, AgentEdit, AgentEdit] = [
  { label: 'Fixing a typo', from: 'recieve', to: 'receive' },
  {
    label: 'Rewriting the third email note',
    from: 'The third email is kind of long and tries to do a lot of different things at once, which probably confuses people.',
    to: 'The third email covers billing, roles and integrations at once, so split it into two sends on day 5 and day 8.',
  },
  { label: 'Adding a measurement window', from: '', to: ', measured on workspaces created after March 1, 2027.' },
]

/**
 * Copy-and-own Tailwind component. A shared document where an AI agent edits like a teammate: its
 * labelled caret glides to a passage, selects it and types the replacement while a human caret reads
 * along elsewhere. Stop throws away the half-done edit; Keep or Undo settles the finished ones.
 */
export function SharedDocAgentCursorVariant1Dark({
  title = 'Onboarding emails, v2',
  meta = 'Target Feb 16, 2027',
  agentName = 'Claude',
  humanName = 'Priya Raman',
  edits = DEFAULT_EDITS,
  autoStart = true,
  onKeep,
  className,
}: SharedDocAgentCursorVariant1DarkProps) {
  const [texts, setTexts] = useState(() => edits.map((e) => e.from))
  const [selected, setSelected] = useState<number | null>(null)
  const [edited, setEdited] = useState([false, false, false])
  const [status, setStatus] = useState<Status>('idle')
  const [task, setTask] = useState(0)
  const [agentAt, setAgentAt] = useState<{ index: number; end: boolean; glide: boolean } | null>(null)
  const [agentCaret, setAgentCaret] = useState<Caret | null>(null)
  const [humanCaret, setHumanCaret] = useState<Caret | null>(null)
  const [spot, setSpot] = useState(0)
  const [flag, setFlag] = useState(true)
  const [layout, setLayout] = useState(0)
  const docRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const targets = useRef<(HTMLSpanElement | null)[]>([])
  const spots = useRef<(HTMLSpanElement | null)[]>([])
  const timers = useRef<number[]>([])
  const live = useRef(false)
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const halt = () => {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
  }

  const caretOf = (el: HTMLElement | null | undefined, end: boolean): Caret | null => {
    const doc = docRef.current
    if (!el || !doc) return null
    const d = doc.getBoundingClientRect()
    const rects = el.getClientRects()
    const box = end ? rects[rects.length - 1] : rects[0]
    if (!box) return null
    return { left: (end ? box.right : box.left) - d.left, top: box.top - d.top + (box.height - 24) / 2 }
  }
  useLayoutEffect(() => {
    if (agentAt) setAgentCaret(caretOf(targets.current[agentAt.index], agentAt.end))
    setHumanCaret(caretOf(spots.current[spot % 2], true))
  }, [agentAt, texts, spot, layout])
  // Re-measure when the web font lands or the width changes, so carets stay on their words.
  useEffect(() => {
    const bump = () => setLayout((n) => n + 1)
    document.fonts?.ready.then(bump)
    window.addEventListener('resize', bump)
    return () => window.removeEventListener('resize', bump)
  }, [])

  // The human teammate hops between two reading spots; her name folds to a dot when idle.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => !document.hidden && setSpot((s) => s + 1), 4200)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    setFlag(true)
    const id = window.setTimeout(() => setFlag(false), 1800)
    return () => window.clearTimeout(id)
  }, [spot])

  const type = (index: number, text: string, done: () => void) => {
    let k = 0
    const tick = () => {
      if (!live.current) return
      k++
      setTexts((t) => t.map((x, i) => (i === index ? text.slice(0, k) : x)))
      setAgentAt({ index, end: true, glide: false })
      if (k >= text.length) return later(done, 500)
      const c = text.charAt(k - 1)
      later(tick, c === ',' || c === '.' ? 220 : 28 + Math.random() * 55)
    }
    tick()
  }
  const run = (i: number) => {
    if (i >= edits.length) {
      live.current = false
      setStatus('done')
      return
    }
    setTask(i)
    const append = edits[i].from === ''
    setAgentAt({ index: i, end: append, glide: true })
    const next = () => {
      setEdited((e) => e.map((x, n) => x || n === i))
      later(() => run(i + 1), 500)
    }
    later(() => {
      if (append) return type(i, edits[i].to, next)
      setSelected(i)
      setAgentAt({ index: i, end: true, glide: true })
      later(() => {
        setSelected(null)
        setEdited((e) => e.map((x, n) => x || n === i))
        type(i, edits[i].to, next)
      }, 650)
    }, 900)
  }
  const reset = () => {
    halt()
    setTexts(edits.map((e) => e.from))
    setEdited([false, false, false])
    setSelected(null)
  }
  const start = (from: number) => {
    if (from === 0) reset()
    live.current = true
    setStatus('running')
    run(from)
  }
  const onStop = () => {
    if (status === 'running') {
      halt()
      live.current = false
      setTexts((t) => t.map((x, i) => (i === task ? edits[i].from : x)))
      setEdited((e) => e.map((x, i) => (i === task ? false : x)))
      setSelected(null)
      setStatus('stopped')
    } else if (status === 'stopped') start(task)
    else start(0)
  }

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTexts(edits.map((e) => e.to))
      setEdited([true, true, true])
      setTask(2)
      setAgentAt({ index: 2, end: true, glide: false })
      setStatus('done')
      return
    }
    if (!autoStart) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        later(() => start(0), 1000)
      },
      { threshold: 0.4 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      halt()
    }
  }, [])

  const activity =
    status === 'running'
      ? `${agentName} · ${edits[task].label}`
      : status === 'stopped'
        ? `Stopped · ${task} ${task === 1 ? 'edit' : 'edits'} kept`
        : status === 'done'
          ? `${agentName} · Done, 3 edits`
          : status === 'kept'
            ? 'Edits kept'
            : status === 'undone'
              ? 'Edits undone'
              : `${agentName} is reading`
  const showAgent = agentAt && agentCaret && status !== 'kept' && status !== 'undone'
  const target = (i: number) => (
    <span
      ref={(el) => {
        targets.current[i] = el
      }}
      className={`rounded-sm transition-colors duration-300 ${selected === i ? 'bg-violet-400/30' : edited[i] ? 'bg-violet-500/10' : ''}`}
    >
      {texts[i] || '​'}
    </span>
  )

  return (
    <section ref={rootRef} className={`overflow-hidden rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`} aria-label="Shared document with an AI collaborator">
      <header className="flex items-center justify-between gap-3 border-b border-gray-800 py-2 pr-2 pl-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex shrink-0 -space-x-1" role="list" aria-label="People in this document">
            <span role="listitem" className="relative flex size-6 items-center justify-center rounded-full bg-sky-500/20 text-[10px] font-medium text-sky-300 ring-2 ring-gray-900" title={humanName}>
              PR
            </span>
            <span role="listitem" className="relative flex size-6 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-medium text-emerald-300 ring-2 ring-gray-900" title="Jonah Lee">
              JL
            </span>
            <span role="listitem" className="relative flex size-6 items-center justify-center rounded-full bg-violet-400 text-gray-950 ring-2 ring-gray-900" title={`${agentName} (AI)`}>
              {status === 'running' && <span className="absolute -inset-[3px] rounded-full ring-1 ring-violet-600/50 motion-safe:animate-pulse" />}
              <svg className="size-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4zM12.5 10.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
              </svg>
              <span className="sr-only">{agentName}</span>
            </span>
          </div>
          <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-gray-400" aria-live="polite">
            <span className={`size-1.5 shrink-0 rounded-full ${status === 'running' ? 'bg-violet-400 motion-safe:animate-pulse' : 'bg-gray-600'}`} />
            <span className="truncate">{activity}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onStop}
          className="flex shrink-0 items-center gap-1.5 rounded-md border border-gray-800 px-2 py-1 text-xs font-medium text-gray-300 transition-colors hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
        >
          {status === 'running' ? (
            <svg className="size-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <rect x="3" y="3" width="10" height="10" rx="2" />
            </svg>
          ) : (
            <svg className="size-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M4.5 2.75v10.5L13 8z" />
            </svg>
          )}
          {status === 'running' ? 'Stop' : status === 'stopped' ? 'Resume' : status === 'idle' ? 'Start' : 'Replay'}
        </button>
      </header>

      <div ref={docRef} className="relative px-5 pt-7 pb-8 text-[15px] leading-7 text-gray-300 sm:px-10">
        <h1 className="text-xl font-medium tracking-tight text-gray-100">{title}</h1>
        <p className="mt-1 text-[13px] text-gray-400">
          <span
            ref={(el) => {
              spots.current[1] = el
            }}
          >
            {humanName}
          </span>{' '}
          · {meta}
        </p>
        <p className="mt-5">
          New workspaces get four emails over their first 14 days. Each one should point to{' '}
          <span
            ref={(el) => {
              spots.current[0] = el
            }}
          >
            a single next step
          </span>
          , and every link should land people exactly where the email promised.
        </p>
        <p className="mt-4">Admins who invite a teammate in the first week {target(0)} a short guide to roles and permissions.</p>
        <p className="mt-4">{target(1)}</p>
        <p className="mt-4">
          Goal: lift 14-day activation from 31% to 38%
          {target(2)}
        </p>

        {showAgent && (
          <div
            className="pointer-events-none absolute z-10"
            style={{ left: agentCaret.left, top: agentCaret.top, transition: agentAt.glide ? 'left 700ms cubic-bezier(.2,.7,.2,1), top 700ms cubic-bezier(.2,.7,.2,1)' : 'none' }}
            aria-hidden="true"
          >
            <span className="block h-6 w-0.5 rounded-full bg-violet-400" />
            <span className="absolute bottom-full left-0 mb-0.5 flex items-center gap-1 rounded-md rounded-bl-none bg-violet-400 py-px pr-1.5 pl-1 text-[11px] font-medium whitespace-nowrap text-white">
              <svg className="size-2.5" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4z" />
              </svg>
              {agentName}
            </span>
          </div>
        )}
        {humanCaret && (
          <div className="pointer-events-none absolute z-10 transition-[left,top] duration-700 ease-out motion-reduce:transition-none" style={humanCaret} aria-hidden="true">
            <span className="block h-6 w-0.5 rounded-full bg-sky-400" />
            <span className={`absolute bottom-full left-0 mb-0.5 rounded-md rounded-bl-none bg-sky-400 px-1.5 py-px text-[11px] font-medium whitespace-nowrap text-white transition-opacity duration-300 ${flag ? '' : 'opacity-0'}`}>
              {humanName.split(' ')[0]}
            </span>
            <span className="absolute -top-1 -left-[3px] size-2 rounded-full bg-sky-400" />
          </div>
        )}
      </div>

      {status === 'done' && (
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-800 py-2 pr-2 pl-4">
          <p className="flex items-center gap-2 text-[13px] text-gray-300">
            <span className="size-2 rounded-sm bg-violet-400/30" />
            {agentName} made 3 edits
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => (reset(), setStatus('undone'))}
              className="rounded-md px-2 py-1 text-xs font-medium text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
            >
              Undo all
            </button>
            <button
              type="button"
              onClick={() => (setEdited([false, false, false]), setStatus('kept'), onKeep?.())}
              className="rounded-md bg-violet-400 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
            >
              Keep edits
            </button>
          </div>
        </footer>
      )}
    </section>
  )
}
