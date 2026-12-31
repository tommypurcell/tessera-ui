import type { ReactNode } from 'react'

export type BulkActionBarAction = {
  label: string
  icon?: ReactNode
  onClick?: () => void
}

export type BulkActionBarVariant1Props = {
  /** Number of selected rows/items. */
  count: number
  actions: BulkActionBarAction[]
  /** Called when the user dismisses the bar / clears the selection. */
  onClear?: () => void
}

/**
 * Copy-and-own Tailwind component. Floating pill-shaped bulk action bar,
 * meant to appear (e.g. fixed to the bottom of the viewport) once one or more
 * rows are selected in a table or list.
 */
export function BulkActionBarVariant1({ count, actions, onClear }: BulkActionBarVariant1Props) {
  return (
    <div
      role="toolbar"
      aria-label="Bulk actions"
      className="flex items-center gap-4 rounded-full border border-gray-200 bg-white py-2 pr-2 pl-4 shadow-lg"
    >
      <span className="text-sm font-medium text-gray-700">
        {count} selected
      </span>

      <div className="h-5 w-px bg-gray-200" aria-hidden="true" />

      <div className="flex items-center gap-1">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            {action.icon}
            <span className="max-sm:sr-only">{action.label}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        aria-label="Clear selection"
        onClick={onClear}
        className="inline-flex size-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="size-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

/** @deprecated Use `BulkActionBarVariant1`. Kept so existing imports keep working. */
export const BulkActionBar = BulkActionBarVariant1
