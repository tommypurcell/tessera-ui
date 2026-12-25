import Link from 'next/link'

import ShowpieceFrame from './ShowpieceFrame'
import { showpieceHref, showpieces } from './showpieces'

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4">
    <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function Tile({ piece, span }) {
  return (
    <article className={`flex flex-col overflow-hidden rounded-[20px] border border-gray-200 bg-white ${span}`}>
      <ShowpieceFrame piece={piece} />
      <div className="flex items-end justify-between gap-4 border-t border-gray-200 px-5 py-4">
        <div className="min-w-0">
          <h3 className="text-sm font-medium text-gray-950">{piece.name}</h3>
          <p className="mt-0.5 text-sm leading-6 text-gray-600">{piece.hook}</p>
        </div>
        <Link
          href={showpieceHref(piece)}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300"
        >
          View<span className="sr-only"> {piece.name}</span>
          <Arrow />
        </Link>
      </div>
    </article>
  )
}

// The Pro showpieces, running live. On /pro: the 3D hero as the lead, then a
// bento grid of the rest. `teaser` (the homepage) shows two small ones and
// links to the full set. Each tile mounts its example only while on screen.
export default function ProShowpieces({ teaser = false }) {
  if (teaser) {
    const pieces = showpieces.filter((piece) => piece.teaser)
    return (
      <section className="mx-auto max-w-7xl px-4 pb-10 md:pb-14" aria-labelledby="showpieces-teaser">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-violet-600 dark:text-violet-400">New in Pro</p>
            <h2 id="showpieces-teaser" className="mt-2 text-2xl font-medium tracking-tight text-gray-950 md:text-3xl">
              Showpieces you can touch
            </h2>
            <p className="mt-2 text-base leading-7 text-gray-600">These two are running right here. Hold a button to confirm it, then walk the dock with your pointer or the arrow keys.</p>
          </div>
          <Link href="/pro#showpieces" className="premium-cta-secondary self-start md:self-auto">
            See all {showpieces.length} live
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {pieces.map((piece) => (
            <Tile key={piece.id} piece={piece} span="" />
          ))}
        </div>
      </section>
    )
  }

  return (
    <section id="showpieces" className="mt-12 scroll-mt-24" aria-labelledby="showpieces-title">
      <div className="max-w-2xl">
        <p className="font-mono text-xs text-violet-600 dark:text-violet-400">Showpieces</p>
        <h2 id="showpieces-title" className="mt-2 text-xl font-medium tracking-tight text-gray-950 md:text-2xl">
          {showpieces.length} Pro pieces, running live on this page
        </h2>
        <p className="mt-2 text-base leading-7 text-gray-600">
          Nothing here is a video or a screenshot. Move your pointer over them, hold the buttons, drag the cube. Each one is a component you install and edit like
          any other.
        </p>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {showpieces.map((piece) => (
          <Tile key={piece.id} piece={piece} span={piece.span} />
        ))}
      </div>
    </section>
  )
}
