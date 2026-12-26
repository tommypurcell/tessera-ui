'use client'

import { useEffect, useState } from 'react'

import ShowMore, { PAGE_SIZE, readPage, writePage } from '../components/ShowMore'
import CountTabs from './CountTabs'
import IosCard from './IosCard'

// /ios: type tabs, then 48 phones at a time ("Show N more", `?page=`).
// `initial` is how many phones show before the first "Show more".
export default function IosGrid({ pieces, typeLabels, initial = PAGE_SIZE }) {
  const [active, setActive] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(readPage())
  }, [])

  const changePage = (value) => {
    setPage(value)
    writePage(value)
  }
  const types = [...new Set(pieces.map(({ type }) => type))]
  const tabs = [
    { id: 'all', label: 'All', count: pieces.length },
    ...types.map((type) => ({
      id: type,
      label: `${typeLabels[type]}s`,
      count: pieces.filter((piece) => piece.type === type).length,
    })),
  ]
  const matches = active === 'all' ? pieces : pieces.filter(({ type }) => type === active)
  const visible = matches.slice(0, initial + (page - 1) * PAGE_SIZE)

  return (
    <>
      <CountTabs
        label="SwiftUI piece types"
        tabs={tabs}
        active={active}
        onChange={(id) => {
          setActive(id)
          changePage(1)
        }}
      />
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((piece) => (
          <IosCard key={piece.slug} piece={piece} typeLabel={typeLabels[piece.type]} />
        ))}
      </ul>
      <ShowMore shown={visible.length} total={matches.length} noun="pieces" onMore={() => changePage(page + 1)} />
    </>
  )
}
