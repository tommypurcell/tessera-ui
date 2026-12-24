import { useEffect, useState } from 'react'

export type AgentJobColumn = 'queued' | 'running' | 'review' | 'merged'

export type AgentJob = {
  id: string
  repo: string
  branch: string
  title: string
  agentInitials: string
  agentName: string
  column: AgentJobColumn
  /** Seconds elapsed, used while the job is running. */
  elapsedSeconds?: number
  /** Short status text shown next to the avatar, e.g. "queued 2m" or "checks passed". */
  note?: string
  prNumber?: number
}

export type AgentTasksBoardVariant1DarkProps = {
  title?: string
  summary?: string
  jobs?: AgentJob[]
  firstPrNumber?: number
  onPromote?: (job: AgentJob, to: AgentJobColumn) => void
  className?: string
}

const columns: { id: AgentJobColumn; label: string; dot: string }[] = [
  { id: 'queued', label: 'Queued', dot: 'bg-gray-600' },
  { id: 'running', label: 'Running', dot: 'bg-blue-500' },
  { id: 'review', label: 'Review', dot: 'bg-amber-500' },
  { id: 'merged', label: 'Merged', dot: 'bg-green-500' },
]

const defaultJobs: AgentJob[] = [
  { id: 'j1', repo: 'tessera-ui', branch: 'chore/next-16-2', title: 'Bump Next.js to 16.2 and fix type errors', agentInitials: 'GH', agentName: 'Grace', column: 'queued', note: 'queued 2m' },
  { id: 'j2', repo: 'api-gateway', branch: 'fix/retry-jitter', title: 'Add jitter to webhook retries', agentInitials: 'KT', agentName: 'Ken', column: 'queued', note: 'queued 9m' },
  { id: 'j3', repo: 'tessera-ui', branch: 'feat/plan-reorder', title: 'Keyboard reorder for plan steps', agentInitials: 'AL', agentName: 'Ada', column: 'running', elapsedSeconds: 401 },
  { id: 'j4', repo: 'billing-svc', branch: 'fix/proration', title: 'Fix proration rounding on downgrade', agentInitials: 'GH', agentName: 'Grace', column: 'running', elapsedSeconds: 723 },
  { id: 'j5', repo: 'tessera-ui', branch: 'fix/toast-focus', title: 'Return focus after toast dismiss', agentInitials: 'KT', agentName: 'Ken', column: 'review', note: 'checks passed', prNumber: 479 },
  { id: 'j6', repo: 'docs-site', branch: 'docs/cli-flags', title: 'Document the --registry flag', agentInitials: 'AL', agentName: 'Ada', column: 'review', note: '2 comments', prNumber: 481 },
  { id: 'j7', repo: 'api-gateway', branch: 'perf/edge-cache', title: 'Cache static headers at the edge', agentInitials: 'KT', agentName: 'Ken', column: 'merged', note: '1h ago', prNumber: 474 },
]

const formatElapsed = (seconds: number) => `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`

/**
 * Copy-and-own Tailwind component. A four-column kanban for agent jobs. Each card has a
 * Promote button that moves it to the next column with a short slide; running jobs tick
 * their elapsed time, Review cards get a PR chip, and column counts stay live.
 */
export function AgentTasksBoardVariant1Dark({
  title = 'Agent jobs',
  summary = '3 agents · 7 jobs today',
  jobs: initialJobs = defaultJobs,
  firstPrNumber = 482,
  onPromote,
  className,
}: AgentTasksBoardVariant1DarkProps) {
  const [jobs, setJobs] = useState<AgentJob[]>(initialJobs)
  const [nextPr, setNextPr] = useState(firstPrNumber)
  const [leaving, setLeaving] = useState<string | null>(null)
  const [entering, setEntering] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const id = setInterval(() => {
      setJobs((current) =>
        current.map((job) => (job.column === 'running' ? { ...job, elapsedSeconds: (job.elapsedSeconds ?? 0) + 1 } : job)),
      )
    }, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!entering) return
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntering(null)))
    return () => cancelAnimationFrame(id)
  }, [entering])

  const promote = (job: AgentJob) => {
    const to = columns[columns.findIndex((column) => column.id === job.column) + 1].id
    setLeaving(job.id)
    setTimeout(() => {
      const moved: AgentJob = {
        ...job,
        column: to,
        elapsedSeconds: to === 'running' ? 0 : job.elapsedSeconds,
        note: to === 'review' ? 'checks running' : to === 'merged' ? 'just now' : job.note,
        prNumber: to === 'review' ? nextPr : job.prNumber,
      }
      if (to === 'review') setNextPr((value) => value + 1)
      setJobs((current) => [moved, ...current.filter((item) => item.id !== job.id)])
      setLeaving(null)
      setEntering(job.id)
      setAnnouncement(`${job.title} moved to ${to}`)
      onPromote?.(moved, to)
    }, 160)
  }

  return (
    <section className={`text-sm ${className ?? ''}`} aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-medium text-gray-100">{title}</h2>
        <p className="text-xs text-gray-400 tabular-nums">{summary}</p>
      </div>
      <div className="-mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
        {columns.map((column) => {
          const columnJobs = jobs.filter((job) => job.column === column.id)
          return (
            <div key={column.id} className="w-[80%] shrink-0 snap-start scroll-ml-6 rounded-xl border border-gray-800 bg-gray-900/50 p-2 sm:w-auto">
              <div className="flex items-center gap-2 px-1 pt-0.5 pb-2">
                <span className={`size-2 rounded-full ${column.dot}`} aria-hidden="true" />
                <h3 className="text-xs font-medium text-gray-300">{column.label}</h3>
                <span className="ml-auto text-xs text-gray-400 tabular-nums" aria-label={`${column.label} count`}>
                  {columnJobs.length}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {columnJobs.map((job) => (
                  <article
                    key={job.id}
                    className="group relative rounded-lg border border-gray-800 bg-gray-900 p-3 shadow-sm shadow-black/20 hover:border-gray-700"
                    style={{
                      transition: entering === job.id ? 'none' : 'transform 200ms cubic-bezier(.2,.8,.2,1), opacity 200ms ease-out',
                      transform: leaving === job.id ? 'translateX(24px) scale(.98)' : entering === job.id ? 'translateX(-24px) scale(.98)' : undefined,
                      opacity: leaving === job.id || entering === job.id ? 0 : 1,
                    }}
                  >
                    <p className="truncate font-mono text-[11px] text-gray-400">
                      {job.repo}
                      <span className="text-gray-600">/</span>
                      {job.branch}
                    </p>
                    <h4 className="mt-1 text-[13px] leading-5 font-medium text-gray-100">{job.title}</h4>
                    <div className="mt-3 flex h-6 items-center gap-2">
                      <span
                        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-gray-800 text-[10px] font-medium text-gray-400"
                        title={`Agent ${job.agentName}`}
                        aria-label={`Agent ${job.agentName}`}
                      >
                        {job.agentInitials}
                      </span>
                      {job.prNumber !== undefined && (job.column === 'review' || job.column === 'merged') && (
                        <a
                          href="#"
                          className={
                            job.column === 'review'
                              ? 'rounded-md border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[11px] text-blue-300 hover:bg-blue-500/15'
                              : 'rounded-md border border-gray-800 bg-gray-800/50 px-1.5 py-0.5 font-mono text-[11px] text-gray-400 hover:bg-gray-800'
                          }
                        >
                          #{job.prNumber}
                        </a>
                      )}
                      <span className="truncate text-xs text-gray-400 tabular-nums">
                        {job.column === 'running' ? formatElapsed(job.elapsedSeconds ?? 0) : job.note}
                      </span>
                      {job.column !== 'merged' && (
                        <button
                          type="button"
                          onClick={() => promote(job)}
                          className="ml-auto rounded-md px-1.5 py-0.5 text-xs font-medium text-gray-400 opacity-100 hover:bg-gray-800 hover:text-gray-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none sm:absolute sm:right-2 sm:bottom-3 sm:bg-gray-900 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          Promote <span aria-hidden="true">→</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              {columnJobs.length === 0 && (
                <p className="rounded-lg border border-dashed border-gray-800 px-3 py-6 text-center text-xs text-gray-500">No jobs</p>
              )}
            </div>
          )
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
