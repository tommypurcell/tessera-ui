'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

function withoutTrailingSlash(value) {
  return value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value
}

// Docs navigation: a sticky sidebar on large screens, a row of pills below that.
export default function DocsSidebar({ groups }) {
  const pathname = withoutTrailingSlash(usePathname())
  const pillsReference = useRef(null)

  // On small screens, bring the current page's pill into view without scrolling the page.
  useEffect(() => {
    const pills = pillsReference.current
    const active = pills?.querySelector('[aria-current="page"]')
    if (active) {
      pills.scrollLeft = active.offsetLeft - pills.clientWidth / 2 + active.clientWidth / 2
    }
  }, [pathname])

  return (
    <>
      <nav aria-label="Docs" className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-gray-200 px-4 py-8 lg:block">
        <div className="space-y-7">
          {groups.map(({ title, docs }) => (
            <div key={title}>
              <p className="px-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">{title}</p>
              <ul className="mt-2 space-y-0.5">
                {docs.map(({ href, title: label }) => {
                  const isActive = pathname === href
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block rounded-md px-2 py-1.5 text-sm transition-colors ${
                          isActive ? 'bg-gray-100 font-medium text-gray-950' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-950'
                        }`}
                      >
                        {label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>
      <nav ref={pillsReference} aria-label="Docs pages" className="sticky top-16 z-30 w-full overflow-x-auto border-b border-gray-200 bg-white/90 backdrop-blur lg:hidden">
        <ul className="flex w-max gap-1.5 px-4 py-2.5">
          {groups
            .flatMap(({ docs }) => docs)
            .map(({ href, title: label }) => {
              const isActive = pathname === href
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`block rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                      isActive ? 'bg-gray-100 font-medium text-gray-950' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-950'
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              )
            })}
        </ul>
      </nav>
    </>
  )
}
