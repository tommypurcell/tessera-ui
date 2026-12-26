'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import LivePreview from '../LivePreview'
import ShowpieceFrame from './ShowpieceFrame'
import { showpieceHref, showpieces } from './showpieces'

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-4">
    <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const groups = [
  ['screen', 'Screens'],
  ['showpiece', 'Showpieces'],
]
// From this width the product screens are shown together, as one board.
const BOARD_QUERY = '(min-width: 1024px)'

// The /pro stage: Pro running live in one frame. It opens on the product
// screens (`screens`, picked by the page): on a desktop all of them at once
// on a board, like one app, with the current one marked; on a phone one at a
// time. The showpieces follow, one at a time. A rail names everything in the
// current group and the stage plays through all of it by itself, a bar on
// the current name filling until the next one. It waits while the pointer or
// the keyboard is on the stage, while the stage is off screen and while the
// tab is hidden. Picking a name, or clicking into an example, hands the stage
// to the visitor and the playing stops for good.
export default function ProStage({ screens }) {
  const rootReference = useRef(null)
  const railReference = useRef(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false)
  const [away, setAway] = useState(true)
  // The bar is drawn once this code runs, so it cannot finish unheard.
  const [ready, setReady] = useState(false)
  const [board, setBoard] = useState(null)

  const items = [
    ...screens.map((screen) => ({ ...screen, kind: 'screen', id: `${screen.category}-${screen.slug}`, href: `/components/${screen.category}/${screen.slug}` })),
    ...showpieces.map((piece) => ({ ...piece, kind: 'showpiece', href: showpieceHref(piece) })),
  ]
  const item = items[index]

  useEffect(() => {
    const root = rootReference.current
    setReady(true)
    const wide = window.matchMedia(BOARD_QUERY)
    const resize = () => setBoard(wide.matches)
    resize()
    wide.addEventListener('change', resize)
    const viewObserver = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting || document.hidden), { threshold: 0.35 })
    viewObserver.observe(root)
    const hidden = () => document.hidden && setAway(true)
    // A click inside an example moves focus into its frame.
    const blur = () => root.contains(document.activeElement) && document.activeElement.tagName === 'IFRAME' && setPlaying(false)
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('blur', blur)
    return () => {
      wide.removeEventListener('change', resize)
      viewObserver.disconnect()
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('blur', blur)
    }
  }, [])

  // Keep the current name in view on a rail that scrolls (phones).
  useEffect(() => {
    const rail = railReference.current
    const tab = rail.querySelector('[aria-current="true"]')
    if (tab) {
      rail.scrollTo({ left: tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' })
    }
  }, [index])

  const pick = (next) => {
    setIndex(next)
    setPlaying(false)
  }
  const explode = () => rootReference.current.querySelector('iframe')?.contentDocument?.querySelector('[data-mosaic-explode]')?.click()

  return (
    <section
      id="showpieces"
      ref={rootReference}
      className="pro-stage"
      aria-label="Pro components, running live"
      data-playing={playing}
      data-waiting={held || away}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="pro-stage-head">
        <div className="pro-stage-groups">
          {groups.map(([kind, label]) => (
            <button key={kind} type="button" aria-pressed={item.kind === kind} onClick={() => item.kind !== kind && pick(items.findIndex((entry) => entry.kind === kind))}>
              {label}
            </button>
          ))}
        </div>
        <div ref={railReference} className="pro-stage-rail">
          {items.map(
            (entry, entryIndex) =>
              entry.kind === item.kind && (
                <button key={entry.id} type="button" className="pro-stage-tab" aria-current={entryIndex === index} onClick={() => pick(entryIndex)}>
                  {entry.tab}
                  {ready && entryIndex === index && <span className="pro-stage-progress" data-kind={entry.kind} onAnimationEnd={() => setIndex((index + 1) % items.length)} />}
                </button>
              ),
          )}
        </div>
      </div>
      <div className="pro-stage-screen" data-kind={item.kind}>
        {item.kind === 'showpiece' && <ShowpieceFrame key={item.id} piece={item} crop="narrow" contain />}
        {item.kind === 'screen' && board && (
          <div className="pro-stage-board">
            {screens.map((screen) => (
              <div key={screen.slug} className="pro-stage-cell" data-current={screen.slug === item.slug}>
                <LivePreview example={screen.example} thumbnails={screen.thumbnails} title={screen.title} tint="brand" />
                <span className="pro-stage-cell-name">{screen.tab}</span>
              </div>
            ))}
          </div>
        )}
        {item.kind === 'screen' && board === false && (
          <div className="pro-stage-cell size-full">
            <LivePreview key={item.id} example={item.example} thumbnails={item.thumbnails} title={item.title} tint="brand" />
          </div>
        )}
      </div>
      <div className="pro-stage-caption">
        <p>
          <span className="pro-stage-live" aria-hidden="true" />
          <strong>Live, not a video.</strong> {item.hook}
        </p>
        <div className="pro-stage-links">
          {item.lead && (
            <button type="button" className="pro-stage-explode" onClick={explode}>
              Explode it
            </button>
          )}
          <Link href={item.href}>
            Get the code<span className="sr-only"> for {item.name ?? item.title}</span>
            <Arrow />
          </Link>
        </div>
      </div>
    </section>
  )
}
