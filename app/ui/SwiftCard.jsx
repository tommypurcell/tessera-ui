import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import { cardSurface } from './ComponentCard'
import IosPhone from './IosPhone'

// A SwiftUI piece in a component grid: same surface, size and footer as
// ComponentCard, with the recording playing inside the iPhone frame.
export default function SwiftCard({ piece }) {
  return (
    <li>
      <Link
        href={`/ios/${piece.slug}`}
        data-ios-hover
        className={`group block ${cardSurface} hover:-translate-y-0.5 hover:border-[#d4d4d8] dark:hover:border-[#3f3f46]`}
      >
        <div className="relative flex aspect-[16/10] items-center justify-center bg-[#f4f4f5] dark:bg-[#111113]">
          <IosPhone
            piece={piece}
            className="h-[88%] drop-shadow-[0_8px_14px_rgba(0,0,0,0.12)] dark:drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
          />
        </div>
        <div className="flex h-11 items-center justify-between gap-3 border-t border-[#ebebed] px-4 dark:border-[#27272a]">
          <h3 className="truncate font-sans text-sm font-medium tracking-[-0.005em] text-[#18181b] dark:text-[#ededed]">
            {piece.title}
          </h3>
          <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-[#71717a] transition-colors group-hover:text-[#3f3f46] dark:text-[#a1a1aa] dark:group-hover:text-[#d4d4d8]">
            SwiftUI
            <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
          </span>
        </div>
      </Link>
    </li>
  )
}
