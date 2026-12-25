import { useEffect, useState, type KeyboardEvent } from 'react'

export type PlanState = 'draft' | 'running' | 'done'

export type AgentPlanEditorVariant1DarkProps = {
  title?: string
  agentName?: string
  initialSteps?: string[]
  stepIntervalMs?: number
  onStart?: (steps: string[]) => void
  onComplete?: (steps: string[]) => void
  className?: string
}

const defaultSteps = [
  'Read auth/session.ts and map the cookie flow',
  'Add SessionToken table migration',
  'Replace JWT checks in middleware.ts',
  'Fix the 14 failing tests in auth.spec.ts',
  'Run pnpm test and open a draft PR',
]

/**
 * Copy-and-own Tailwind component. An editable agent plan: drag or arrow-key to reorder,
 * click a step to edit it inline, add steps at the bottom. Start locks the plan and turns it
 * into a live checklist that ticks off one step at a time with a running indicator.
 */
export function AgentPlanEditorVariant1Dark({
  title = 'Move auth from JWT to session tokens',
  agentName = 'Build agent',
  initialSteps = defaultSteps,
  stepIntervalMs = 700,
  onStart,
  onComplete,
  className,
}: AgentPlanEditorVariant1DarkProps) {
  const [steps, setSteps] = useState<string[]>(initialSteps)
  const [state, setState] = useState<PlanState>('draft')
  const [done, setDone] = useState(0)
  const [editing, setEditing] = useState<number | null>(null)
  const [draftText, setDraftText] = useState('')
  const [newStep, setNewStep] = useState('')
  const [dragFrom, setDragFrom] = useState<number | null>(null)

  useEffect(() => {
    if (state !== 'running') return
    if (done >= steps.length) {
      setState('done')
      onComplete?.(steps)
      return
    }
    const id = setTimeout(() => setDone((value) => value + 1), stepIntervalMs)
    return () => clearTimeout(id)
  }, [state, done, steps, stepIntervalMs, onComplete])

  const move = (from: number, to: number) => {
    if (to < 0 || to >= steps.length) return
    setSteps((current) => {
      const next = [...current]
      next.splice(to, 0, next.splice(from, 1)[0])
      return next
    })
  }

  const saveEdit = (save: boolean) => {
    if (editing === null) return
    if (save && draftText.trim()) {
      setSteps((current) => current.map((step, index) => (index === editing ? draftText.trim() : step)))
    }
    setEditing(null)
  }

  const handleKeys = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    move(index, event.key === 'ArrowUp' ? index - 1 : index + 1)
  }

  const start = () => {
    if (state === 'done') {
      setState('draft')
      setDone(0)
      return
    }
    setEditing(null)
    setDone(0)
    setState('running')
    onStart?.(steps)
  }

  const total = steps.length
  const draft = state === 'draft'

  return (
    <section className={`overflow-hidden rounded-xl border border-gray-800 bg-gray-900 text-sm shadow-sm ${className ?? ''}`} aria-label={`Plan: ${title}`}>
      <header className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-gray-400">Plan · {agentName}</p>
            <h2 className="mt-0.5 truncate font-medium text-gray-100">{title}</h2>
          </div>
          <p className="shrink-0 text-xs text-gray-400 tabular-nums" aria-live="polite">
            {draft ? `Draft · ${total} steps` : `${done} of ${total} done`}
          </p>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-gray-800" role="progressbar" aria-label="Plan progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="h-full rounded-full bg-blue-500 transition-[width] duration-500 ease-out" style={{ width: `${draft ? 0 : (done / total) * 100}%` }} />
        </div>
      </header>

      <ol className="divide-y divide-gray-800 border-y border-gray-800">
        {steps.map((step, index) => {
          const running = !draft && index === done
          const tone = draft ? 'cursor-text text-gray-100' : index < done ? 'text-gray-400' : running ? 'font-medium text-gray-100' : 'text-gray-400'
          return (
            <li
              key={`${step}-${index}`}
              draggable={draft}
              onDragStart={() => setDragFrom(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragFrom !== null) move(dragFrom, index)
                setDragFrom(null)
              }}
              onDragEnd={() => setDragFrom(null)}
              className={`group flex items-center gap-2 px-2 py-2 transition-colors ${draft ? 'hover:bg-gray-800/50' : running ? 'bg-blue-500/10' : ''} ${dragFrom === index ? 'opacity-40' : ''}`}
            >
              {draft ? (
                <button
                  type="button"
                  onKeyDown={(event) => handleKeys(event, index)}
                  aria-label={`Reorder step ${index + 1}, use arrow keys`}
                  className="cursor-grab rounded p-0.5 text-gray-600 group-hover:text-gray-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                >
                  <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <circle cx="9" cy="6" r="1.5" />
                    <circle cx="15" cy="6" r="1.5" />
                    <circle cx="9" cy="12" r="1.5" />
                    <circle cx="15" cy="12" r="1.5" />
                    <circle cx="9" cy="18" r="1.5" />
                    <circle cx="15" cy="18" r="1.5" />
                  </svg>
                </button>
              ) : (
                <span className="w-5" />
              )}

              {draft ? (
                <span className="flex size-5 items-center justify-center rounded-full border border-gray-800 text-[11px] text-gray-400 tabular-nums">{index + 1}</span>
              ) : index < done ? (
                <span className="flex size-5 items-center justify-center rounded-full bg-blue-500 text-white">
                  <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
                  </svg>
                  <span className="sr-only">Done: </span>
                </span>
              ) : running ? (
                <span className="flex size-5 items-center justify-center">
                  <svg className="size-3.5 animate-spin text-blue-400" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  <span className="sr-only">Running: </span>
                </span>
              ) : (
                <span className="size-5 rounded-full border border-dashed border-gray-700">
                  <span className="sr-only">Pending: </span>
                </span>
              )}

              {editing === index ? (
                <input
                  autoFocus
                  value={draftText}
                  aria-label={`Edit step ${index + 1}`}
                  onChange={(event) => setDraftText(event.target.value)}
                  onBlur={() => saveEdit(true)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') saveEdit(true)
                    if (event.key === 'Escape') saveEdit(false)
                  }}
                  className="min-w-0 flex-1 rounded border-0 bg-gray-900 px-1 py-0.5 text-sm text-gray-100 ring-1 ring-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <span
                  onClick={() => {
                    if (!draft) return
                    setDraftText(step)
                    setEditing(index)
                  }}
                  className={`min-w-0 flex-1 rounded px-1 py-0.5 ${tone}`}
                >
                  {step}
                </span>
              )}
              {running && <span className="shrink-0 pr-2 text-xs text-blue-300">Running</span>}
            </li>
          )
        })}
      </ol>

      {draft && (
        <div className="flex items-center gap-2 px-4 py-2">
          <svg className="size-4 shrink-0 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          <input
            type="text"
            value={newStep}
            onChange={(event) => setNewStep(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || !newStep.trim()) return
              setSteps((current) => [...current, newStep.trim()])
              setNewStep('')
            }}
            placeholder="Add a step, press Enter"
            aria-label="Add a step"
            className="w-full border-0 bg-transparent p-1 text-sm text-gray-100 placeholder:text-gray-500 focus:ring-0"
          />
        </div>
      )}

      <footer className="flex items-center justify-between gap-3 border-t border-gray-800 bg-gray-800/50 px-4 py-3">
        <p className="text-xs text-gray-400">
          {draft ? 'Drag to reorder. Click a step to edit.' : state === 'running' ? 'Locked while the agent works.' : 'All steps finished.'}
        </p>
        <button
          type="button"
          onClick={start}
          disabled={state === 'running'}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-1.5 font-medium text-white hover:bg-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ring-offset-gray-900 focus-visible:outline-none disabled:cursor-default disabled:bg-gray-700 disabled:text-gray-400"
        >
          {state !== 'done' && (
            <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 5v14l12-7z" />
            </svg>
          )}
          {draft ? 'Start' : state === 'running' ? 'Running' : 'Edit plan'}
        </button>
      </footer>
    </section>
  )
}
