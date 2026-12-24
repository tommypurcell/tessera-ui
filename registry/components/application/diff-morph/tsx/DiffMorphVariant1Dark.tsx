import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'

/** Source with hand marks: #keyword#  $string$  @name@ ; other punctuation is muted. */
export type DiffMorphStep = { caption: string; lines: string[] }

export type DiffMorphVariant1DarkProps = {
  filename?: string
  added?: number
  removed?: number
  /** Every line that appears in any step, keyed, in document order. */
  source?: Record<string, string>
  order?: string[]
  steps?: DiffMorphStep[]
  /** Milliseconds per step while auto-advancing; 0 turns it off. */
  interval?: number
  className?: string
}

const DEFAULT_SOURCE: Record<string, string> = {
  imp1: "#import# { @Button@ } #from# $'./button'$",
  imp2: "#import# { @useAction@ } #from# $'./hooks'$",
  gap: '',
  fn: '#export function# @SaveButton@(props) {',
  state: '  #const# save = @useAction@(props.onSave)',
  ret: '  #return# (',
  btn1: '    <@Button@ onClick={props.onSave}>',
  btn2: '    <@Button@ onClick={save.run}>',
  lbl1: '      Save',
  lbl2: "      {save.busy ? $'Saving…'$ : $'Save'$}",
  close: '    </@Button@>',
  paren: '  )',
  end: '}',
}
const DEFAULT_ORDER = ['imp1', 'imp2', 'gap', 'fn', 'state', 'ret', 'btn1', 'btn2', 'lbl1', 'lbl2', 'close', 'paren', 'end']
const BASE = ['imp1', 'gap', 'fn', 'ret', 'btn1', 'lbl1', 'close', 'paren', 'end']
const without = (list: string[], ...ids: string[]) => list.filter((id) => !ids.includes(id))
const DEFAULT_STEPS: DiffMorphStep[] = [
  { caption: 'Start from a plain button', lines: BASE },
  { caption: 'Import the action hook', lines: [...BASE, 'imp2'] },
  { caption: 'Wrap onSave in useAction', lines: [...BASE, 'imp2', 'state'] },
  { caption: 'Call the wrapped handler', lines: without([...BASE, 'imp2', 'state', 'btn2'], 'btn1') },
  { caption: 'Show a pending label', lines: without([...BASE, 'imp2', 'state', 'btn2', 'lbl2'], 'btn1', 'lbl1') },
]

type LineState = 'hidden' | 'normal' | 'added' | 'removed'
const KIND: Record<string, string> = { '#': 'text-blue-400', $: 'text-amber-400', '@': 'text-gray-100' }

function Tokens({ src }: { src: string }) {
  const parts: ReactNode[] = []
  const pattern = /([#$@])(.*?)\1|([{}()=:?.;<>/])/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(src))) {
    if (match.index > last) parts.push(src.slice(last, match.index))
    parts.push(
      match[3] ? (
        <span key={match.index} className="text-gray-500">
          {match[3]}
        </span>
      ) : (
        <span key={match.index} className={KIND[match[1]]}>
          {match[2]}
        </span>
      ),
    )
    last = pattern.lastIndex
  }
  parts.push(src.slice(last))
  return <>{parts}</>
}

/**
 * Copy-and-own Tailwind component. A code card that morphs a function through five steps: kept
 * lines slide, removed lines turn red and collapse, added lines expand in green and type in.
 * Auto-advances while visible; hover or focus pauses it; the dot pager jumps to a step.
 */
export function DiffMorphVariant1Dark({
  filename = 'save-button.tsx',
  added = 4,
  removed = 2,
  source = DEFAULT_SOURCE,
  order = DEFAULT_ORDER,
  steps = DEFAULT_STEPS,
  interval = 3000,
  className,
}: DiffMorphVariant1DarkProps) {
  const [step, setStep] = useState(0)
  const [states, setStates] = useState<Record<string, LineState>>(() =>
    Object.fromEntries(order.map((id) => [id, steps[0].lines.includes(id) ? 'normal' : 'hidden'])),
  )
  const [typing, setTyping] = useState<string[]>([])
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const visible = useRef(true)
  const timers = useRef<number[]>([])

  const display = (i: number, prev: string[]) =>
    Object.fromEntries(
      order.map((id): [string, LineState] => {
        const a = prev.includes(id)
        const b = steps[i].lines.includes(id)
        return [id, a && b ? 'normal' : b ? 'added' : a ? 'removed' : 'hidden']
      }),
    )

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduced(motion)
    if (motion && steps.length > 1) {
      setStep(steps.length - 1)
      setStates(display(steps.length - 1, steps[steps.length - 2].lines))
    }
    const node = rootRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => (visible.current = entry.isIntersecting))
    observer.observe(node)
    return () => {
      observer.disconnect()
      timers.current.forEach(window.clearTimeout)
    }
  }, [])

  // Morph to step i: settle the last step, mark removals red, then expand and type additions.
  const go = (i: number) => {
    timers.current.forEach(window.clearTimeout)
    const prev = steps[step].lines
    const next = steps[i].lines
    setStep(i)
    if (reduced) return setStates(display(i, i ? steps[i - 1].lines : next))
    setTyping([])
    setStates((current) =>
      Object.fromEntries(order.map((id): [string, LineState] => [id, current[id] !== 'hidden' && prev.includes(id) ? 'normal' : 'hidden'])),
    )
    timers.current = [
      window.setTimeout(
        () => setStates((current) => ({ ...current, ...Object.fromEntries(prev.filter((id) => !next.includes(id)).map((id) => [id, 'removed'])) })),
        380,
      ),
      window.setTimeout(() => {
        const fresh = next.filter((id) => !prev.includes(id))
        setTyping(fresh)
        setStates((current) => ({ ...current, ...Object.fromEntries(fresh.map((id) => [id, 'added'])) }))
      }, 760),
    ]
  }

  useEffect(() => {
    if (reduced || paused || !interval) return
    const id = window.setInterval(() => {
      if (visible.current && !document.hidden) go((step + 1) % steps.length)
    }, interval)
    return () => window.clearInterval(id)
  })

  let lineNo = 0
  return (
    <section
      ref={rootRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`overflow-hidden rounded-xl border border-gray-800 bg-gray-900 ${className ?? ''}`}
      aria-roledescription="code walkthrough"
      aria-label={`Changes to ${filename}`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <svg className="size-3.5 shrink-0 text-gray-500" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 1.75h5.5L12.25 4.5v9.75H4z" strokeLinejoin="round" />
            <path d="M9.25 1.75V4.75h3" strokeLinejoin="round" />
          </svg>
          <span className="truncate font-mono text-xs text-gray-100">{filename}</span>
        </div>
        <span className="shrink-0 font-mono text-xs tabular-nums" aria-label={`${added} lines added, ${removed} removed`}>
          <span className="text-green-400">+{added}</span> <span className="text-red-400">−{removed}</span>
        </span>
      </header>

      <div className="overflow-x-auto py-2 font-mono text-[12px] leading-5" role="group" aria-label="Code">
        {order.map((id) => {
          const s = states[id]
          const numbered = s === 'normal' || s === 'added'
          const chars = Math.max(source[id].replace(/[#$@]/g, '').length, 1)
          const type = typing.includes(id) && !reduced
          return (
            <div
              key={id}
              className={`flex whitespace-pre transition-[height,opacity,background-color] duration-300 ease-out motion-reduce:transition-none ${
                s === 'added' ? 'bg-green-500/10' : s === 'removed' ? 'bg-red-500/10' : ''
              }`}
              style={{ height: s === 'hidden' ? 0 : 20, opacity: s === 'hidden' ? 0 : 1 }}
            >
              <span className="w-8 shrink-0 pr-2 text-right text-gray-500 tabular-nums select-none">{numbered ? ++lineNo : ''}</span>
              <span className={`w-4 shrink-0 select-none ${s === 'added' ? 'text-green-400' : s === 'removed' ? 'text-red-400' : ''}`}>
                {s === 'added' ? '+' : s === 'removed' ? '−' : ''}
              </span>
              <span
                className="pr-4 text-gray-400"
                style={{
                  opacity: s === 'removed' ? 0.55 : undefined,
                  animation: type ? `diff-morph-type ${Math.min(30 * chars, 700)}ms steps(${chars}, end) 200ms both` : undefined,
                }}
              >
                <Tokens src={source[id]} />
              </span>
            </div>
          )
        })}
        <style>{'@keyframes diff-morph-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}'}</style>
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-gray-800 py-2 pr-2 pl-4">
        <p className="min-w-0 truncate text-[13px] text-gray-100" aria-live="polite">
          <span className="mr-1.5 text-gray-400 tabular-nums">
            {step + 1}/{steps.length}
          </span>
          {steps[step].caption}
        </p>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => go((step + steps.length - 1) % steps.length)}
            className="hidden size-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none sm:flex"
            aria-label="Previous step"
          >
            <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M10 3.5 5.5 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="flex items-center">
            {steps.map((s, i) => (
              <Fragment key={s.caption}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === step ? 'step' : undefined}
                  aria-label={`Step ${i + 1} of ${steps.length}: ${s.caption}`}
                  className="group flex h-7 items-center px-1 focus-visible:outline-none"
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-gray-600 transition-all duration-300 group-hover:bg-gray-500 group-focus-visible:ring-2 group-focus-visible:ring-blue-500 group-aria-[current=step]:w-4 group-aria-[current=step]:bg-gray-100" />
                </button>
              </Fragment>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go((step + 1) % steps.length)}
            className="hidden size-7 items-center justify-center rounded-md text-gray-400 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none sm:flex"
            aria-label="Next step"
          >
            <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="m6 3.5 4.5 4.5L6 12.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </footer>
    </section>
  )
}
