'use client'

import { Search } from 'lucide-react'
import { useState } from 'react'

import ComponentCard from './ComponentCard'
import CountTabs from './CountTabs'

// The first cards render the live example; the rest use screenshots.
const LIVE_CARDS = 9

// Card grid with a search box that filters by name, description and tags.
export default function ComponentGrid({ components, tabs }) {
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const visible = components.filter((component) => {
    if (activeTab !== 'all' && component.category !== activeTab) {
      return false
    }
    const text = [component.title, component.description, ...(component.terms ?? [])].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tabs && (
          <div className="max-w-full min-w-0">
            <CountTabs
              label="Collections"
              tabs={[{ id: 'all', label: 'All', count: components.length }, ...tabs]}
              active={activeTab}
              onChange={setActiveTab}
            />
          </div>
        )}
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Search components</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#a1a1aa] dark:text-[#7a7a7f]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${components.length} components`}
            className="h-[38px] w-full rounded-xl border border-[#e4e4e7] bg-white pr-3 pl-9 text-[13px] text-[#18181b] placeholder:text-[#a1a1aa] focus:border-[#a1a1aa] focus:ring-0 dark:!border-[#2a2a2d] dark:!bg-[#151516] dark:text-[#ededed] dark:placeholder:text-[#7a7a7f] dark:focus:!border-[#4a4a4e]"
          />
        </label>
      </div>
      {visible.length > 0 ? (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((component, index) => (
            <ComponentCard key={`${component.category}/${component.slug}`} component={component} live={index < LIVE_CARDS} />
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-sm text-gray-500">No components match “{query}”.</p>
      )}
    </>
  )
}
