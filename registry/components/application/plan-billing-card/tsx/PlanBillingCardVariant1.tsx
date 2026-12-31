export type PlanBillingCardVariant1Props = {
  planName: string
  price: string
  status?: string
  usageLabel: string
  usageCurrent: number
  usageLimit: number
  renewalDate: string
  onManage?: () => void
  onUpgrade?: () => void
  /** Shows a spinner and blocks repeat clicks while the plan change is in flight. */
  upgrading?: boolean
  upgradeLabel?: string
  /** Tints the status badge amber, e.g. for a plan that cancels at period end. */
  canceling?: boolean
  className?: string
}

/**
 * Copy-and-own Tailwind component. Current-plan summary card: plan name, price,
 * an active-status badge, a usage bar with current/limit counts, the renewal
 * date, and Manage/Upgrade actions. Distinct from Usage Meter (a bare quota
 * tile) and Pricing (a plan-comparison table) — this is the account-settings
 * "what am I on right now" summary.
 */
export function PlanBillingCardVariant1({
  planName,
  price,
  status = 'Active',
  usageLabel,
  usageCurrent,
  usageLimit,
  renewalDate,
  onManage,
  onUpgrade,
  upgrading = false,
  upgradeLabel = 'Upgrade',
  canceling = false,
  className,
}: PlanBillingCardVariant1Props) {
  const percent = Math.min(100, Math.round((usageCurrent / usageLimit) * 100))

  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-5 ${className ?? ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-gray-400 uppercase">Current plan</p>
          <div className="mt-1 flex items-baseline gap-1">
            <h3 className="text-lg font-semibold text-gray-900">{planName}</h3>
            <span className="text-sm text-gray-500">&middot; {price}</span>
          </div>
        </div>
        <span data-canceling={canceling || undefined} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors duration-200 data-canceling:bg-amber-50 data-canceling:text-amber-700">{status}</span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-gray-700">{usageLabel}</span>
          <span className="text-gray-500">
            {usageCurrent.toLocaleString()} / {usageLimit.toLocaleString()}
          </span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-blue-600 transition-[width] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500">
        Renews on <span className="font-medium text-gray-700">{renewalDate}</span>
      </p>

      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onManage} className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition active:scale-[.98] motion-reduce:transition-none">
          Manage plan
        </button>
        <button
          type="button"
          onClick={onUpgrade}
          disabled={upgrading}
          aria-busy={upgrading || undefined}
          data-busy={upgrading || undefined}
          className="group flex flex-1 items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-500 transition active:scale-[.98] data-busy:cursor-progress data-busy:opacity-80 motion-reduce:transition-none"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="hidden size-3.5 animate-spin group-data-busy:block">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span>{upgradeLabel}</span>
        </button>
      </div>
    </div>
  )
}

/** @deprecated Use `PlanBillingCardVariant1`. Kept so existing imports keep working. */
export const PlanBillingCard = PlanBillingCardVariant1
