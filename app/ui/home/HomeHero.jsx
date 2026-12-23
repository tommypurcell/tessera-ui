'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import LivePreview from '../LivePreview'
import CopyLine from './CopyLine'

// Homepage hero, "component field": one headline, one button, the install line, and
// seven live components floating around them on three depths. Each depth
// drifts on a long loop and each tile bobs on its own period, so the field
// reads as alive. The pointer moves the depths apart and the tile nearest
// it comes forward and takes input. Phones: the copy, then a strip of 3.
const lines = [
  ['Components', 'your'],
  ['coding', 'agent', 'knows'],
  ['when', 'to', 'use.'],
]
const PARALLAX = [10, 20, 34]
const NEAR_RADIUS = 56

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Tile({ tile, index, style }) {
  return (
    <div className="field-tile" data-depth={tile.depth} data-tile style={style}>
      <div className="field-enter" style={{ '--enter': index }}>
        <div
          className="field-float"
          style={{ '--float': `${tile.float}s`, '--float-delay': `${-index * 1.3}s` }}
        >
          <div className="field-card" style={{ '--ratio': `1 / ${tile.ratio.toFixed(4)}` }}>
            <LivePreview
              example={tile.example}
              thumbnails={tile.thumbnails}
              title={tile.title}
              bare
            />
          </div>
          <p className="field-tile-label" aria-hidden="true">
            {tile.title}
          </p>
        </div>
      </div>
    </div>
  )
}

export function ScrollToast({ total, heroSelector = '#home-hero' }) {
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    let stored = false
    try {
      stored = sessionStorage.getItem('tessera-toast-dismissed') === '1'
    } catch {
      // Storage blocked: show the toast; dismissal lasts for this page only.
    }
    setDismissed(stored)
    if (stored) {
      return undefined
    }
    const hero = document.querySelector(heroSelector)
    const footer = document.querySelector('footer')
    let pastHero = false
    let footerInView = false
    const update = () => setVisible(pastHero && !footerInView)
    const onScroll = () => {
      const threshold = (hero?.offsetTop ?? 0) + (hero?.offsetHeight ?? 600) * 0.6
      const next = window.scrollY >= threshold
      if (next !== pastHero) {
        pastHero = next
        update()
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      footerInView = entry.isIntersecting
      update()
    })
    if (footer) {
      observer.observe(footer)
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
      sessionStorage.setItem('tessera-toast-dismissed', '1')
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
      aria-label="Install Tessera UI"
      aria-hidden={!visible}
    >
      <CopyLine command="npx tessera-ui@latest init" className="field-toast-copy" />
      <span className="field-toast-sep" aria-hidden="true" />
      <Link href="/components" className="field-toast-link" tabIndex={visible ? 0 : -1}>
        Browse {total} components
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

export default function HomeHero({ total, tiles, stripTiles }) {
  const sectionReference = useRef(null)
  const layerReferences = useRef([])
  const [mode, setMode] = useState(null)

  useEffect(() => {
    const query = matchMedia('(min-width: 1024px)')
    const update = () => setMode(query.matches ? 'field' : 'strip')
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // Pause the motion while the hero is off screen.
  useEffect(() => {
    const section = sectionReference.current
    const observer = new IntersectionObserver(([entry]) =>
      section.toggleAttribute('data-offscreen', !entry.isIntersecting),
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (mode !== 'field') {
      return undefined
    }
    const section = sectionReference.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }
    let frame = 0
    let pointer = null

    const updateNear = () => {
      let best = null
      if (pointer) {
        let bestScore = Infinity
        section.querySelectorAll('[data-tile]').forEach((tile) => {
          const rect = tile.querySelector('.field-card').getBoundingClientRect()
          const dx = Math.max(rect.left - pointer.x, 0, pointer.x - rect.right)
          const dy = Math.max(rect.top - pointer.y, 0, pointer.y - rect.bottom)
          const distance = Math.hypot(dx, dy)
          const score = distance - Number(tile.dataset.depth) * 6
          if (distance <= NEAR_RADIUS && score < bestScore) {
            best = tile
            bestScore = score
          }
        })
      }
      section
        .querySelectorAll('[data-near]')
        .forEach((tile) => tile !== best && tile.removeAttribute('data-near'))
      best?.setAttribute('data-near', '')
    }
    const tick = () => {
      current.x += (target.x - current.x) * 0.35
      current.y += (target.y - current.y) * 0.35
      layerReferences.current.forEach((layer, depth) => {
        if (layer) {
          layer.style.transform = `translate3d(${(-current.x * PARALLAX[depth]).toFixed(2)}px, ${(-current.y * PARALLAX[depth]).toFixed(2)}px, 0)`
        }
      })
      updateNear()
      frame =
        Math.abs(target.x - current.x) > 0.0005 || Math.abs(target.y - current.y) > 0.0005
          ? requestAnimationFrame(tick)
          : 0
    }
    const onMove = (event) => {
      const rect = section.getBoundingClientRect()
      pointer = { x: event.clientX, y: event.clientY }
      if (reduced) {
        updateNear()
        return
      }
      target.x = (event.clientX - rect.left) / rect.width - 0.5
      target.y = (event.clientY - rect.top) / rect.height - 0.5
      if (!frame) {
        frame = requestAnimationFrame(tick)
      }
    }
    const onLeave = () => {
      pointer = null
      target.x = 0
      target.y = 0
      if (reduced) {
        updateNear()
      } else if (!frame) {
        frame = requestAnimationFrame(tick)
      }
    }
    section.addEventListener('pointermove', onMove)
    section.addEventListener('pointerleave', onLeave)
    return () => {
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(frame)
    }
  }, [mode])

  let wordIndex = 0
  return (
    <section ref={sectionReference} id="home-hero" className="field" aria-labelledby="field-title">
      <div className="field-stage" aria-hidden="true">
        {mode === 'field' &&
          [0, 1, 2].map((depth) => (
            <div
              key={depth}
              ref={(element) => (layerReferences.current[depth] = element)}
              className="field-layer"
            >
              <div className="field-drift" data-depth={depth}>
                {tiles.map(
                  (tile, index) =>
                    tile.depth === depth && (
                      <Tile
                        key={tile.slug}
                        tile={tile}
                        index={index}
                        style={{
                          left: `${tile.x}%`,
                          top: `${tile.y}%`,
                          width: `clamp(${Math.round(tile.w * 0.74)}px, ${(tile.w / 14.4).toFixed(2)}vw, ${Math.round(tile.w * 1.14)}px)`,
                        }}
                      />
                    ),
                )}
              </div>
            </div>
          ))}
      </div>
      <div className="field-light" aria-hidden="true" />

      <div className="field-copy">
        <h1
          id="field-title"
          className="field-title"
          aria-label="Components your coding agent knows when to use."
        >
          {lines.map((words, lineIndex) => (
            <span key={lineIndex} className="field-line" aria-hidden="true">
              {words.map((word, index) => (
                <span key={word}>
                  <span
                    className={`field-word ${word === 'when' ? 'field-accent' : ''}`}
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
        <Link href="/components" className="field-cta">
          Browse {total} components
          <Arrow />
        </Link>
        <CopyLine command="npx tessera-ui@latest init" className="field-command" />
      </div>

      <div className="field-strip" aria-label="Live component previews">
        {mode === 'strip' && (
          <div className="field-strip-track">
            {stripTiles.map((tile, index) => (
              <Tile
                key={tile.slug}
                tile={{ ...tile, depth: 2 }}
                index={index}
                style={{ width: `${tile.w}px` }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
