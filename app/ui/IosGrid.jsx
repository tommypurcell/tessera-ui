'use client'

import { useState } from 'react'

import CountTabs from './CountTabs'
import IosCard from './IosCard'

export default function IosGrid({ pieces, typeLabels }) {
  const [active, setActive] = useState('all')
  const types = [...new Set(pieces.map(({ type }) => type))]
  const tabs = [
    { id: 'all', label: 'All', count: pieces.length },
    ...types.map((type) => ({
      id: type,
      label: `${typeLabels[type]}s`,
      count: pieces.filter((piece) => piece.type === type).length,
    })),
  ]
  const visible = active === 'all' ? pieces : pieces.filter(({ type }) => type === active)

  return (
    <>
      <CountTabs label="iOS piece types" tabs={tabs} active={active} onChange={setActive} />
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((piece) => (
          <IosCard key={piece.slug} piece={piece} typeLabel={typeLabels[piece.type]} />
        ))}
      </ul>
    </>
  )
}
