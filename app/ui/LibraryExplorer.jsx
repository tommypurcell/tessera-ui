'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'

import ComponentCard from './ComponentCard'

// Homepage "Explore the library": one tab per collection, six cards each.
export default function LibraryExplorer({ collections }) {
  const [activeCategory, setActiveCategory] = useState(collections[0].category)
  const active = collections.find(({ category }) => category === activeCategory)

  return (
    <section className="mx-auto max-w-7xl px-4 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">Explore the library</h2>
        <Link
          href={`/components/${active.category}`}
          className="group inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950"
        >
          All {active.title}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div role="tablist" aria-label="Collections" className="mt-6 inline-flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-gray-100 p-1">
        {collections.map(({ category, title, count }) => (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={category === activeCategory}
            onClick={() => setActiveCategory(category)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${category === activeCategory ? 'bg-white text-gray-950 shadow-sm' : 'text-gray-500 hover:text-gray-950'}`}
          >
            {title} <span className="ml-1 text-gray-400">{count}</span>
          </button>
        ))}
      </div>
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {active.components.map((component) => (
          <ComponentCard key={component.slug} component={component} />
        ))}
      </ul>
    </section>
  )
}
