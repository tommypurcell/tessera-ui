import Link from 'next/link'

// Segmented pill tabs with counts ("Product UI 474"), styled like the
// header nav pill. Scrolls sideways on
// narrow screens instead of wrapping. A tab with `link` is a link to another
// page (the iOS tab) and keeps the same look.
export default function CountTabs({ label, tabs, active, onChange }) {
  return (
    <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
      <div
        role="tablist"
        aria-label={label}
        className="inline-flex gap-0.5 rounded-xl border border-gray-200 bg-gray-100 p-1"
      >
        {tabs.map(({ id, label: tabLabel, count, link }) => {
          const selected = id === active
          const className = `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
            selected
              ? 'bg-white text-gray-950 shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-white/10 dark:shadow-none'
              : 'text-gray-600 hover:bg-white hover:text-gray-950 dark:hover:bg-white/10'
          }`
          const content = (
            <>
              {tabLabel}
              <span className="text-xs font-normal text-gray-500 tabular-nums">{count}</span>
            </>
          )
          if (link) {
            return (
              <Link key={id} href={link} className={className}>
                {content}
              </Link>
            )
          }
          return (
            <button key={id} type="button" role="tab" aria-selected={selected} onClick={() => onChange(id)} className={className}>
              {content}
            </button>
          )
        })}
      </div>
    </div>
  )
}
