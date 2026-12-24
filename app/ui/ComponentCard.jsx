import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import LivePreview from './LivePreview'

export const cardSurface =
  'overflow-hidden rounded-[20px] border border-[#ebebed] bg-white transition-[border-color,transform] duration-150 dark:border-[#27272a] dark:bg-[#161618]'

// Small tier tag after the title of Pro components.
export function ProTag() {
  return (
    <span className="shrink-0 rounded-[5px] bg-[#2563eb]/[0.08] px-1.5 py-px text-[11px] leading-4 font-medium text-[#1d4ed8] dark:bg-[#6d9eff]/[0.14] dark:text-[#a3c2ff]">
      Pro
    </span>
  )
}

function Footer({ component }) {
  const count = component.components.length
  return (
    <>
      <div className="flex min-w-0 items-center gap-2">
        <h3 className="truncate font-sans text-sm font-medium tracking-[-0.005em] text-[#18181b] dark:text-[#ededed]">
          {component.title}
        </h3>
        {component.pro && <ProTag />}
      </div>
      <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-[#71717a] transition-colors group-hover:text-[#3f3f46] dark:text-[#a1a1aa] dark:group-hover:text-[#d4d4d8]">
        {count > 1 ? `${count} variants` : 'Component'}
        <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
      </span>
    </>
  )
}

// One surface, one hairline border: preview on top, name + kind below.
// `live` renders the component's real, interactive example; then only the
// footer row links to the component page, so using the preview never
// navigates. Other cards are one link with a screenshot.
export default function ComponentCard({ component, live = false }) {
  const href = `/components/${component.category}/${component.slug}`
  const { light, dark } = component.thumbnails ?? {}
  const imageClass = 'absolute inset-0 size-full object-contain'
  const footerClass = 'flex h-11 items-center justify-between gap-3 border-t border-[#ebebed] px-4 dark:border-[#27272a]'

  if (live && component.example) {
    return (
      <li>
        <div className={`${cardSurface} hover:border-[#d4d4d8] dark:hover:border-[#3f3f46]`}>
          <div className="relative aspect-[16/10]">
            <LivePreview example={component.example} thumbnails={component.thumbnails} title={component.title} />
          </div>
          <Link href={href} className={`group ${footerClass} transition-colors hover:bg-[#fafafa] dark:hover:bg-[#1a1a1c]`}>
            <Footer component={component} />
          </Link>
        </div>
      </li>
    )
  }

  return (
    <li>
      <Link href={href} className={`group block ${cardSurface} hover:-translate-y-0.5 hover:border-[#d4d4d8] dark:hover:border-[#3f3f46]`}>
        <div className="relative aspect-[16/10]">
          {light && <img src={light} alt="" loading="lazy" className={`${imageClass} ${dark ? 'dark:hidden' : ''}`} />}
          {dark && <img src={dark} alt="" loading="lazy" className={`${imageClass} ${light ? 'hidden dark:block' : ''}`} />}
        </div>
        <div className={footerClass}>
          <Footer component={component} />
        </div>
      </Link>
    </li>
  )
}
