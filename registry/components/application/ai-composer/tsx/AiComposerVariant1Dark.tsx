import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

export type AiComposerModel = { id: string; name: string; shortName: string; hint: string }
export type AiComposerTool = 'Web' | 'Files' | 'Code'
export type AiComposerAttachment = { name: string; size: string; tokens: number }
export type AiComposerMessage = { text: string; model: string; tools: AiComposerTool[]; tokens: number }

export type AiComposerVariant1DarkProps = {
  models?: AiComposerModel[]
  defaultModelId?: string
  defaultTools?: AiComposerTool[]
  attachment?: AiComposerAttachment | null
  /** Fixed prompt overhead (system prompt, tool schemas) added to the estimate. */
  baseTokens?: number
  placeholder?: string
  onSend?: (message: AiComposerMessage) => void
  className?: string
}

const DEFAULT_MODELS: AiComposerModel[] = [
  { id: 'opus', name: 'Claude Opus 5.5', shortName: 'Opus 5.5', hint: 'Most capable · slower' },
  { id: 'sonnet', name: 'Claude Sonnet 5.5', shortName: 'Sonnet 5.5', hint: 'Balanced for everyday work' },
  { id: 'haiku', name: 'Claude Haiku 5.5', shortName: 'Haiku 5.5', hint: 'Fastest · lowest cost' },
]

const TOOL_ICONS: Record<AiComposerTool, ReactNode> = {
  Web: (
    <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
    </svg>
  ),
  Files: (
    <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    </svg>
  ),
  Code: (
    <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m8 8-4 4 4 4m8-8 4 4-4 4" />
    </svg>
  ),
}

/**
 * Copy-and-own Tailwind component. Prompt composer for an AI app: auto-growing textarea, model
 * picker, toggleable tool chips, a removable attachment, a live token estimate and Enter-to-send.
 */
export function AiComposerVariant1Dark({
  models = DEFAULT_MODELS,
  defaultModelId = 'opus',
  defaultTools = ['Web', 'Files'],
  attachment: initialAttachment = { name: 'spec.pdf', size: '1.2 MB', tokens: 312 },
  baseTokens = 28,
  placeholder = 'Ask about the spec, or describe a change…',
  onSend,
  className,
}: AiComposerVariant1DarkProps) {
  const [text, setText] = useState('')
  const [modelId, setModelId] = useState(defaultModelId)
  const [menuOpen, setMenuOpen] = useState(false)
  const [tools, setTools] = useState<AiComposerTool[]>(defaultTools)
  const [attachment, setAttachment] = useState(initialAttachment)
  const [sent, setSent] = useState<AiComposerMessage[]>([])
  const inputId = useId()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const model = models.find((m) => m.id === modelId) ?? models[0]
  const tokens = baseTokens + (attachment?.tokens ?? 0) + Math.ceil(text.trim().length / 4)

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 208)}px`
  }, [text])

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [menuOpen])

  const toggleTool = (tool: AiComposerTool) =>
    setTools((current) => (current.includes(tool) ? current.filter((t) => t !== tool) : [...current, tool]))

  const send = () => {
    if (!text.trim()) return
    const message = { text: text.trim(), model: model.name, tools, tokens }
    setSent((current) => [message, ...current])
    onSend?.(message)
    setText('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLLIElement>('[role="option"]'))
    const index = options.indexOf(document.activeElement as HTMLLIElement)
    if (event.key === 'ArrowDown') options[(index + 1) % options.length]?.focus()
    else if (event.key === 'ArrowUp') options[(index + options.length - 1) % options.length]?.focus()
    else if (event.key === 'Escape') setMenuOpen(false)
    else if (event.key === 'Enter' || event.key === ' ') (document.activeElement as HTMLElement | null)?.click()
    else return
    event.preventDefault()
  }

  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      <div className="rounded-xl border border-gray-800 bg-gray-900 shadow-sm focus-within:border-gray-700">
        {attachment ? (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            <span className="inline-flex h-7 items-center gap-2 rounded-md border border-gray-800 bg-gray-800/50 pr-1 pl-2 text-[13px] text-gray-300">
              <svg className="size-3.5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5" />
              </svg>
              <span className="font-medium text-gray-100">{attachment.name}</span>
              <span className="text-gray-400">· {attachment.size}</span>
              <button
                type="button"
                onClick={() => {
                  setAttachment(null)
                  inputRef.current?.focus()
                }}
                className="flex size-5 items-center justify-center rounded text-gray-500 hover:bg-gray-700 hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                aria-label={`Remove ${attachment.name}`}
              >
                <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </span>
          </div>
        ) : null}

        <label htmlFor={inputId} className="sr-only">
          Message
        </label>
        <textarea
          id={inputId}
          ref={inputRef}
          rows={2}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="block max-h-52 min-h-14 w-full resize-none border-0 bg-transparent px-3 py-2.5 text-sm leading-6 text-gray-100 placeholder:text-gray-500 focus:ring-0 focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-1.5 px-2 pb-2">
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-gray-300 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              aria-label={`Model: ${model.name}`}
            >
              <span>
                <span className="hidden sm:inline">Claude </span>
                {model.shortName}
              </span>
              <svg className="size-3.5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {menuOpen ? (
              <ul
                className="absolute top-full left-0 z-10 mt-1 w-60 rounded-lg border border-gray-800 bg-gray-900 p-1 shadow-sm"
                role="listbox"
                aria-label="Model"
                onKeyDown={handleMenuKeyDown}
                ref={(list) => list?.querySelector<HTMLLIElement>('[aria-selected="true"]')?.focus()}
              >
                {models.map((option) => (
                  <li
                    key={option.id}
                    role="option"
                    aria-selected={option.id === modelId}
                    tabIndex={-1}
                    onClick={() => {
                      setModelId(option.id)
                      setMenuOpen(false)
                    }}
                    className="group flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-[13px] text-gray-100 hover:bg-gray-800/50 focus:bg-gray-800/50 focus:outline-none"
                  >
                    <span>
                      <span className="block font-medium">{option.name}</span>
                      <span className="block text-xs text-gray-400">{option.hint}</span>
                    </span>
                    <svg className="invisible size-4 text-blue-400 group-aria-selected:visible" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
                    </svg>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <span className="mx-0.5 hidden h-4 w-px bg-gray-700 sm:block" aria-hidden="true" />

          <div className="flex items-center gap-1" role="group" aria-label="Tools">
            {(['Web', 'Files', 'Code'] as AiComposerTool[]).map((tool) => (
              <button
                key={tool}
                type="button"
                aria-label={tool}
                aria-pressed={tools.includes(tool)}
                onClick={() => toggleTool(tool)}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-gray-800 px-2 text-[13px] font-medium text-gray-400 aria-pressed:border-blue-500/40 aria-pressed:bg-blue-500/10 aria-pressed:text-blue-300 aria-[pressed=false]:hover:bg-gray-800/50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              >
                {TOOL_ICONS[tool]}
                <span className="hidden sm:inline">{tool}</span>
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-gray-400 tabular-nums">
              ~{tokens.toLocaleString('en-US')}
              <span className="sr-only sm:not-sr-only"> tokens</span>
            </span>
            <button
              type="button"
              onClick={send}
              disabled={!text.trim()}
              className="flex size-8 items-center justify-center rounded-lg bg-blue-500 text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-gray-800 disabled:text-gray-500"
              aria-label="Send message"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m-6 6 6-6 6 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-xs text-gray-400">
        <span className="hidden sm:inline">
          <kbd className="font-mono">Enter</kbd> to send · <kbd className="font-mono">Shift Enter</kbd> for a new line
        </span>
        <span className="sm:hidden">Enter to send</span>
        <span>Context 200K</span>
      </div>

      <ul className="flex flex-col gap-1 px-1" aria-live="polite">
        {sent.map((message, index) => (
          <li key={sent.length - index} className="flex items-center gap-1.5 text-xs text-gray-400">
            <svg className="size-3.5 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
            </svg>
            Sent to {message.model} · {message.tools.join(', ') || 'no tools'} · ~{message.tokens} tokens
          </li>
        ))}
      </ul>
    </div>
  )
}
