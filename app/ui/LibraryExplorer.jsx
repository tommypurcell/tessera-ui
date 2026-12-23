'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'

import ComponentCard from './ComponentCard'
import CountTabs from './CountTabs'

// Homepage "Explore the library": a curated Featured tab, then one tab per
// collection. Each tab shows up to nine cards.
export default function LibraryExplorer({ tabs }) {
  const [activeId, setActiveId] = useState(tabs[0].id)
  const active = tabs.find(({ id }) => id === activeId)

  return (
    <section className="mx-auto max-w-7xl px-4 py-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-normal tracking-[-0.045em] text-gray-950 md:text-[2.5rem] md:leading-[1.1]">
          Explore the library
        </h2>
        <Link
          href={active.href}
          className="group inline-flex h-9 items-center gap-2 rounded-[14px] border border-[#e4e4e7] bg-white px-3.5 text-[13px] font-medium text-[#18181b] transition-colors hover:border-[#d4d4d8] dark:border-[#2a2a2d] dark:bg-[#151516] dark:text-[#ededed] dark:hover:border-[#3a3a3d] max-sm:h-auto max-sm:border-transparent max-sm:bg-transparent max-sm:px-0 max-sm:text-sm max-sm:font-normal max-sm:text-[#52525b] dark:max-sm:border-transparent dark:max-sm:bg-transparent dark:max-sm:text-[#a1a1a6]"
        >
          {active.linkLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="mt-6">
        <CountTabs label="Collections" tabs={tabs} active={activeId} onChange={setActiveId} />
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {active.components.map((component) => (
          <ComponentCard key={`${component.category}/${component.slug}`} component={component} />
        ))}
      </ul>
    </section>
  )
}
