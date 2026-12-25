import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export type RewriteCommand = 'shorten' | 'expand' | 'tone'

export type InlineAiRewriteVariant1DarkProps = {
  title?: string
  breadcrumb?: string
  author?: string
  initials?: string
  /** Paragraphs, each a list of sentences that can be selected and rewritten. */
  paragraphs?: string[][]
  /** Scripted rewrites per sentence (flattened order): [shorten, expand, fix tone]. Swap for your model call. */
  rewrites?: [string, string, string][]
  /** The unfinished last line and the ghost suggestions Tab accepts, in order. */
  draftLine?: string
  ghosts?: string[]
  /** Runs the whole select, prompt, stream and accept flow once when first visible. */
  autoplay?: boolean
  onChange?: (sentences: string[]) => void
  className?: string
}

type Op = { kind: '=' | '-' | '+'; word: string; hunk: number }
type Mode = 'idle' | 'prompt' | 'busy' | 'review'

const DEFAULT_PARAGRAPHS = [
  [
    'Starting February 2, drivers will collect returns on the same route as deliveries.',
    'This means that customers will no longer have to drive to a depot or wait in for a separate courier window, which in the past has been the number one complaint we have received in support tickets about returns.',
    'We expect the change to cut return pickup costs by about 30%.',
  ],
  ['The pilot runs in Leeds and Bristol for six weeks.', 'If on-time pickups stay above 95%, we expand to all 14 depots in March.'],
]
const DEFAULT_REWRITES: [string, string, string][] = [
  [
    'From February 2, drivers will collect returns on their delivery routes.',
    'Starting February 2, drivers will collect returns on the same route as deliveries, so a pickup adds a stop rather than a new trip.',
    'From February 2, our drivers will pick up returns on the same route as deliveries.',
  ],
  [
    'Customers will no longer have to drive to a depot or wait in for a courier window, the top complaint in support tickets about returns.',
    'This means customers will no longer have to drive to a depot or wait in for a separate courier window, which has been the top returns complaint in support for three quarters running.',
    'Customers won’t need to drive to a depot or wait in for a separate courier window anymore, the most common returns complaint we hear in support.',
  ],
  ['We expect pickup costs to drop about 30%.', 'We expect the change to cut return pickup costs by about 30%, roughly £210,000 a year at current volumes.', 'We’re aiming to cut return pickup costs by about 30%.'],
  ['The six-week pilot runs in Leeds and Bristol.', 'The pilot runs in Leeds and Bristol for six weeks, covering about 1,900 returns a week across 38 routes.', 'We’ll pilot this in Leeds and Bristol for six weeks.'],
  [
    'Above 95% on-time pickups, we expand to all 14 depots in March.',
    'If on-time pickups stay above 95% and stop times rise by under two minutes, we expand to all 14 depots in March.',
    'If on-time pickups hold above 95%, we’ll roll out to all 14 depots in March.',
  ],
]
const COMMANDS: { id: RewriteCommand; label: string }[] = [
  { id: 'shorten', label: 'Shorten' },
  { id: 'expand', label: 'Expand' },
  { id: 'tone', label: 'Fix tone' },
]

/** Word-level LCS diff grouped into changes; a short kept word between two changes folds into one. */
function wordDiff(a: string, b: string): Op[] {
  const A = a.split(' ')
  const B = b.split(' ')
  const T: number[][] = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0))
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1])
  const raw: [Op['kind'], string][] = []
  for (let i = 0, j = 0; i < A.length || j < B.length; ) {
    if (i < A.length && j < B.length && A[i] === B[j]) raw.push(['=', A[i++]]), j++
    else if (i < A.length && (j === B.length || T[i + 1][j] >= T[i][j + 1])) raw.push(['-', A[i++]])
    else raw.push(['+', B[j++]])
  }
  for (let i = 1; i < raw.length - 1; i++)
    if (raw[i][0] === '=' && raw[i][1].length <= 3 && raw[i - 1][0] !== '=' && raw[i + 1][0] !== '=') raw.splice(i, 1, ['-', raw[i][1]], ['+', raw[i][1]])
  const out: Op[] = []
  let run: [Op['kind'], string][] = []
  let hunk = -1
  const flush = () => {
    if (!run.length) return
    hunk++
    ;[...run.filter((o) => o[0] === '-'), ...run.filter((o) => o[0] === '+')].forEach(([kind, word]) => out.push({ kind, word, hunk }))
    run = []
  }
  raw.forEach((o) => (o[0] === '=' ? (flush(), out.push({ kind: '=', word: o[1], hunk: -1 })) : run.push(o)))
  flush()
  return out
}

const Spark = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4zM12.5 10.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
  </svg>
)
const ACT = 'inline-flex size-5 items-center justify-center rounded border border-gray-800 bg-gray-900 transition-colors focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'
const CHIP = 'rounded-md border border-gray-800 px-2 py-1 text-xs font-medium text-gray-300 transition-colors hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'

/**
 * Copy-and-own Tailwind component. A document editor with AI rewrite in place: select a sentence,
 * press ⌘K (or the floating pill), pick Shorten / Expand / Fix tone, and the rewrite streams in as a
 * word diff you accept or reject per change. Tab accepts ghost suggestions at the end of the draft.
 */
export function InlineAiRewriteVariant1Dark({
  title = 'Returns pickup: Q1 plan',
  breadcrumb = 'Operations',
  author = 'Maya Okafor · Updated Jan 8, 2026',
  initials = 'MO',
  paragraphs = DEFAULT_PARAGRAPHS,
  rewrites = DEFAULT_REWRITES,
  draftLine = 'Ops will brief drivers the week of January 19',
  ghosts = [' and share the updated route sheets by Friday.', ' Support gets a pickup macro the same week.'],
  autoplay = true,
  onChange,
  className,
}: InlineAiRewriteVariant1DarkProps) {
  const [sentences, setSentences] = useState(() => paragraphs.flat())
  const [selected, setSelected] = useState(-1)
  const [mode, setMode] = useState<Mode>('idle')
  const [instruction, setInstruction] = useState('')
  const [ops, setOps] = useState<Op[]>([])
  const [shown, setShown] = useState(0)
  const [resolved, setResolved] = useState<Record<number, 'keep' | 'drop'>>({})
  const [typed, setTyped] = useState(draftLine)
  const [ghostIndex, setGhostIndex] = useState(0)
  const [ghostVisible, setGhostVisible] = useState(true)
  const docRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const demo = useRef(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  const hunks = new Set(ops.filter((o) => o.hunk >= 0).map((o) => o.hunk))
  const open = [...hunks].filter((h) => !resolved[h])
  const ghost = ghostVisible && ghostIndex < ghosts.length ? ghosts[ghostIndex] : ''
  const words = [title, author, ...sentences, typed].join(' ').trim().split(/\s+/).length

  const select = (i: number) => {
    if (mode === 'busy' || mode === 'review') return
    setSelected(i)
    setMode('idle')
  }
  const openPrompt = (i = selected) => {
    if (i < 0) return
    setSelected(i)
    setInstruction('')
    setMode('prompt')
    if (!demo.current) window.setTimeout(() => inputRef.current?.focus(), 0)
  }
  const run = (command: RewriteCommand) => {
    if (selected < 0) return
    const k = command === 'expand' ? 1 : command === 'tone' ? 2 : 0
    setOps(wordDiff(sentences[selected], rewrites[selected][k]))
    setResolved({})
    setShown(0)
    setMode('busy')
  }
  // Stream the diff in: removals strike through, insertions type in word by word.
  useEffect(() => {
    if (mode !== 'busy') return
    if (shown >= ops.length) return setMode('review')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const op = ops[shown]
    const id = window.setTimeout(() => setShown((n) => n + 1), reduced ? 0 : op.kind === '=' ? 14 : op.kind === '-' ? 55 : 50 + Math.random() * 60)
    return () => window.clearTimeout(id)
  }, [mode, shown, ops])

  // Once every change is decided, write the sentence back as plain text.
  useEffect(() => {
    if (mode !== 'review' || open.length) return
    const text = ops
      .filter((o) => o.kind === '=' || (o.kind === '+' ? resolved[o.hunk] === 'keep' : resolved[o.hunk] === 'drop'))
      .map((o) => o.word)
      .join(' ')
    const next = sentences.map((s, i) => (i === selected ? text : s))
    setSentences(next)
    onChange?.(next)
    setOps([])
    setSelected(-1)
    setMode('idle')
  }, [mode, open.length])

  const decideAll = (choice: 'keep' | 'drop') => setResolved(Object.fromEntries([...hunks].map((h) => [h, resolved[h] ?? choice])))
  const takeGhost = () => {
    if (!ghost) return false
    setTyped((t) => t + ghost)
    setGhostVisible(false)
    setGhostIndex((n) => n + 1)
    window.setTimeout(() => setGhostVisible(true), 900)
    return true
  }
  const stop = () => decideAll('drop')
  // The demo's timers fire later, so they read the latest handlers through a ref.
  const latest = useRef({ decideAll, takeGhost })
  latest.current = { decideAll, takeGhost }

  const onDocKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      openPrompt(selected < 0 ? 0 : selected)
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && mode === 'review') {
      e.preventDefault()
      decideAll('keep')
    } else if (e.key === 'Escape') {
      if (mode === 'review') decideAll('drop')
      else select(-1)
    } else if (e.key === 'Tab' && !e.shiftKey && e.target === docRef.current && takeGhost()) e.preventDefault()
    else if (e.target === docRef.current && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      select(Math.max(0, Math.min(sentences.length - 1, selected + (e.key === 'ArrowDown' ? 1 : -1))))
    }
  }

  // Demo: play the whole flow once when the card first scrolls into view; real input cancels it.
  useEffect(() => {
    const node = rootRef.current
    if (!node || !autoplay) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setSelected(1)
      setOps(wordDiff(sentences[1], rewrites[1][0]))
      setShown(Number.MAX_SAFE_INTEGER)
      setMode('review')
      return
    }
    const cancel = () => {
      demo.current = false
      timers.current.forEach(window.clearTimeout)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        demo.current = true
        later(() => setSelected(1), 900)
        later(() => {
          setMode('prompt')
          setInstruction('')
        }, 1900)
        'make it shorter'.split('').forEach((_, n, all) => later(() => setInstruction(all.slice(0, n + 1).join('')), 2400 + n * 45))
        later(() => {
          setOps(wordDiff(sentences[1], rewrites[1][0]))
          setResolved({})
          setShown(0)
          setMode('busy')
        }, 3300)
        later(() => latest.current.decideAll('keep'), 8600)
        later(() => {
          latest.current.takeGhost()
          demo.current = false
        }, 9800)
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    node.addEventListener('pointerdown', cancel, true)
    return () => {
      observer.disconnect()
      node.removeEventListener('pointerdown', cancel, true)
      cancel()
    }
  }, [])

  const renderDiff = () => {
    const out: ReactNode[] = []
    let i = 0
    while (i < ops.length) {
      const op = ops[i]
      if (op.hunk < 0) {
        out.push(<Fragment key={i}>{op.word} </Fragment>)
        i++
        continue
      }
      const h = op.hunk
      const group: { op: Op; at: number }[] = []
      while (i < ops.length && ops[i].hunk === h) group.push({ op: ops[i], at: i++ })
      const decided = resolved[h]
      if (decided) {
        const keep = group.filter((g) => (decided === 'keep' ? g.op.kind === '+' : g.op.kind === '-')).map((g) => g.op.word)
        if (keep.length) out.push(<Fragment key={`h${h}`}>{keep.join(' ')} </Fragment>)
        continue
      }
      out.push(
        <span key={`h${h}`}>
          {group.map(({ op: g, at }) =>
            g.kind === '-' ? (
              <Fragment key={at}>
                <del className={at < shown ? 'rounded-sm bg-red-500/10 text-red-400 line-through decoration-red-400/70' : 'no-underline'}>{g.word}</del>{' '}
              </Fragment>
            ) : at < shown ? (
              <Fragment key={at}>
                <ins className="rounded-sm bg-green-500/10 text-green-300 no-underline">{g.word}</ins>{' '}
              </Fragment>
            ) : null,
          )}
          {mode === 'review' && (
            <span className="ml-1 inline-flex translate-y-[-2px] gap-0.5 align-middle">
              <button type="button" className={`${ACT} text-green-400 hover:bg-green-500/10`} aria-label="Accept change" onClick={() => setResolved((r) => ({ ...r, [h]: 'keep' }))}>
                <svg className="size-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button type="button" className={`${ACT} text-red-400 hover:bg-red-500/10`} aria-label="Reject change" onClick={() => setResolved((r) => ({ ...r, [h]: 'drop' }))}>
                <svg className="size-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m4.5 4.5 7 7m0-7-7 7" strokeLinecap="round" />
                </svg>
              </button>
            </span>
          )}{' '}
        </span>,
      )
    }
    return out
  }

  const panel = (
    <div className="my-3 w-[22rem] max-w-full overflow-hidden rounded-xl border border-gray-800 bg-gray-900 shadow-sm shadow-black/40">
      {mode === 'prompt' && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const v = instruction.toLowerCase()
            run(/expand|long|detail|more/.test(v) ? 'expand' : /tone|friend|warm|casual|formal/.test(v) ? 'tone' : 'shorten')
          }}
        >
          <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
            <Spark className="size-4 shrink-0 text-violet-400" />
            <input
              ref={inputRef}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-gray-100 placeholder:text-gray-500 focus:ring-0"
              placeholder="Tell AI how to edit this…"
              aria-label="Edit instruction"
              autoComplete="off"
            />
            <button
              type="submit"
              className="flex size-7 shrink-0 items-center justify-center rounded-md bg-violet-400 text-gray-950 transition-colors hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
              aria-label="Rewrite"
            >
              <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 border-t border-gray-800 px-3 py-2">
            {COMMANDS.map((c) => (
              <button key={c.id} type="button" className={CHIP} onClick={() => (setInstruction(c.label), run(c.id))}>
                {c.label}
              </button>
            ))}
          </div>
        </form>
      )}
      {mode === 'busy' && (
        <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3 text-sm text-gray-300">
          <span className="size-1.5 animate-pulse rounded-full bg-violet-400" />
          <span className="flex-1">Rewriting…</span>
          <button type="button" onClick={stop} className="rounded-md px-2 py-1 text-xs font-medium text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none">
            Stop
          </button>
        </div>
      )}
      {mode === 'review' && (
        <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
          <span className="flex-1 text-sm text-gray-300 tabular-nums">
            {open.length} {open.length === 1 ? 'change' : 'changes'}
          </span>
          <button type="button" onClick={() => decideAll('drop')} className="rounded-md px-2 py-1 text-xs font-medium text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none">
            Reject all
          </button>
          <button
            type="button"
            onClick={() => decideAll('keep')}
            className="flex items-center gap-1.5 rounded-md bg-violet-400 px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
          >
            Accept all <span className="font-mono text-[11px] opacity-70">⌘↵</span>
          </button>
        </div>
      )}
    </div>
  )

  let index = 0
  return (
    <section ref={rootRef} className={`overflow-hidden rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`} aria-label="Document editor with AI rewrite">
      <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span className="text-gray-400">{breadcrumb}</span>
          <span className="text-gray-600" aria-hidden="true">
            /
          </span>
          <span className="truncate font-medium text-gray-100">Returns pickup plan</span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-xs text-gray-400">{mode === 'busy' ? 'Rewriting…' : mode === 'review' ? 'Reviewing' : 'Saved'}</span>
          <span className="flex size-6 items-center justify-center rounded-full bg-gray-800 text-[11px] font-medium text-gray-300">{initials}</span>
        </div>
      </header>

      <div
        ref={docRef}
        className="relative px-5 py-7 outline-none sm:px-14 sm:py-10"
        tabIndex={0}
        role="textbox"
        aria-multiline="true"
        aria-readonly="true"
        aria-label={`${title}. Arrow keys pick a sentence, Command K edits it with AI, Tab accepts a suggestion.`}
        onKeyDown={onDocKey}
      >
        <h1 className="text-[22px] font-medium tracking-tight text-gray-100">{title}</h1>
        <p className="mt-1 text-[13px] text-gray-400">{author}</p>
        {paragraphs.map((para, p) => {
          const ids = para.map(() => index++)
          return (
            <Fragment key={p}>
              <p className={`${p ? 'mt-4' : 'mt-5'} text-[15px] leading-7 text-gray-300`}>
                {ids.map((i) => (
                  <Fragment key={i}>
                    <span
                      className={`relative cursor-text rounded-sm transition-colors duration-150 ${selected === i && mode !== 'busy' && mode !== 'review' ? 'bg-violet-500/20' : ''}`}
                      onClick={() => select(i)}
                    >
                      {selected === i && mode === 'idle' && (
                        <button
                          type="button"
                          onClick={(e) => (e.stopPropagation(), openPrompt(i))}
                          className="absolute bottom-full left-0 z-10 mb-1.5 flex items-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900 py-1 pr-1 pl-2 text-xs font-medium whitespace-nowrap text-gray-100 shadow-sm shadow-black/40 transition-colors hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                        >
                          <Spark className="size-3.5 text-violet-400" />
                          Edit with AI
                          <span className="rounded bg-gray-800 px-1 py-0.5 font-mono text-[11px] text-gray-400">⌘K</span>
                        </button>
                      )}
                      {selected === i && (mode === 'busy' || mode === 'review') ? renderDiff() : sentences[i]}
                    </span>{' '}
                  </Fragment>
                ))}
              </p>
              {ids.includes(selected) && mode !== 'idle' && panel}
            </Fragment>
          )
        })}
        <p className="mt-4 text-[15px] leading-7 text-gray-300">
          {typed}
          {ghost && (
            <>
              <span className="cursor-pointer text-gray-500" onClick={takeGhost}>
                {ghost}
              </span>
              <kbd className="ml-1.5 inline-flex h-5 translate-y-[-1px] items-center rounded border border-gray-800 bg-gray-900 px-1.5 align-middle font-mono text-[11px] text-gray-400">Tab</kbd>
            </>
          )}
        </p>
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-gray-800 px-4 py-2.5 text-xs text-gray-400">
        <p className="min-w-0 truncate">
          <span className="sm:hidden">Tap a sentence to edit with AI</span>
          <span className="hidden sm:inline">
            Select a sentence to edit with AI, or press <kbd className="rounded border border-gray-800 px-1 font-mono text-[11px]">⌘K</kbd>
          </span>
        </p>
        <span className="shrink-0 tabular-nums">{words} words</span>
      </footer>
      <p className="sr-only" aria-live="polite">
        {mode === 'review' ? `${open.length} changes ready. Accept or reject each one, or all at once.` : mode === 'busy' ? 'Rewriting' : ''}
      </p>
    </section>
  )
}
