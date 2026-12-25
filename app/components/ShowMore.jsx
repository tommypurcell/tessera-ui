'use client'

export const PAGE_SIZE = 48

// `?page=N` shows the first N pages of cards. Read once on the client.
export function readPage() {
  const value = Number.parseInt(new URLSearchParams(window.location.search).get('page') ?? '1', 10)
  return Number.isFinite(value) && value > 1 ? value : 1
}

// Keeps `?page=` in the address bar (dropped at page 1) without a navigation.
export function writePage(page) {
  const url = new URL(window.location.href)
  if (page > 1) {
    url.searchParams.set('page', String(page))
  } else {
    url.searchParams.delete('page')
  }
  window.history.replaceState(window.history.state, '', url)
}

// "Showing 48 of 578" and a secondary "Show 48 more" button under a grid.
export default function ShowMore({ shown, total, noun, onMore }) {
  if (total <= shown && total <= PAGE_SIZE) {
    return null
  }
  const next = Math.min(PAGE_SIZE, total - shown)
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <p className="text-sm text-gray-500 tabular-nums" aria-live="polite">
        Showing {shown} of {total} {noun}
      </p>
      {next > 0 && (
        <button
          type="button"
          onClick={onMore}
          className="inline-flex h-10 items-center rounded-xl border border-gray-300 bg-white px-4 text-sm font-medium text-gray-950 transition-colors hover:border-gray-400 hover:bg-gray-50"
        >
          Show {next} more
        </button>
      )}
    </div>
  )
}
