import { useEffect, useState } from 'react'

export type ApprovalRisk = 'low' | 'medium' | 'high'
export type ApprovalDecision = 'deny' | 'once' | 'always'
export type ApprovalScope = 'session' | 'project'

export type AgentApprovalCardVariant1Props = {
  agentName?: string
  command?: string
  cwd?: string
  risk?: ApprovalRisk
  affectedFiles?: number
  affectedSize?: string
  previewPaths?: string[]
  undoSeconds?: number
  onDecide?: (decision: ApprovalDecision, scope?: ApprovalScope) => void
  onUndo?: () => void
  className?: string
}

const riskStyles: Record<ApprovalRisk, { label: string; badge: string; dot: string }> = {
  low: { label: 'Low risk', badge: 'bg-green-50 text-green-700 ring-green-200', dot: 'bg-green-500' },
  medium: { label: 'Medium risk', badge: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500' },
  high: { label: 'High risk', badge: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500' },
}

const ringLength = 50.27

function clock(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/**
 * Copy-and-own Tailwind component. An agent permission request with a risk badge, a diff-like
 * detail block and Deny / Allow once / Always allow. Always allow asks for a scope first; any
 * decision compresses the card to a one-line receipt with a 5 second Undo countdown ring.
 */
export function AgentApprovalCardVariant1({
  agentName = 'Build agent',
  command = 'rm -rf dist/',
  cwd = '~/code/tessera-ui',
  risk = 'high',
  affectedFiles = 214,
  affectedSize = '18.6 MB',
  previewPaths = ['dist/index.html', 'dist/assets/app-3f9c1a.js', 'dist/assets/app-3f9c1a.css'],
  undoSeconds = 5,
  onDecide,
  onUndo,
  className,
}: AgentApprovalCardVariant1Props) {
  const [scopeOpen, setScopeOpen] = useState(false)
  const [scope, setScope] = useState<ApprovalScope>('session')
  const [decision, setDecision] = useState<ApprovalDecision | null>(null)
  const [decidedAt, setDecidedAt] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [waited, setWaited] = useState(42)
  const riskStyle = riskStyles[risk]

  useEffect(() => {
    if (decision) return
    const id = setInterval(() => setWaited((value) => value + 1), 1000)
    return () => clearInterval(id)
  }, [decision])

  useEffect(() => {
    if (!decision || secondsLeft <= 0) return
    const id = setTimeout(() => setSecondsLeft((value) => value - 1), 1000)
    return () => clearTimeout(id)
  }, [decision, secondsLeft])

  const decide = (kind: ApprovalDecision) => {
    setScopeOpen(false)
    setDecision(kind)
    setDecidedAt(clock(new Date()))
    setSecondsLeft(undoSeconds)
    onDecide?.(kind, kind === 'always' ? scope : undefined)
  }

  const undo = () => {
    setDecision(null)
    setSecondsLeft(0)
    onUndo?.()
  }

  const label = decision === 'deny' ? 'Denied' : decision === 'once' ? 'Allowed once' : 'Always allowed'
  const scopeLabel = decision === 'always' ? ` · ${scope === 'session' ? 'this session' : 'this project'}` : ''
  const hiddenCount = affectedFiles - previewPaths.length

  return (
    <section
      className={`overflow-hidden rounded-xl border border-gray-200 bg-white text-sm shadow-sm ${className ?? ''}`}
      aria-label={`Approval request: ${command}`}
    >
      {decision ? (
        <div className="flex items-center gap-2 px-4 py-2.5">
          <span
            className={`flex size-5 shrink-0 items-center justify-center rounded-full ${decision === 'deny' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}
            aria-hidden="true"
          >
            <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path strokeLinecap="round" strokeLinejoin="round" d={decision === 'deny' ? 'M7 7l10 10M17 7 7 17' : 'm5 12 5 5 9-10'} />
            </svg>
          </span>
          <p className="min-w-0 flex-1 truncate text-gray-500">
            <span className="font-medium text-gray-900">{label}</span> · <span className="tabular-nums">{decidedAt}</span>
            {scopeLabel} · <code className="font-mono text-xs">{command}</code>
          </p>
          {secondsLeft > 0 && (
            <button
              type="button"
              onClick={undo}
              aria-label={`Undo, ${secondsLeft} seconds left`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
            >
              <svg className="size-4 -rotate-90" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="10" r="8" fill="none" strokeWidth="2" className="stroke-gray-200" />
                <circle
                  cx="10"
                  cy="10"
                  r="8"
                  fill="none"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="stroke-blue-600"
                  strokeDasharray={ringLength}
                  strokeDashoffset={ringLength * (1 - (secondsLeft - 1) / undoSeconds)}
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
              </svg>
              Undo <span className="text-gray-400 tabular-nums">{secondsLeft}</span>
            </button>
          )}
        </div>
      ) : (
        <div>
          <div className="flex items-start gap-3 p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-500" aria-hidden="true">
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="m5 8 4 4-4 4M12 17h7" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500">{agentName} · shell command</p>
              <h2 className="mt-0.5 font-medium text-gray-900">
                Run <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[13px]">{command}</code> in repo
              </h2>
            </div>
            <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${riskStyle.badge}`}>
              <span className={`size-1.5 rounded-full ${riskStyle.dot}`} />
              {riskStyle.label}
            </span>
          </div>

          <div className="mx-4 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 font-mono text-xs leading-5">
            <dl className="divide-y divide-gray-200">
              <div className="flex gap-3 px-3 py-1.5">
                <dt className="w-16 shrink-0 text-gray-500">command</dt>
                <dd className="min-w-0 truncate text-gray-900">{command}</dd>
              </div>
              <div className="flex gap-3 px-3 py-1.5">
                <dt className="w-16 shrink-0 text-gray-500">cwd</dt>
                <dd className="min-w-0 truncate text-gray-900">{cwd}</dd>
              </div>
              <div className="flex gap-3 px-3 py-1.5">
                <dt className="w-16 shrink-0 text-gray-500">affects</dt>
                <dd className="min-w-0 text-gray-900">
                  <span className="tabular-nums">{affectedFiles}</span> files · <span className="tabular-nums">{affectedSize}</span>
                </dd>
              </div>
            </dl>
            <div className="border-t border-gray-200 bg-white px-3 py-2 text-red-700">
              {previewPaths.map((filePath) => (
                <p key={filePath}>- {filePath}</p>
              ))}
              {hiddenCount > 0 && <p className="text-gray-500">  … {hiddenCount} more files</p>}
            </div>
          </div>

          {scopeOpen && (
            <div className="px-4 pt-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-xs text-gray-500">
                  Always allow <code className="font-mono">{command}</code> for
                </span>
                <div role="radiogroup" aria-label="Always allow scope" className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
                  {(['session', 'project'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={scope === option}
                      onClick={() => setScope(option)}
                      className={`rounded-md px-2.5 py-1 font-medium focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                        scope === option ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200' : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {option === 'session' ? 'This session' : 'This project'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 p-4">
            <p className="mr-auto hidden text-xs text-gray-500 tabular-nums sm:block">
              Waiting {Math.floor(waited / 60)}:{String(waited % 60).padStart(2, '0')}
            </p>
            <button
              type="button"
              onClick={() => (scopeOpen ? setScopeOpen(false) : decide('deny'))}
              className="rounded-lg px-3 py-1.5 font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {scopeOpen ? 'Cancel' : 'Deny'}
            </button>
            <button
              type="button"
              onClick={() => decide('once')}
              className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-900 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Allow once
            </button>
            <button
              type="button"
              aria-expanded={scopeOpen}
              onClick={() => (scopeOpen ? decide('always') : setScopeOpen(true))}
              className="rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {scopeOpen ? 'Confirm' : 'Always allow'}
            </button>
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {decision ? `${label}${scopeLabel} at ${decidedAt}. Undo available for ${undoSeconds} seconds.` : ''}
      </p>
    </section>
  )
}
