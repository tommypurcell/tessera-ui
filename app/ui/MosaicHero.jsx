import Link from 'next/link'

import { cardSurface } from './ComponentCard'
import CopyCommand from './CopyCommand'
import LivePreview from './LivePreview'

// Each column starts a little lower or higher than its neighbour, so the
// tiles read as a tessellation rather than a table.
const columnOffsets = ['lg:mt-0', 'lg:mt-10', 'lg:mt-5']

// Homepage hero: copy on the left, a mosaic of live, interactive featured
// components on the right. `columns` comes from heroMosaic in
// src/lib/featured.js, each tile already resolved to its card data.
export default function MosaicHero({ total, columns }) {
  // Stagger in reading order: across the top row, then the next.
  const order = (columnIndex, rowIndex) => rowIndex * columns.length + columnIndex

  return (
    <section className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-4 pt-14 pb-12 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-14 lg:pt-24 lg:pb-20 xl:gap-16">
      <div className="lg:pt-6">
        <p className="text-sm text-gray-500">Free and open source · MIT</p>
        <h1 className="mt-4 text-[2.25rem] leading-[1.08] font-medium tracking-[-0.04em] text-balance text-gray-950 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.04]">
          Components your <br className="max-sm:hidden" />
          coding agent <br className="max-sm:hidden" />
          knows when to use
        </h1>
        <p className="mt-5 max-w-[28rem] text-base leading-7 text-gray-600 lg:text-[17px]">
          {total} Tailwind CSS components, each with when-to-use rules your agent reads before it picks one.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/components"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl whitespace-nowrap bg-[#2563eb] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
          >
            Explore components
          </Link>
          <CopyCommand command="npx tessera-ui@latest init" className="max-sm:w-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3" aria-label="Live component previews">
        {columns.map((column, columnIndex) => (
          <div key={columnIndex} className={`contents lg:flex lg:flex-col lg:gap-3 ${columnOffsets[columnIndex] ?? ''}`}>
            {column.map((tile, rowIndex) => (
              <div
                key={tile.slug}
                style={{ '--tile-height': `${tile.height}px`, '--tile-index': order(columnIndex, rowIndex) }}
                className={`mosaic-tile ${cardSurface} relative h-60 sm:h-72 lg:h-[var(--tile-height)] ${tile.mobile ? '' : 'max-lg:hidden'}`}
              >
                <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} trim />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
