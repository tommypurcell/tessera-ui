import { useState } from 'react'

export type McpServerStatus = 'connected' | 'needs-auth' | 'error'

export type McpServer = {
  id: string
  name: string
  transport: 'stdio' | 'http'
  status: McpServerStatus
  /** Shown instead of the default status label, e.g. "Error: spawn npx ENOENT". */
  statusDetail?: string
  /** Total number of tools the server exposes. */
  toolCount: number
  /** Tool names to show as chips; the rest collapse into "+N more". */
  tools: string[]
  /** Approximate tokens the server's tool definitions add to every request. */
  tokens: number
  enabled: boolean
}

export type McpServerListVariant1DarkProps = {
  servers?: McpServer[]
  configPath?: string
  /** Token budget the footer bar is measured against. */
  tokenBudget?: number
  defaultExpandedId?: string
  onToggle?: (id: string, enabled: boolean) => void
  className?: string
}

const defaultServers: McpServer[] = [
  { id: 'github', name: 'github', toolCount: 26, transport: 'http', status: 'connected', tokens: 4200, enabled: true, tools: ['create_issue', 'create_pull_request', 'get_file_contents', 'list_commits', 'search_code', 'merge_pull_request'] },
  { id: 'linear', name: 'linear', toolCount: 12, transport: 'http', status: 'connected', tokens: 1800, enabled: true, tools: ['create_issue', 'update_issue', 'list_issues', 'get_cycle', 'add_comment', 'search_projects'] },
  { id: 'postgres', name: 'postgres', toolCount: 6, transport: 'stdio', status: 'connected', tokens: 900, enabled: true, tools: ['query', 'list_tables', 'describe_table', 'explain', 'list_schemas', 'get_indexes'] },
  { id: 'sentry', name: 'sentry', toolCount: 9, transport: 'http', status: 'needs-auth', tokens: 1400, enabled: true, tools: ['get_issue', 'search_events', 'list_releases', 'resolve_issue'] },
  { id: 'playwright', name: 'playwright', toolCount: 21, transport: 'stdio', status: 'error', statusDetail: 'Error: spawn npx ENOENT', tokens: 3100, enabled: false, tools: ['browser_navigate', 'browser_click', 'browser_snapshot', 'browser_type', 'browser_take_screenshot'] },
]

const statusDot: Record<McpServerStatus, string> = {
  connected: 'size-1.5 rounded-full bg-green-500',
  'needs-auth': 'size-1.5 rounded-full bg-amber-500',
  error: 'size-1.5 rounded-full bg-red-500',
}

const statusText: Record<McpServerStatus, string> = {
  connected: '',
  'needs-auth': 'text-amber-300',
  error: 'text-red-400',
}

const statusLabel: Record<McpServerStatus, string> = {
  connected: 'Connected',
  'needs-auth': 'Needs auth',
  error: 'Error',
}

const k = (n: number) => `~${(n / 1000).toFixed(1)}k`

/**
 * Copy-and-own Tailwind component. Settings list of connected MCP servers with a per-server
 * switch, expandable tool chips, and a live footer total of tool-definition tokens.
 */
export function McpServerListVariant1Dark({
  servers = defaultServers,
  configPath = '~/.claude/mcp.json',
  tokenBudget = 20000,
  defaultExpandedId = 'linear',
  onToggle,
  className,
}: McpServerListVariant1DarkProps) {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(servers.map((s) => [s.id, s.enabled])),
  )
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ [defaultExpandedId]: true })

  const active = servers.filter((s) => enabled[s.id])
  const totalTokens = active.reduce((sum, s) => sum + s.tokens, 0)
  const totalTools = active.reduce((sum, s) => sum + s.toolCount, 0)
  const maxTokens = 8000

  const toggle = (id: string) => {
    const next = !enabled[id]
    setEnabled((prev) => ({ ...prev, [id]: next }))
    onToggle?.(id, next)
  }

  return (
    <section className={`overflow-hidden rounded-xl border border-gray-200 bg-white ${className ?? ''}`}>
      <header className="flex items-start justify-between gap-4 px-4 py-3">
        <div>
          <h2 className="text-sm font-medium text-gray-100">MCP servers</h2>
          <p className="mt-0.5 text-xs text-gray-400">Tools from enabled servers are sent with every request.</p>
        </div>
        <span className="hidden shrink-0 rounded-md bg-gray-800 px-2 py-0.5 font-mono text-xs text-gray-400 sm:inline">{configPath}</span>
      </header>

      <ul className="divide-y divide-gray-800 border-t border-gray-800">
        {servers.map((server) => {
          const on = enabled[server.id]
          const open = !!expanded[server.id]
          const panelId = `mcp-${server.id}-tools`
          const hidden = server.toolCount - server.tools.length
          return (
            <li key={server.id} className="group" data-enabled={on}>
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 transition-opacity group-data-[enabled=false]:opacity-50">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-gray-100">{server.name}</span>
                    <span className="rounded-md bg-gray-800 px-1.5 py-px font-mono text-[11px] text-gray-400">{server.transport}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                    <span className={statusDot[server.status]} aria-hidden="true"></span>
                    <span className={statusText[server.status]}>{server.statusDetail ?? statusLabel[server.status]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{server.toolCount} tools</span>
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`Enable ${server.name}`}
                  onClick={() => toggle(server.id)}
                  className="group/sw relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-gray-700 transition-colors aria-checked:bg-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  <span className="ml-0.5 size-4 rounded-full bg-[#fff] shadow-sm shadow-black/20 transition-transform group-aria-checked/sw:translate-x-4"></span>
                </button>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  aria-label={`Show ${server.name} tools`}
                  onClick={() => setExpanded((prev) => ({ ...prev, [server.id]: !open }))}
                  className="group/ch -mr-1 rounded-md p-1 text-gray-500 hover:bg-gray-800/60 hover:text-gray-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                >
                  <svg className="size-4 transition-transform group-aria-expanded/ch:rotate-180" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
              <div id={panelId} hidden={!open} className="px-4 pb-4 transition-opacity group-data-[enabled=false]:opacity-50">
                <div className="flex flex-wrap gap-1.5">
                  {server.tools.map((tool) => (
                    <span key={tool} className="rounded-md border border-gray-800 px-1.5 py-0.5 font-mono text-[11px] text-gray-400">{tool}</span>
                  ))}
                  {hidden > 0 && <span className="rounded-md px-1.5 py-0.5 text-[11px] text-gray-400">+{hidden} more</span>}
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1 w-24 overflow-hidden rounded-full bg-gray-800">
                    <div className="h-full rounded-full bg-gray-400" style={{ width: `${Math.min(100, (server.tokens / maxTokens) * 100)}%` }}></div>
                  </div>
                  <p className="text-xs text-gray-400"><span className="tabular-nums">{k(server.tokens)}</span> tokens of tool definitions</p>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <footer className="border-t border-gray-800 bg-gray-800/60 px-4 py-3">
        <div className="flex items-baseline justify-between gap-4 text-xs">
          <p className="text-gray-400">
            <span className="tabular-nums">{active.length} of {servers.length}</span> servers · <span className="tabular-nums">{totalTools} tools</span>
          </p>
          <p className="text-gray-400" aria-live="polite">
            <span className="font-medium text-gray-100 tabular-nums">{k(totalTokens)}</span> / {tokenBudget / 1000}k tokens
          </p>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-700">
          <div className="h-full rounded-full bg-blue-500 transition-[width] duration-300" style={{ width: `${Math.min(100, (totalTokens / tokenBudget) * 100)}%` }}></div>
        </div>
      </footer>
    </section>
  )
}
