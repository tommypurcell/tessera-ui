import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import LivePreview from './LivePreview'

// One surface, one hairline border: preview on top, name + kind below.
// `live` renders the component's real example instead of the screenshot, for
// the few cards people see first.
export default function ComponentCard({ component, live = false }) {
  const count = component.components.length
  const { light, dark } = component.thumbnails ?? {}
  const imageClass = 'absolute inset-0 size-full object-contain'
  const example = component.example
  return (
    <li>
      <Link
        href={`/components/${component.category}/${component.slug}`}
        className="group block overflow-hidden rounded-[20px] border border-[#ebebed] bg-white transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[#d4d4d8] dark:border-[#27272a] dark:bg-[#161618] dark:hover:border-[#3f3f46]"
      >
        <div className="relative aspect-[16/10]">
          {live && example ? (
            <LivePreview example={example} thumbnails={component.thumbnails} title={component.title} />
          ) : (
            <>
              {light && <img src={light} alt="" loading="lazy" className={`${imageClass} ${dark ? 'dark:hidden' : ''}`} />}
              {dark && <img src={dark} alt="" loading="lazy" className={`${imageClass} ${light ? 'hidden dark:block' : ''}`} />}
            </>
          )}
        </div>
        <div className="flex h-11 items-center justify-between gap-3 border-t border-[#ebebed] px-4 dark:border-[#27272a]">
          <h3 className="truncate font-sans text-sm font-medium tracking-[-0.005em] text-[#18181b] dark:text-[#ededed]">
            {component.title}
          </h3>
          <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-[#71717a] transition-colors group-hover:text-[#3f3f46] dark:text-[#a1a1aa] dark:group-hover:text-[#d4d4d8]">
            {count > 1 ? `${count} variants` : 'Component'}
            <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
          </span>
        </div>
      </Link>
    </li>
  )
}
