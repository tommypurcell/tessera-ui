'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

function withoutTrailingSlash(value) {
  return value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value
}

export default function ComponentsSidebar({ groups }) {
  const pathname = withoutTrailingSlash(usePathname())
  const activeItemRef = useRef(null)
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()

  const navReference = useRef(null)

  // Scroll only the sidebar to the active item. scrollIntoView would also
  // scroll the page, so visitors landed partway down every component page.
  useEffect(() => {
    const nav = navReference.current
    const item = activeItemRef.current
    if (!nav || !item) {
      return
    }
    nav.scrollTop = item.offsetTop - nav.offsetTop - nav.clientHeight / 2 + item.clientHeight / 2
  }, [pathname])

  return (
    <nav ref={navReference} aria-label="All components" className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-gray-200 px-4 py-6 lg:block">
      <label className="relative block">
        <span className="sr-only">Search components</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search library"
          className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm placeholder:text-gray-400 focus:border-gray-400 focus:ring-0"
        />
      </label>
      <div className="mt-6 space-y-6">
        {groups.map((group) => {
          const components = search
            ? group.components.filter(({ title }) => title.toLowerCase().includes(search))
            : group.components
          if (search && components.length === 0) {
            return null
          }
          const groupHref = `/components/${group.category}`
          const isGroupActive = pathname === groupHref
          return (
            <div key={group.category}>
              <Link
                ref={isGroupActive ? activeItemRef : undefined}
                href={groupHref}
                className={`block rounded-md px-2 py-1 text-xs font-semibold tracking-wide uppercase transition-colors ${
                  isGroupActive ? 'text-gray-950' : 'text-gray-500 hover:text-gray-950'
                }`}
              >
                {group.title}
              </Link>
              <ul className="mt-1 space-y-0.5">
                {components.map((component) => {
                  const href = `/components/${group.category}/${component.slug}`
                  const isActive = pathname === href
                  return (
                    <li key={component.slug}>
                      <Link
                        ref={isActive ? activeItemRef : undefined}
                        href={href}
                        className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                          isActive ? 'bg-gray-100 font-medium text-gray-950' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-950'
                        }`}
                      >
                        <span className="min-w-0 truncate">{component.title}</span>
                        {component.pro && (
                          <span className="shrink-0 rounded-full border border-violet-600/60 px-1.5 text-[10.5px] leading-4 font-medium text-violet-600 dark:border-violet-400/60 dark:text-violet-400">
                            Pro
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
    </nav>
  )
}
