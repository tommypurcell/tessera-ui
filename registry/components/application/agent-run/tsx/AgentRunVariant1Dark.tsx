import { useEffect, useRef, useState } from 'react'

export type AgentRunStepStatus = 'done' | 'running' | 'pending' | 'approval' | 'denied' | 'skipped'
export type AgentRunStep = {
  title: string
  detail: string
  /** Detail shown once the step completes. */
  doneDetail?: string
  duration?: string
  doneDuration?: string
  needsApproval?: boolean
  /** Lines cycled through while the step runs. */
  log?: string[]
  status: AgentRunStepStatus
}
type RunState = 'running' | 'approval' | 'done' | 'stopped'

export type AgentRunVariant1DarkProps = {
  title?: string
  model?: string
  repo?: string
  steps?: AgentRunStep[]
  startElapsedSeconds?: number
  /** Time each remaining step takes to animate after approval. */
  stepMs?: number
  onDecision?: (decision: 'approved' | 'denied') => void
  className?: string
}

const DEFAULT_STEPS: AgentRunStep[] = [
  { title: 'Read repository', detail: '184 files indexed · main@8f3c2a1', duration: '4.2 s', status: 'done' },
  { title: 'Plan changes', detail: 'Token bucket per API key, 120 requests a minute', duration: '6.8 s', status: 'done' },
  {
    title: 'Edit 3 files',
    detail: 'Writing middleware, route wiring and tests',
    doneDetail: '+126 −14 across 3 files',
    doneDuration: '11.4 s',
    log: ['src/middleware/rate-limit.ts', 'src/routes/v1.ts', 'test/rate-limit.test.ts'],
    status: 'running',
  },
  { title: 'Run shell command', detail: 'pnpm test --filter api in the sandbox', needsApproval: true, status: 'pending' },
  { title: 'Run tests', detail: '48 tests in api/', doneDetail: '48 passed · 0 failed', doneDuration: '2.1 s', status: 'pending' },
  { title: 'Open PR', detail: 'Draft PR against main', doneDetail: 'Draft PR #482 opened against main', doneDuration: '1.3 s', status: 'pending' },
]

const BADGES: Record<RunState, [string, string]> = {
  running: ['Running', 'bg-blue-500/10 text-blue-300'],
  approval: ['Needs approval', 'bg-amber-500/10 text-amber-300'],
  done: ['Completed', 'bg-green-500/10 text-green-400'],
  stopped: ['Stopped', 'bg-red-500/10 text-red-400'],
}

const SR_LABELS: Record<AgentRunStepStatus, string> = {
  done: 'Done',
  running: 'Running',
  pending: 'Pending',
  approval: 'Waiting for approval',
  denied: 'Denied',
  skipped: 'Skipped',
}

function StepIcon({ status }: { status: AgentRunStepStatus }) {
  return (
    <span className="relative z-10 flex size-5 shrink-0 items-center justify-center bg-gray-900" aria-hidden="true">
      {status === 'done' ? (
        <span className="flex size-5 items-center justify-center rounded-full bg-green-500 text-white">
          <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
          </svg>
        </span>
      ) : status === 'running' ? (
        <span className="block size-4 animate-spin rounded-full border-2 border-gray-800 border-t-blue-500" />
      ) : status === 'approval' ? (
        <span className="flex size-5 items-center justify-center rounded-full bg-amber-400 text-white">
          <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <path strokeLinecap="round" d="M12 7v6m0 4v.01" />
          </svg>
        </span>
      ) : status === 'denied' ? (
        <span className="flex size-5 items-center justify-center rounded-full bg-red-500 text-white">
          <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <path strokeLinecap="round" d="M7 7l10 10M17 7 7 17" />
          </svg>
        </span>
      ) : status === 'skipped' ? (
        <span className="block size-4 rounded-full border-2 border-dashed border-gray-700" />
      ) : (
        <span className="block size-2 rounded-full bg-gray-600" />
      )}
    </span>
  )
}

function formatClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/**
 * Copy-and-own Tailwind component. One agent task as a vertical step list with live durations,
 * a running log line, an approval gate that pauses the run, elapsed time and a progress bar.
 */
export function AgentRunVariant1Dark({
  title = 'Add rate limiting to the public API',
  model = 'Claude Opus 5.5',
  repo = 'tessera/api',
  steps: initialSteps = DEFAULT_STEPS,
  startElapsedSeconds = 42,
  stepMs = 600,
  onDecision,
  className,
}: AgentRunVariant1DarkProps) {
  const [steps, setSteps] = useState(initialSteps)
  const [runState, setRunState] = useState<RunState>('running')
  const [elapsed, setElapsed] = useState(startElapsedSeconds)
  const [waited, setWaited] = useState(0)
  const [logIndex, setLogIndex] = useState(0)
  const [runId, setRunId] = useState(0)
  const timers = useRef<number[]>([])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  const update = (index: number, patch: Partial<AgentRunStep>) =>
    setSteps((current) => current.map((step, i) => (i === index ? { ...step, ...patch } : step)))
  const finish = (index: number) =>
    setSteps((current) =>
      current.map((step, i) =>
        i === index
          ? { ...step, status: 'done', detail: step.doneDetail ?? step.detail, duration: step.doneDuration ?? step.duration }
          : step,
      ),
    )

  // Script the running step, then pause on the approval gate.
  useEffect(() => {
    const running = initialSteps.findIndex((step) => step.status === 'running')
    const gate = initialSteps.findIndex((step) => step.needsApproval)
    const lines = initialSteps[running]?.log ?? []
    lines.forEach((_, n) => later(() => setLogIndex(n), n * stepMs))
    later(() => {
      if (running >= 0) finish(running)
      if (gate >= 0) {
        update(gate, { status: 'approval' })
        setRunState('approval')
      }
    }, Math.max(lines.length, 1) * stepMs)
    const pending = timers.current
    return () => pending.forEach(window.clearTimeout)
  }, [runId])

  useEffect(() => {
    if (runState === 'done' || runState === 'stopped') return
    const tick = window.setInterval(() => {
      setElapsed((s) => s + 1)
      if (runState === 'approval') setWaited((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(tick)
  }, [runState])

  const gate = steps.findIndex((step) => step.needsApproval)

  const approve = () => {
    update(gate, { status: 'done', duration: `${waited + 1} s`, detail: 'Approved by you' })
    setRunState('running')
    onDecision?.('approved')
    const rest = steps.map((_, i) => i).filter((i) => i > gate)
    rest.forEach((index, n) => {
      later(() => update(index, { status: 'running' }), n * stepMs)
      later(() => finish(index), (n + 1) * stepMs)
    })
    later(() => setRunState('done'), rest.length * stepMs)
  }

  const deny = () => {
    setSteps((current) =>
      current.map((step, i) =>
        i === gate
          ? { ...step, status: 'denied', duration: '', detail: 'Denied by you' }
          : i > gate
            ? { ...step, status: 'skipped', duration: 'Skipped' }
            : step,
      ),
    )
    setRunState('stopped')
    onDecision?.('denied')
  }

  const rerun = () => {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    setSteps(initialSteps)
    setRunState('running')
    setElapsed(startElapsedSeconds)
    setWaited(0)
    setLogIndex(0)
    setRunId((id) => id + 1)
  }

  const doneCount = steps.filter((step) => step.status === 'done').length
  const [badgeLabel, badgeClass] = BADGES[runState]

  return (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className ?? ''}`} aria-label="Agent run">
      <header className="border-b border-gray-800 px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-medium text-gray-100 sm:truncate">{title}</h2>
            <p className="mt-0.5 text-xs text-gray-400 sm:truncate">
              {model} · <span className="font-mono">{repo}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${badgeClass}`} aria-live="polite">
              {badgeLabel}
            </span>
            <span className="w-9 text-right text-xs text-gray-400 tabular-nums" aria-label="Elapsed time">
              {formatClock(elapsed)}
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-1 flex-1 overflow-hidden rounded-full bg-gray-800"
            role="progressbar"
            aria-label="Run progress"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={doneCount}
          >
            <div className="h-full rounded-full bg-blue-500 transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          <span className="text-xs text-gray-400 tabular-nums">
            {doneCount} of {steps.length}
          </span>
        </div>
      </header>

      <ol className="px-4 py-4">
        {steps.map((step, index) => {
          const muted = step.status === 'pending' || step.status === 'skipped'
          return (
            <li key={step.title} className="group relative flex gap-3 pb-5 last:pb-0" data-status={step.status}>
              <span className="absolute top-5 bottom-0 left-[9.5px] w-px bg-gray-700 group-last:hidden" aria-hidden="true" />
              <StepIcon status={step.status} />
              <div className="min-w-0 flex-1">
                <span className="sr-only">{SR_LABELS[step.status]}: </span>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`truncate text-sm font-medium ${
                        step.status === 'skipped' ? 'text-gray-500 line-through' : muted ? 'text-gray-400' : 'text-gray-100'
                      }`}
                    >
                      {step.title}
                    </span>
                    {step.status === 'approval' ? (
                      <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-medium text-amber-300">Needs approval</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-gray-400 tabular-nums">{step.duration}</span>
                </div>
                <p className="mt-0.5 truncate text-xs text-gray-400">{step.detail}</p>
                {step.status === 'running' && step.log ? (
                  <p className="mt-1 truncate font-mono text-xs text-gray-400">› editing {step.log[logIndex]}</p>
                ) : null}
                {step.status === 'approval' && index === gate ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={approve}
                      className="inline-flex h-7 items-center rounded-md bg-blue-500 px-3 text-[13px] font-medium text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={deny}
                      className="inline-flex h-7 items-center rounded-md border border-gray-800 px-3 text-[13px] font-medium text-gray-300 hover:bg-gray-800/50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                    >
                      Deny
                    </button>
                    <span className="text-xs text-gray-400">Run paused until you decide</span>
                  </div>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>

      <footer className="flex items-center justify-between gap-3 border-t border-gray-800 px-4 py-2.5 text-xs text-gray-400">
        <span>Sandbox · 2 vCPU · network off</span>
        {runState === 'done' || runState === 'stopped' ? (
          <button
            type="button"
            onClick={rerun}
            className="rounded-md px-2 py-1 font-medium text-gray-300 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            Run again
          </button>
        ) : null}
      </footer>
    </section>
  )
}
