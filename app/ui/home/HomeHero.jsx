'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'

import { cardMedia, screenBox, screenMask } from '../IosPhone'
import LivePreview from '../LivePreview'
import ExplodeButton from '../pro/ExplodeButton'
import ShowpieceFrame from '../pro/ShowpieceFrame'
import { showpieceHref, showpieces } from '../pro/showpieces'
import CopyLine from './CopyLine'
import QuickLook, { QUICK_LOOK_EVENT } from './QuickLook'

// Homepage hero: the headline, one button and the install line beside the
// mosaic object, a Pro showpiece running live (drag it, or blow it apart).
// Under them, a row of live components and SwiftUI phones to swipe through;
// tapping one opens the quick look. Phones: the object, the copy, the row.
const lines = [
  ['A', 'UI', 'library', 'made'],
  ['FOR', 'your', 'agent.'],
]
const HEADLINE = 'A UI library made for your agent.'

const quickKey = (tile) => ({ kind: tile.kind === 'ios' ? 'ios' : 'web', slug: tile.slug, category: tile.category })
const openQuickLook = (tile) =>
  window.dispatchEvent(new CustomEvent(QUICK_LOOK_EVENT, { detail: { ...quickKey(tile), from: 'hero' } }))

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// A SwiftUI piece in the iPhone frame: the poster first, then the muted
// recording fades in once it can play. Plays only while on screen; with
// Reduce Motion it stays on the poster.
function HeroPhone({ tile }) {
  const videoReference = useRef(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = videoReference.current
    if (!video || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (video.preload === 'none') {
          video.preload = 'auto'
        }
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  // The tile is ~120 px wide, so the 300 px card copy is plenty (a third of
  // the bytes of the full recording, which the quick look still plays).
  const media = cardMedia(tile.preview)
  return (
    <Link href={`/ios/${tile.slug}`} tabIndex={-1} className="field-phone">
      <span className="field-phone-screen" style={{ ...screenBox, ...screenMask }}>
        <img src={media.poster} alt="" draggable="false" loading="lazy" decoding="async" />
        <video
          ref={videoReference}
          src={media.video}
          poster={media.poster}
          muted
          loop
          playsInline
          preload="none"
          tabIndex={-1}
          data-playing={playing || undefined}
          onPlaying={() => setPlaying(true)}
        />
      </span>
      {tile.preview.frame && <img className="field-phone-frame" src={tile.preview.frame} alt="" draggable="false" loading="lazy" decoding="async" />}
    </Link>
  )
}

// `isCopy`: a tile in the drifting row's second set, which loads its live
// example only when it scrolls into view.
function Tile({ tile, index, style, isCopy = false }) {
  const phone = tile.kind === 'ios'
  return (
    <div className="field-tile" style={style}>
      <div className="field-enter" style={{ '--enter': index }}>
        <div
          className="field-float"
          style={{ '--float': `${tile.float}s`, '--float-delay': `${-index * 1.3}s` }}
        >
          <div
            className={phone ? 'field-card field-card-phone' : 'field-card'}
            style={{ '--ratio': `1 / ${tile.ratio.toFixed(4)}` }}
          >
            {phone ? (
              <HeroPhone tile={tile} />
            ) : (
              <LivePreview
                example={tile.example}
                thumbnails={tile.thumbnails}
                title={tile.title}
                bare
                lazy={isCopy}
                tint="brand"
              />
            )}
            <button type="button" className="field-open" onClick={() => openQuickLook(tile)} aria-label={`Quick look: ${tile.title}`} />
          </div>
          <p className="field-tile-label" aria-hidden="true">
            {phone ? `SwiftUI · ${tile.title}` : tile.title}
          </p>
        </div>
      </div>
    </div>
  )
}

// The bar that follows the reader down the page. Desktop: the install command
// and the Pro link, bottom right. Phones: one centred pill to the Pro
// library (a command is no use there). It stays away while the hero, a
// premium band or the footer is on screen, so only one Pro button shows.
const TOAST_KEY = 'tessera-toast-dismissed-2'

export function ScrollToast({ pro, heroSelector = '#home-hero' }) {
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    let stored = false
    try {
      stored = localStorage.getItem(TOAST_KEY) === '1'
    } catch {
      // Storage blocked: show the toast; dismissal lasts for this page only.
    }
    setDismissed(stored)
    if (stored) {
      return undefined
    }
    const hero = document.querySelector(heroSelector)
    let pastHero = false
    const inView = new Set()
    const update = () => setVisible(pastHero && inView.size === 0)
    const onScroll = () => {
      const threshold = (hero?.offsetTop ?? 0) + (hero?.offsetHeight ?? 600) * 0.6
      const next = window.scrollY >= threshold
      if (next !== pastHero) {
        pastHero = next
        update()
      }
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          inView.add(entry.target)
        } else {
          inView.delete(entry.target)
        }
      }
      update()
    })
    for (const element of document.querySelectorAll('footer, .premium-cta')) {
      observer.observe(element)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      observer.disconnect()
    }
  }, [heroSelector])

  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(TOAST_KEY, '1')
    } catch {
      // Storage blocked: the toast stays hidden until the page reloads.
    }
  }

  if (dismissed) {
    return null
  }
  return (
    <aside
      className="field-toast"
      data-visible={visible || undefined}
      aria-label="Install Tessera UI or see the Pro library"
      aria-hidden={!visible}
    >
      <CopyLine command="npx tessera-ui@latest init" className="field-toast-copy" />
      <span className="field-toast-sep" aria-hidden="true" />
      <Link href="/pro" className="field-toast-link" tabIndex={visible ? 0 : -1}>
        <span className="field-toast-count" aria-hidden="true">
          {pro}
        </span>
        <span className="field-toast-wide">See the premium library</span>
        <span className="field-toast-narrow">See Pro components</span>
        <Arrow />
      </Link>
      <button
        type="button"
        onClick={dismiss}
        className="field-toast-close"
        aria-label="Dismiss"
        tabIndex={visible ? 0 : -1}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
        </svg>
      </button>
    </aside>
  )
}

// The tile row drifts right to left on its own, about 40 px a second, and
// loops: the tiles render twice and the scroll jumps back one set when it
// reaches the copy, so the seam never shows. It keeps moving under the
// mouse. It is still a real scroller: a swipe, drag or wheel takes over and
// the drift picks up 2 s later; tabbing into it stops the drift. Off with Reduce Motion, and
// paused while the hero is off screen.
const DRIFT_PIXELS_PER_SECOND = 40
const RESUME_AFTER_MS = 2000

function Strip({ tiles }) {
  const trackReference = useRef(null)
  const [isDriftOn, setIsDriftOn] = useState(false)

  useEffect(() => {
    setIsDriftOn(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  // Drag the row sideways with a mouse (touch already scrolls it natively).
  // A drag that moves more than a few pixels swallows the click, so letting
  // go over a tile doesn't open its quick look.
  useEffect(() => {
    const trackElement = trackReference.current
    if (!trackElement) {
      return undefined
    }
    let dragStartX = 0
    let dragStartScroll = 0
    let isDragging = false
    let hasDragged = false
    const startDrag = (pointerEvent) => {
      if (pointerEvent.pointerType !== 'mouse' || pointerEvent.button !== 0) {
        return
      }
      dragStartX = pointerEvent.clientX
      dragStartScroll = trackElement.scrollLeft
      isDragging = true
      hasDragged = false
    }
    const moveDrag = (pointerEvent) => {
      if (!isDragging) {
        return
      }
      const dragDistance = pointerEvent.clientX - dragStartX
      if (Math.abs(dragDistance) > 4) {
        hasDragged = true
        trackElement.toggleAttribute('data-dragging', true)
      }
      trackElement.scrollLeft = dragStartScroll - dragDistance
    }
    const endDrag = () => {
      isDragging = false
      trackElement.toggleAttribute('data-dragging', false)
    }
    const swallowDragClick = (clickEvent) => {
      if (hasDragged) {
        clickEvent.preventDefault()
        clickEvent.stopPropagation()
        hasDragged = false
      }
    }
    trackElement.addEventListener('pointerdown', startDrag)
    window.addEventListener('pointermove', moveDrag)
    window.addEventListener('pointerup', endDrag)
    trackElement.addEventListener('click', swallowDragClick, true)
    return () => {
      trackElement.removeEventListener('pointerdown', startDrag)
      window.removeEventListener('pointermove', moveDrag)
      window.removeEventListener('pointerup', endDrag)
      trackElement.removeEventListener('click', swallowDragClick, true)
    }
  }, [])

  useEffect(() => {
    const trackElement = trackReference.current
    if (!isDriftOn || !trackElement) {
      return undefined
    }
    const firstCloneElement = trackElement.querySelector('[data-clone]').firstElementChild
    const measureLoopWidth = () =>
      firstCloneElement.offsetLeft - trackElement.firstElementChild.offsetLeft
    let loopWidth = measureLoopWidth()
    // Kept as a float: scrollLeft rounds to whole pixels on some screens,
    // which would stall a slow drift.
    let scrollPosition = trackElement.scrollLeft
    let isFocused = false
    let isVisible = true
    let heldUntilTime = 0
    let lastFrameTime = performance.now()
    let animationFrameId

    const stepDrift = (frameTime) => {
      const elapsedSeconds = Math.min(frameTime - lastFrameTime, 100) / 1000
      lastFrameTime = frameTime
      if (trackElement.hasAttribute('data-dragging')) {
        heldUntilTime = frameTime + RESUME_AFTER_MS
      }
      if (isVisible && !isFocused && frameTime > heldUntilTime) {
        scrollPosition += DRIFT_PIXELS_PER_SECOND * elapsedSeconds
        if (scrollPosition >= loopWidth) {
          scrollPosition -= loopWidth
        }
        trackElement.scrollLeft = scrollPosition
      } else {
        scrollPosition = trackElement.scrollLeft
      }
      animationFrameId = requestAnimationFrame(stepDrift)
    }
    animationFrameId = requestAnimationFrame(stepDrift)

    // A swipe can carry the row past either end of the first set: wrap it.
    const wrapScroll = () => {
      if (trackElement.scrollLeft >= loopWidth) {
        trackElement.scrollLeft -= loopWidth
      } else if (trackElement.scrollLeft <= 0 && performance.now() < heldUntilTime) {
        trackElement.scrollLeft += loopWidth
      }
    }
    const holdDrift = () => {
      heldUntilTime = performance.now() + RESUME_AFTER_MS
    }
    const markFocused = () => {
      isFocused = true
    }
    const markBlurred = () => {
      isFocused = false
    }
    const refreshLoopWidth = () => {
      loopWidth = measureLoopWidth()
    }
    const visibilityObserver = new IntersectionObserver(([trackEntry]) => {
      isVisible = trackEntry.isIntersecting
    })
    visibilityObserver.observe(trackElement)

    trackElement.addEventListener('scroll', wrapScroll, { passive: true })
    trackElement.addEventListener('pointerdown', holdDrift)
    trackElement.addEventListener('touchmove', holdDrift, { passive: true })
    trackElement.addEventListener('wheel', holdDrift, { passive: true })
    trackElement.addEventListener('focusin', markFocused)
    trackElement.addEventListener('focusout', markBlurred)
    window.addEventListener('resize', refreshLoopWidth)
    return () => {
      cancelAnimationFrame(animationFrameId)
      visibilityObserver.disconnect()
      trackElement.removeEventListener('scroll', wrapScroll)
      trackElement.removeEventListener('pointerdown', holdDrift)
      trackElement.removeEventListener('touchmove', holdDrift)
      trackElement.removeEventListener('wheel', holdDrift)
      trackElement.removeEventListener('focusin', markFocused)
      trackElement.removeEventListener('focusout', markBlurred)
      window.removeEventListener('resize', refreshLoopWidth)
    }
  }, [isDriftOn])

  return (
    <div
      className="field-strip"
      data-drift={isDriftOn || undefined}
      aria-label="Live component previews"
    >
      <div ref={trackReference} className="field-strip-track">
        {tiles.map((tile, index) => (
          <Tile key={tile.slug} tile={tile} index={index} style={{ width: `${tile.w}px` }} />
        ))}
        {isDriftOn && (
          // The second set only feeds the loop: hidden from screen readers
          // and out of the tab order.
          <div data-clone className="field-strip-clone" aria-hidden="true" inert>
            {tiles.map((tile, index) => (
              <Tile
                key={tile.slug}
                tile={tile}
                index={index + tiles.length}
                style={{ width: `${tile.w}px` }}
                isCopy
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function HomeHero({ total, free, stripTiles, quickItems }) {
  const sectionReference = useRef(null)
  const quickOrder = useMemo(() => stripTiles.map(quickKey), [stripTiles])
  const lead = showpieces.find((piece) => piece.lead)

  // Pause the motion while the hero is off screen.
  useEffect(() => {
    const section = sectionReference.current
    const observer = new IntersectionObserver(([entry]) =>
      section.toggleAttribute('data-offscreen', !entry.isIntersecting),
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  let wordIndex = 0
  return (
    <section ref={sectionReference} id="home-hero" className="field" aria-labelledby="field-title">
      <div className="field-hero">
        <div className="field-copy">
          <div className="field-copy-box">
            <h1 id="field-title" className="field-title" aria-label={HEADLINE}>
              {lines.map((words, lineIndex) => (
                <span key={lineIndex} className="field-line" aria-hidden="true">
                  {words.map((word, index) => (
                    <span key={word}>
                      <span
                        className={`field-word ${word === 'FOR' ? 'field-for' : ''}`}
                        style={{ '--word': wordIndex++ }}
                      >
                        {word}
                      </span>
                      {index < words.length - 1 ? ' ' : ''}
                    </span>
                  ))}
                </span>
              ))}
            </h1>
            <p className="field-sub">
              {total} Tailwind components your coding agent can search, add and theme from one CLI.
            </p>
            <Link href="/pro" className="field-cta">
              See the premium library
              <Arrow />
            </Link>
            {/* Nobody runs a CLI on a phone: the command shows from 641px up,
                and phones get a link to the free library in its place. */}
            <CopyLine command="npx tessera-ui@latest init" className="field-command" />
            <Link href="/components" className="field-secondary">
              Browse the free library
              <Arrow />
            </Link>
            <p className="field-proof">{free} components free under MIT. No sign-up.</p>
          </div>
        </div>
        {lead && (
          <figure className="field-object">
            <ShowpieceFrame piece={lead} crop />
            <figcaption>
              <span className="field-object-note">
                <span className="field-object-live" aria-hidden="true" />
                Live, not a video.
              </span>
              <ExplodeButton stage=".field-object" className="field-object-explode">
                Explode it
              </ExplodeButton>
              <Link href={showpieceHref(lead)}>{lead.name}</Link>
            </figcaption>
          </figure>
        )}
      </div>

      <Strip tiles={stripTiles} />
      <QuickLook items={quickItems} order={quickOrder} />
    </section>
  )
}
