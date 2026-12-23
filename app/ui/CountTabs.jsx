// Segmented pill tabs with counts ("Product UI 474"). Scrolls sideways on
// narrow screens instead of wrapping.
export default function CountTabs({ label, tabs, active, onChange }) {
  return (
    <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
      <div
        role="tablist"
        aria-label={label}
        className="inline-flex gap-0.5 rounded-xl bg-[#f1f1f2] p-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.05)] dark:bg-white/[0.045] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
      >
        {tabs.map(({ id, label: tabLabel, count }) => {
          const selected = id === active
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(id)}
              className={`flex h-8 shrink-0 items-center gap-[7px] rounded-[9px] px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                selected
                  ? 'bg-white text-[#18181b] shadow-[0_0_0_0.5px_rgba(0,0,0,0.14),0_1px_2px_rgba(0,0,0,0.07)] dark:bg-white/10 dark:text-[#ededed] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.4)]'
                  : 'text-[#52525b] hover:text-[#18181b] dark:text-[#b8b8bc] dark:hover:text-[#ededed]'
              }`}
            >
              {tabLabel}
              <span className="text-xs font-normal text-[#71717a] tabular-nums dark:text-[#8e8e93]">{count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
