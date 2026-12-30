import type { HTMLAttributes } from 'react'

export type GoalPacingStatus = 'ahead' | 'on-pace' | 'behind'

export type GoalProgressCardVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  heading?: string
  /** @deprecated Use `heading`. */
  title?: string
  currentValue: string
  targetValue: string
  percentComplete: number
  expectedPercent: number
  pacingStatus: GoalPacingStatus
  projectionNote: string
}

const pacingStylesDark: Record<GoalPacingStatus, { badge: string; dot: string; label: string }> = {
  ahead: { badge: 'bg-green-900/50 text-green-400', dot: 'bg-green-500', label: 'Ahead of pace' },
  'on-pace': { badge: 'bg-green-900/50 text-green-400', dot: 'bg-green-500', label: 'On pace' },
  behind: { badge: 'bg-red-900/50 text-red-400', dot: 'bg-red-500', label: 'Behind pace' },
}

/**
 * Copy-and-own Tailwind component. Goal-tracking card taking a real
 * current/target/pacing contract — pass your own computed values instead of hand-editing markup.
 */
export function GoalProgressCardVariant1Dark({
  className,
  title: deprecatedTitle,
  heading = deprecatedTitle,
  currentValue,
  targetValue,
  percentComplete,
  expectedPercent,
  pacingStatus,
  projectionNote,
  ...props
}: GoalProgressCardVariant1DarkProps) {
  return (
    <div className={`rounded-xl border border-gray-800 bg-gray-900 p-5 ${className ?? ''}`} {...props}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-400">{heading}</h3>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${pacingStylesDark[pacingStatus].badge}`}>
          <span className={`size-1.5 rounded-full ${pacingStylesDark[pacingStatus].dot}`} />
          {pacingStylesDark[pacingStatus].label}
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold text-white">{currentValue}</span>
        <span className="text-sm text-gray-500">of {targetValue}</span>
      </div>

      <div className="relative mt-4 h-2.5 w-full overflow-hidden rounded-full bg-gray-800">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${percentComplete}%` }} />
        <div className="absolute inset-y-0 w-px bg-gray-500" style={{ left: `${expectedPercent}%` }} aria-hidden="true" />
      </div>

      <div className="mt-1.5 flex items-center justify-between text-xs text-gray-500">
        <span>{percentComplete}% of goal</span>
        <span>Expected today: {expectedPercent}%</span>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg bg-gray-800 px-3 py-2.5">
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-4 shrink-0 text-gray-400">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"
          />
        </svg>
        <p className="text-xs text-gray-300">{projectionNote}</p>
      </div>
    </div>
  )
}

/** @deprecated Use `GoalProgressCardVariant1Dark`. Kept so existing imports keep working. */
export const GoalProgressCardDark = GoalProgressCardVariant1Dark
