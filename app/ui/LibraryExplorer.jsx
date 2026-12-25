'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'

import ComponentCard from './ComponentCard'
import CountTabs from './CountTabs'
import IosCard from './IosCard'
import SwiftCard from './SwiftCard'

// Homepage "Browse the library": a curated Featured tab (Pro components and
// SwiftUI phones first), then one tab per collection, then SwiftUI. A card
// click opens the quick look (CardLink); Cmd-click opens the page.
export default function LibraryExplorer({ tabs, iosTypeLabels }) {
  const [activeId, setActiveId] = useState(tabs[0].id)
  const active = tabs.find(({ id }) => id === activeId)

  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 pb-12 md:py-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-normal tracking-[-0.045em] text-gray-950 md:text-[2.5rem] md:leading-[1.1]">
          Browse the library
        </h2>
        <Link
          href={active.href}
          className="group inline-flex h-9 items-center gap-2 rounded-[14px] border border-[#e4e4e7] bg-white px-3.5 text-[13px] font-medium text-[#18181b] transition-colors hover:border-[#d4d4d8] dark:border-[#2a2a2d] dark:bg-[#151516] dark:text-[#ededed] dark:hover:border-[#3a3a3d]"
        >
          {active.linkLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="mt-6">
        <CountTabs label="Collections" tabs={tabs} active={activeId} onChange={setActiveId} />
      </div>
      {active.ios ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {active.ios.map((piece) => (
            <IosCard key={piece.slug} piece={piece} typeLabel={iosTypeLabels[piece.type]} quickLook />
          ))}
        </ul>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {active.components.map((component) =>
            component.kind === 'ios' ? (
              <SwiftCard key={`ios/${component.slug}`} piece={component} quickLook />
            ) : (
              <ComponentCard
                key={`${component.category}/${component.slug}`}
                component={component}
                live={active.live}
                quickLook
                tint="brand"
              />
            ),
          )}
          {/* A one-row tab (Templates) keeps the height of two rows on
              desktop, so the section below doesn't jump when switching. */}
          {active.components.length <= 3 &&
            active.components.map(({ slug }) => (
              <li key={`spacer-${slug}`} aria-hidden="true" className="invisible max-lg:hidden">
                <div className="lib-card">
                  <div className="lib-card-well aspect-[4/3]" />
                  <div className="lib-card-footer" />
                </div>
              </li>
            ))}
        </ul>
      )}
    </section>
  )
}
