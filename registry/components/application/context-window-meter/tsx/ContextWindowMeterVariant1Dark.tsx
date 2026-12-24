import { useState } from 'react'

export type ContextSegmentKey = 'system' | 'tools' | 'files' | 'messages'

export type ContextWindowMeterVariant1DarkProps = {
  totalTokens?: number
  initialUsage?: Record<ContextSegmentKey, number>
  /** Message tokens left after compaction (the summary size). */
  compactedMessageTokens?: number
  attachLabel?: string
  attachTokens?: number
  /** Free share below which the amber warning shows (0–1). */
  warnBelow?: number
  onCompact?: (freedTokens: number) => void
  onAttach?: (tokens: number) => void
  className?: string
}

type SegmentKey = ContextSegmentKey | 'free'

const segments: { key: SegmentKey; label: string; color: string; swatch: string }[] = [
  { key: 'system', label: 'System', color: 'bg-gray-300', swatch: 'bg-gray-300' },
  { key: 'tools', label: 'Tools', color: 'bg-gray-500', swatch: 'bg-gray-500' },
  { key: 'files', label: 'Files', color: 'bg-blue-500', swatch: 'bg-blue-500' },
  { key: 'messages', label: 'Messages', color: 'bg-gray-600', swatch: 'bg-gray-600' },
  { key: 'free', label: 'Free', color: 'bg-gray-800', swatch: 'bg-gray-800 ring-1 ring-gray-800 ring-inset' },
]

const fmt = (value: number) => value.toLocaleString('en-US')

/**
 * Copy-and-own Tailwind component. A token budget bar for an agent conversation with a
 * per-category legend, hover/focus tooltips, an amber low-space warning and a Compact history
 * action that shrinks Messages and reports how many tokens were freed.
 */
export function ContextWindowMeterVariant1Dark({
  totalTokens = 200000,
  initialUsage = { system: 8000, tools: 22000, files: 76000, messages: 54000 },
  compactedMessageTokens = 18000,
  attachLabel = 'error.log',
  attachTokens = 12000,
  warnBelow = 0.15,
  onCompact,
  onAttach,
  className,
}: ContextWindowMeterVariant1DarkProps) {
  const [usage, setUsage] = useState(initialUsage)
  const [hovered, setHovered] = useState<SegmentKey | null>(null)
  const [status, setStatus] = useState<{ text: string; success: boolean }>({ text: 'Compacting summarizes older turns.', success: false })

  const free = totalTokens - usage.system - usage.tools - usage.files - usage.messages
  const values: Record<SegmentKey, number> = { ...usage, free }
  const pct = (value: number) => `${Math.round((value / totalTokens) * 100)}%`
  const low = free / totalTokens < warnBelow
  const canCompact = usage.messages > compactedMessageTokens

  const compact = () => {
    const freed = usage.messages - compactedMessageTokens
    setUsage({ ...usage, messages: compactedMessageTokens })
    setStatus({ text: `Freed ${Math.round(freed / 1000)}k tokens`, success: true })
    onCompact?.(freed)
  }

  const attach = () => {
    setUsage({ ...usage, files: usage.files + attachTokens })
    setStatus({ text: `Attached ${attachLabel} (${fmt(attachTokens)} tokens).`, success: false })
    onAttach?.(attachTokens)
  }

  let offset = 0
  const tipCenter = (() => {
    if (!hovered) return 0
    for (const segment of segments) {
      const share = (values[segment.key] / totalTokens) * 100
      if (segment.key === hovered) return offset + share / 2
      offset += share
    }
    return 0
  })()

  return (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 text-sm shadow-sm ${className ?? ''}`} aria-label="Context window">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-medium text-gray-100">Context window</h2>
            <p className="mt-0.5 text-xs text-gray-400">
              <span className="font-mono tabular-nums">{fmt(totalTokens - free)}</span> of{' '}
              <span className="font-mono tabular-nums">{fmt(totalTokens)}</span> tokens used
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums ${
              low ? 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/30 ring-inset' : 'text-gray-400'
            }`}
          >
            {low ? 'Low · ' : ''}
            {Math.round(free / 1000)}k free
          </span>
        </div>

        <div className="relative mt-5">
          {hovered && (
            <div
              role="tooltip"
              className="pointer-events-none absolute bottom-full mb-1.5 -translate-x-1/2 rounded-md bg-gray-800 px-2 py-1 text-xs whitespace-nowrap text-gray-100 ring-1 ring-gray-700 shadow-sm"
              style={{ left: `clamp(80px, ${tipCenter}%, calc(100% - 80px))` }}
            >
              {segments.find((segment) => segment.key === hovered)?.label} · {fmt(values[hovered])} tokens · {pct(values[hovered])}
            </div>
          )}
          <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Context window usage by category">
            {segments.map((segment) => (
              <div
                key={segment.key}
                tabIndex={0}
                aria-label={`${segment.label}: ${fmt(values[segment.key])} tokens`}
                onMouseEnter={() => setHovered(segment.key)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(segment.key)}
                onBlur={() => setHovered(null)}
                className={`h-full ${segment.color} transition-[width] duration-700 ease-out outline-none hover:opacity-80 focus-visible:opacity-80 ${segment.key === 'free' ? 'flex-1' : ''}`}
                style={segment.key === 'free' ? undefined : { width: `${(values[segment.key] / totalTokens) * 100}%` }}
              />
            ))}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-5">
          {segments.map((segment) => (
            <div key={segment.key}>
              <dt className="flex items-center gap-1.5 text-xs text-gray-400">
                <span className={`size-2 rounded-sm ${segment.swatch}`} />
                {segment.label}
              </dt>
              <dd className="mt-0.5 font-mono text-[13px] text-gray-100 tabular-nums">
                {fmt(values[segment.key])} <span className="text-xs text-gray-500">{pct(values[segment.key])}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-gray-800 px-4 py-3">
        <p
          className={`flex w-full min-w-0 items-center gap-1.5 text-xs sm:w-auto sm:flex-1 ${status.success ? 'font-medium text-green-300' : 'text-gray-400'}`}
          aria-live="polite"
        >
          {status.success && (
            <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
            </svg>
          )}
          {status.text}
        </p>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={attach}
            disabled={free < attachTokens}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-400 hover:bg-gray-800/50 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ring-offset-gray-900 focus-visible:outline-none disabled:opacity-40"
          >
            Attach {attachLabel} <span className="font-mono text-gray-500">+{Math.round(attachTokens / 1000)}k</span>
          </button>
          <button
            type="button"
            onClick={compact}
            disabled={!canCompact}
            className="rounded-lg border border-gray-800 px-3 py-1.5 text-xs font-medium text-gray-100 hover:bg-gray-800/50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ring-offset-gray-900 focus-visible:outline-none disabled:cursor-default disabled:opacity-50"
          >
            {canCompact ? 'Compact history' : 'Compacted'}
          </button>
        </div>
      </div>
    </section>
  )
}
