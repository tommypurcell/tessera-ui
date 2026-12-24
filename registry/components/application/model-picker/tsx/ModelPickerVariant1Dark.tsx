import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

export type PickerModel = {
  id: string
  name: string
  provider: string
  /** Short label for the provider square, e.g. "A". */
  initial: string
  /** Classes for the provider square so providers read apart without logos. */
  squareClassName: string
  context: string
  /** Input / output price per million tokens, e.g. "$5 / $25". */
  price: string
  cutoff: string
  speed: 1 | 2 | 3
  quality: 1 | 2 | 3
  recommended?: boolean
}

export type ModelPickerVariant1DarkProps = {
  models?: PickerModel[]
  label?: string
  defaultValue?: string
  defaultOpen?: boolean
  onChange?: (id: string) => void
  className?: string
}

const defaultModels: PickerModel[] = [
  { id: 'opus', name: 'Claude Opus 5.5', provider: 'Anthropic', initial: 'A', squareClassName: 'bg-gray-100 text-gray-900', context: '1M', price: '$5 / $25', cutoff: 'Jun 2026', speed: 2, quality: 3, recommended: true },
  { id: 'haiku', name: 'Claude Haiku 5', provider: 'Anthropic', initial: 'A', squareClassName: 'bg-gray-100 text-gray-900', context: '200K', price: '$1 / $5', cutoff: 'Feb 2026', speed: 3, quality: 2 },
  { id: 'gpt', name: 'GPT-5.2', provider: 'OpenAI', initial: 'O', squareClassName: 'bg-gray-700 text-gray-300', context: '400K', price: '$1.75 / $14', cutoff: 'Aug 2025', speed: 2, quality: 3 },
  { id: 'gpt-mini', name: 'GPT-5.2 mini', provider: 'OpenAI', initial: 'O', squareClassName: 'bg-gray-700 text-gray-300', context: '400K', price: '$0.25 / $2', cutoff: 'May 2025', speed: 3, quality: 1 },
  { id: 'gemini', name: 'Gemini 3 Pro', provider: 'Google', initial: 'G', squareClassName: 'border border-gray-800 text-gray-300', context: '1M', price: '$2 / $12', cutoff: 'Jan 2025', speed: 2, quality: 2 },
]

function Dots({ label, value }: { label: string; value: number }) {
  return (
    <span className="flex items-center gap-1">
      {label}
      {[1, 2, 3].map((n) => (
        <i key={n} className={n <= value ? 'size-1 rounded-full bg-gray-900' : 'size-1 rounded-full bg-gray-200'}></i>
      ))}
    </span>
  )
}

/**
 * Copy-and-own Tailwind component. Model dropdown grouped by provider with context, price and
 * speed/quality dots; arrow keys move, Enter selects, Esc closes, and a model card shows the pick.
 */
export function ModelPickerVariant1Dark({
  models = defaultModels,
  label = 'Default model',
  defaultValue = 'opus',
  defaultOpen = true,
  onChange,
  className,
}: ModelPickerVariant1DarkProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [selected, setSelected] = useState(defaultValue)
  const [active, setActive] = useState(() => Math.max(0, models.findIndex((m) => m.id === defaultValue)))
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const current = models.find((m) => m.id === selected) ?? models[0]
  const providers = Array.from(new Set(models.map((m) => m.provider)))

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onDoc)
    return () => document.removeEventListener('click', onDoc)
  }, [])

  const openList = () => {
    setActive(Math.max(0, models.findIndex((m) => m.id === selected)))
    setOpen(true)
    requestAnimationFrame(() => listRef.current?.focus())
  }

  const choose = (index: number) => {
    setSelected(models[index].id)
    onChange?.(models[index].id)
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return
    if (e.key === 'ArrowDown') setActive((a) => (a + 1) % models.length)
    else if (e.key === 'ArrowUp') setActive((a) => (a - 1 + models.length) % models.length)
    else if (e.key === 'Enter' && e.target === listRef.current) choose(active)
    else if (e.key === 'Escape') {
      setOpen(false)
      triggerRef.current?.focus()
    } else return
    e.preventDefault()
  }

  return (
    <div ref={rootRef} className={`relative ${className ?? ''}`} onKeyDown={onKeyDown}>
      <p id="model-picker-label" className="text-xs font-medium text-gray-400">{label}</p>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="model-picker-label model-picker-value"
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            e.stopPropagation()
            openList()
          }
        }}
        className="mt-1.5 inline-flex h-9 items-center gap-2 rounded-lg border border-gray-800 bg-gray-900 pr-2.5 pl-2 text-sm font-medium text-gray-100 shadow-sm shadow-black/20 hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
      >
        <span className={`flex size-5 shrink-0 items-center justify-center rounded text-[10px] font-medium ${current.squareClassName}`}>{current.initial}</span>
        <span id="model-picker-value">{current.name}</span>
        <svg className="size-4 text-gray-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
        </svg>
      </button>
      <dl className="mt-2 grid w-[22rem] max-w-full grid-cols-3 divide-x divide-gray-800 rounded-lg border border-gray-800 bg-gray-800/60 py-2 text-xs">
        <div className="px-3"><dt className="text-gray-400">Context</dt><dd className="mt-0.5 font-medium text-gray-100 tabular-nums">{current.context} tokens</dd></div>
        <div className="px-3"><dt className="text-gray-400">In / out per 1M</dt><dd className="mt-0.5 font-medium text-gray-100 tabular-nums">{current.price}</dd></div>
        <div className="px-3"><dt className="text-gray-400">Knowledge</dt><dd className="mt-0.5 font-medium text-gray-100 tabular-nums">{current.cutoff}</dd></div>
      </dl>

      <div hidden={!open} className="absolute top-[4.25rem] left-0 z-10 w-[22rem] max-w-[calc(100vw-3rem)] overflow-hidden rounded-xl border border-gray-800 bg-gray-900 shadow-sm shadow-black/20">
        <div ref={listRef} role="listbox" tabIndex={-1} aria-label="Models" aria-activedescendant={`model-picker-${models[active]?.id}`} className="max-h-[26rem] overflow-y-auto py-1 focus:outline-none">
          {providers.map((provider, g) => (
            <div key={provider} role="group" aria-labelledby={`model-picker-g-${g}`} className={g > 0 ? 'mt-1 border-t border-gray-100' : ''}>
              <p id={`model-picker-g-${g}`} className="px-3 pt-2 pb-1 text-[11px] font-medium text-gray-500">{provider}</p>
              {models.map((m, i) =>
                m.provider !== provider ? null : (
                  <div
                    key={m.id}
                    id={`model-picker-${m.id}`}
                    role="option"
                    aria-selected={m.id === selected}
                    data-active={i === active}
                    onMouseMove={() => i !== active && setActive(i)}
                    onClick={() => choose(i)}
                    className="group mx-1 flex cursor-default items-center gap-3 rounded-lg px-2 py-2 data-[active=true]:bg-gray-800"
                  >
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-medium ${m.squareClassName}`}>{m.initial}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm font-medium text-gray-100">
                        {m.name}
                        {m.recommended && <span className="rounded bg-blue-500/10 px-1 py-px text-[10px] font-medium text-blue-300">Recommended</span>}
                      </p>
                      <p className="text-xs text-gray-400 tabular-nums">{m.context} · {m.price}</p>
                    </div>
                    <div className="flex flex-col gap-1 text-[10px] text-gray-500" title="Speed / quality" aria-label={`Speed ${m.speed} of 3, quality ${m.quality} of 3`}>
                      <Dots label="S" value={m.speed} />
                      <Dots label="Q" value={m.quality} />
                    </div>
                    <svg className="invisible size-4 text-blue-400 group-aria-selected:visible" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.58l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                    </svg>
                  </div>
                ),
              )}
            </div>
          ))}
        </div>
        <p className="border-t border-gray-800 bg-gray-800/60 px-3 py-2 text-[11px] text-gray-400">↑↓ to move · Enter to select · Esc to close</p>
      </div>
    </div>
  )
}
