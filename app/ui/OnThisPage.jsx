'use client'

import { FileText } from 'lucide-react'
import { useEffect, useState } from 'react'

// Right-hand "On this page" list. Highlights the section nearest the top of the screen.
export default function OnThisPage({ items, markdownHref }) {
  const [activeId, setActiveId] = useState(items[0]?.id)

  useEffect(() => {
    const sections = items.map(({ id }) => document.getElementById(id)).filter(Boolean)
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting && entry.target.offsetParent !== null)
        if (visible.length > 0) {
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: '-80px 0px -60% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [items])

  return (
    <nav aria-label="On this page" className="sticky top-24 hidden w-56 shrink-0 self-start 2xl:block">
      <p className="text-sm text-gray-500">On this page</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {items.map(({ id, label, className }) => (
          <li key={id} className={className}>
            <a
              href={`#${id}`}
              className={`block transition-colors ${activeId === id ? 'font-medium text-gray-950' : 'text-gray-500 hover:text-gray-950'}`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
      {markdownHref && (
        <a href={markdownHref} className="mt-8 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-950">
          <FileText className="size-4" />
          View as Markdown
        </a>
      )}
    </nav>
  )
}
