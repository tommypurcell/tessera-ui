import { useEffect, useState } from 'react'

export type ToolCallStatus = 'ok' | 'error' | 'running'
export type ToolCall = {
  id: string
  name: string
  args: Record<string, string | number | boolean>
  status: ToolCallStatus
  latencyMs?: number
  result?: unknown
}

export type ToolCallRowVariant1DarkProps = {
  title?: string
  runId?: string
  calls?: ToolCall[]
  defaultExpanded?: string[]
  className?: string
}

const DEFAULT_CALLS: ToolCall[] = [
  {
    id: 'call-1',
    name: 'fetch_url',
    args: { url: 'https://registry.npmjs.org/next/latest', timeout: 10 },
    status: 'ok',
    latencyMs: 312,
    result: { status: 200, content_type: 'application/json', bytes: 4821, body: { name: 'next', version: '16.1.2' }, cached: false },
  },
  {
    id: 'call-2',
    name: 'fetch_url',
    args: { url: 'https://status.northwind.dev/api/v2/summary.json', timeout: 10 },
    status: 'error',
    latencyMs: 1842,
    result: { status: 503, error: 'upstream_unavailable', message: 'Service Unavailable', retry_after: 30, attempts: 2 },
  },
  {
    id: 'call-3',
    name: 'fetch_url',
    args: { url: 'https://docs.tessera-ui.com/llms.txt', timeout: 10 },
    status: 'running',
  },
]

const BADGE: Record<ToolCallStatus, { box: string; dot: string }> = {
  ok: { box: 'bg-green-500/10 text-green-400', dot: 'bg-green-500' },
  error: { box: 'bg-red-500/10 text-red-400', dot: 'bg-red-500' },
  running: { box: 'bg-blue-500/10 text-blue-300', dot: 'animate-pulse bg-blue-500' },
}

function formatArgs(args: ToolCall['args']) {
  const parts = Object.entries(args).map(([key, value]) => `${key}: ${typeof value === 'string' ? `"${value}"` : value}`)
  return `{ ${parts.join(', ')} }`
}

/** Pretty JSON with keys, strings and literals tinted; nested objects that fit stay on one line. */
function JsonView({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2).replace(/\{\n\s+([^{}\n]+),\n\s+([^{}\n]+)\n\s+\}/g, '{ $1, $2 }')
  const tokens = text.split(/("(?:[^"\\]|\\.)*"(?=:)|"(?:[^"\\]|\\.)*"|\b\d+\b|\btrue\b|\bfalse\b|\bnull\b)/g)
  return (
    <pre className="overflow-x-auto font-mono text-xs leading-5 text-gray-100">
      <code>
        {tokens.map((token, i) => {
          const isKey = /^".*"$/.test(token) && tokens[i + 1]?.startsWith(':')
          const isLiteral = /^(\d+|true|false|null)$/.test(token)
          return isKey ? (
            <span key={i} className="text-gray-400">
              {token}
            </span>
          ) : isLiteral ? (
            <span key={i} className="text-blue-300">
              {token}
            </span>
          ) : (
            token
          )
        })}
      </code>
    </pre>
  )
}

/**
 * Copy-and-own Tailwind component. Collapsible tool-call rows: name, mono args preview, status
 * badge and latency, expanding to the pretty-printed result with a copy button.
 */
export function ToolCallRowVariant1Dark({ title = 'Tool calls', runId = 'run_8f3c2a', calls = DEFAULT_CALLS, defaultExpanded = ['call-1'], className }: ToolCallRowVariant1DarkProps) {
  const [expanded, setExpanded] = useState<string[]>(defaultExpanded)
  const [copied, setCopied] = useState<string | null>(null)
  const [liveMs, setLiveMs] = useState(0)

  const hasRunning = calls.some((call) => call.status === 'running')
  useEffect(() => {
    if (!hasRunning) return
    let started = Date.now()
    const id = window.setInterval(() => {
      if (Date.now() - started > 9900) started = Date.now()
      setLiveMs(Date.now() - started)
    }, 97)
    return () => window.clearInterval(id)
  }, [hasRunning])

  const toggle = (id: string) => setExpanded((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))

  const copy = (call: ToolCall) => {
    void navigator.clipboard?.writeText(JSON.stringify(call.result, null, 2)).catch(() => undefined)
    setCopied(call.id)
    window.setTimeout(() => setCopied(null), 1500)
  }

  return (
    <section className={`overflow-hidden rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className ?? ''}`} aria-label="Tool calls">
      <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-3 py-2.5">
        <h2 className="text-sm font-medium text-gray-100">{title}</h2>
        <span className="text-xs text-gray-400">
          <span className="font-mono">{runId}</span> · {calls.length} calls
        </span>
      </header>
      <ul className="divide-y divide-gray-800">
        {calls.map((call) => {
          const open = expanded.includes(call.id)
          const latency = call.status === 'running' ? liveMs : (call.latencyMs ?? 0)
          return (
            <li key={call.id}>
              <button
                type="button"
                onClick={() => toggle(call.id)}
                className="group flex w-full items-center gap-2.5 px-3 py-2.5 text-left hover:bg-gray-800/50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none focus-visible:ring-inset"
                aria-expanded={open}
                aria-controls={`${call.id}-result`}
              >
                <svg className="size-3.5 shrink-0 text-gray-500 transition-transform group-aria-expanded:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
                </svg>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2.5">
                  <span className="shrink-0 font-mono text-[13px] font-medium text-gray-100">{call.name}</span>
                  <span className="min-w-0 truncate font-mono text-xs text-gray-400">{formatArgs(call.args)}</span>
                </span>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ${BADGE[call.status].box}`}>
                  <span className={`size-1.5 rounded-full ${BADGE[call.status].dot}`} />
                  {call.status}
                </span>
                <span className="w-16 shrink-0 text-right text-xs text-gray-400 tabular-nums">{latency.toLocaleString('en-US')} ms</span>
              </button>
              <div id={`${call.id}-result`} className="border-t border-gray-800 bg-gray-800/50 px-3 pt-2 pb-3" hidden={!open}>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-400">Result</span>
                  {call.status === 'running' ? (
                    <button type="button" className="rounded-md px-2 py-1 text-xs font-medium text-gray-500" disabled>
                      Copy
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => copy(call)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-gray-400 hover:bg-gray-700 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                      aria-label="Copy result JSON"
                    >
                      {copied === call.id ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
                {call.status === 'running' ? (
                  <p className="flex items-center gap-2 font-mono text-xs text-gray-400">
                    <span className="size-3 animate-spin rounded-full border-2 border-gray-800 border-t-blue-500" aria-hidden="true" />
                    Waiting for response…
                  </p>
                ) : (
                  <JsonView value={call.result} />
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="sr-only" aria-live="polite">
        {copied ? 'Result copied to clipboard' : ''}
      </p>
    </section>
  )
}
