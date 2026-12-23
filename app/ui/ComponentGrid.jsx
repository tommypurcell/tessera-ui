'use client'

import { Search } from 'lucide-react'
import { useState } from 'react'

import ComponentCard from './ComponentCard'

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
        <div role="tablist" aria-label="Collections" className="inline-flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1">
          {[{ id: 'all', label: 'All', count: components.length }, ...tabs].map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${activeTab === id ? 'bg-white text-gray-950 shadow-sm' : 'text-gray-500 hover:text-gray-950'}`}
            >
              {label} <span className="ml-1 text-gray-400">{count}</span>
            </button>
          ))}
        </div>
      )}
      <label className="relative block w-full max-w-xs">
        <span className="sr-only">Search components</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${components.length} components`}
          className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm placeholder:text-gray-400 focus:border-gray-400 focus:ring-0"
        />
      </label>
      </div>
      {visible.length > 0 ? (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((component) => (
            <ComponentCard key={`${component.category}/${component.slug}`} component={component} />
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-sm text-gray-500">No components match “{query}”.</p>
      )}
    </>
  )
}
