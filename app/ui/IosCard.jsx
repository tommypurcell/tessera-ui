import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import IosPhone from './IosPhone'

// Same surface and footer as ComponentCard; the preview is a real recording
// playing inside the iPhone frame. Every phone is the same height.
export default function IosCard({ piece, typeLabel }) {
  return (
    <li>
      <Link
        href={`/ios/${piece.slug}`}
        data-ios-hover
        className="group block overflow-hidden rounded-[20px] border border-[#ebebed] bg-white transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[#d4d4d8] dark:border-[#27272a] dark:bg-[#161618] dark:hover:border-[#3f3f46]"
      >
        <div className="flex aspect-[4/5] items-center justify-center bg-[#f5f5f7] dark:bg-[#111113]">
          <IosPhone
            piece={piece}
            className="h-[84%] drop-shadow-[0_10px_18px_rgba(0,0,0,0.12)] dark:drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]"
          />
        </div>
        <div className="flex h-11 items-center justify-between gap-3 border-t border-[#ebebed] px-4 dark:border-[#27272a]">
          <h3 className="truncate font-sans text-sm font-medium tracking-[-0.005em] text-[#18181b] dark:text-[#ededed]">
            {piece.title}
          </h3>
          <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-[#71717a] transition-colors group-hover:text-[#3f3f46] dark:text-[#a1a1aa] dark:group-hover:text-[#d4d4d8]">
            <span className="max-sm:hidden">{typeLabel}</span>
            <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
          </span>
        </div>
      </Link>
    </li>
  )
}
