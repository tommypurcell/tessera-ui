'use client'

import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'

import ComponentCard from '../ui/ComponentCard'
import CountTabs from '../ui/CountTabs'
import ShowMore, { PAGE_SIZE, readPage, writePage } from './ShowMore'

// The first cards render the live example; the rest use screenshots.
const LIVE_CARDS = 9

// /components and /components/<collection>: collection tabs and a search box
// that filter every component, then 48 cards at a time with "Show 48 more".
// `?page=3` (the first 144 matches) keeps a longer list shareable. The site
// is a static export, so the page number is read and written on the client.
// `initial` is how many cards show before the first "Show more" (/pro shows
// a short first page).
export default function BrowseGrid({ components, tabs, tint = null, initial = PAGE_SIZE }) {
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(readPage())
  }, [])

  const changePage = (value) => {
    setPage(value)
    writePage(value)
  }
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = components.filter((component) => {
    if (activeTab !== 'all' && component.category !== activeTab) {
      return false
    }
    const text = [component.title, component.description, ...(component.terms ?? [])].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const visible = matches.slice(0, initial + (page - 1) * PAGE_SIZE)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tabs && (
          <div className="max-w-full min-w-0">
            <CountTabs
              label="Collections"
              tabs={[{ id: 'all', label: 'All', count: components.length }, ...tabs]}
              active={activeTab}
              onChange={(id) => {
                setActiveTab(id)
                changePage(1)
              }}
            />
          </div>
        )}
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Search components</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#a1a1aa] dark:text-[#7a7a7f]" />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              changePage(1)
            }}
            placeholder={`Search ${components.length} components`}
            className="h-[38px] w-full rounded-xl border border-[#e4e4e7] bg-white pr-3 pl-9 text-[13px] text-[#18181b] placeholder:text-[#a1a1aa] focus:border-[#a1a1aa] focus:ring-0 dark:!border-[#2a2a2d] dark:!bg-[#151516] dark:text-[#ededed] dark:placeholder:text-[#7a7a7f] dark:focus:!border-[#4a4a4e]"
          />
        </label>
      </div>
      {visible.length > 0 ? (
        <>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((component, index) => (
              <ComponentCard key={`${component.category}/${component.slug}`} component={component} live={index < LIVE_CARDS} tint={tint} />
            ))}
          </ul>
          <ShowMore shown={visible.length} total={matches.length} noun="components" onMore={() => changePage(page + 1)} />
        </>
      ) : (
        <p className="mt-10 text-sm text-gray-500">No components match “{query}”.</p>
      )}
    </>
  )
}
