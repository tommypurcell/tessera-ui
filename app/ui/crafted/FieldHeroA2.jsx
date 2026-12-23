'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import LivePreview from '../LivePreview'
import CopyLine from './CopyLine'

// A2, "Component field": centred serif copy on a soft light, seven live
// components placed around it on three depths (back dimmed, mid, front).
// One slow motion: each depth drifts on its own 44-60 s loop. The pointer
// moves the depths apart (near ones more) and the tile nearest the pointer
// comes forward, lights up and takes input. Phones get the copy, then one
// strip of three tiles drifting side to side.
const lines = [
  { words: ['Components', 'your', 'coding'] },
  { words: ['agent', 'knows'] },
  { words: ['when', 'to', 'use.'], accent: 0 },
]
// Pointer parallax per depth (back, mid, front), px at full pointer travel.
const PARALLAX = [8, 18, 32]
// A tile within this many px of the pointer comes forward and takes input.
const NEAR_RADIUS = 56

const slugOf = (tile) => tile.slug

function Tile({ tile, index, style }) {
  return (
    <div
      className="a2-tile"
      data-depth={tile.depth}
      data-tile
      style={{ ...style, '--tile-index': index }}
    >
      <div className="a2-tile-card">
        <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
      </div>
      {tile.fig && (
        <p className="a2-tile-label" aria-hidden="true">
          <span>Fig. {tile.fig}</span>
          <span>{slugOf(tile)}</span>
        </p>
      )}
    </div>
  )
}

export default function FieldHeroA2({ facts, tiles, stripTiles }) {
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

  // Pause the drift while the hero is off screen.
  useEffect(() => {
    const section = sectionReference.current
    if (!section) {
      return undefined
    }
    const observer = new IntersectionObserver(([entry]) => {
      section.toggleAttribute('data-offscreen', !entry.isIntersecting)
    })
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
          const rect = tile.firstElementChild.getBoundingClientRect()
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
      // Fast follow: the parallax keeps up with the pointer, just without jitter.
      current.x += (target.x - current.x) * 0.3
      current.y += (target.y - current.y) * 0.3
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

  return (
    <section ref={sectionReference} className="a2" aria-labelledby="a2-title">
      <div className="a2-stage" aria-hidden="true">
        {mode === 'field' &&
          [0, 1, 2].map((depth) => (
            <div
              key={depth}
              ref={(element) => (layerReferences.current[depth] = element)}
              className="a2-layer"
            >
              <div className="a2-drift" data-depth={depth}>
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
                          width: `clamp(${Math.round(tile.w * 0.74)}px, ${(tile.w / 14.4).toFixed(2)}vw, ${Math.round(tile.w * 1.16)}px)`,
                          '--ratio': `1 / ${tile.ratio.toFixed(4)}`,
                        }}
                      />
                    ),
                )}
              </div>
            </div>
          ))}
      </div>
      <div className="a2-light" aria-hidden="true" />
      <div className="a2-vignette" aria-hidden="true" />

      <div className="a2-copy">
        <p className="a2-eyebrow">
          <span>[</span> {facts.components} components <span className="a2-dot">·</span>{' '}
          {facts.withRules} with rules <span className="a2-dot">·</span> MIT <span>]</span>
        </p>
        <h1
          id="a2-title"
          className="a2-title"
          aria-label="Components your coding agent knows when to use."
        >
          {lines.map(({ words, accent }, lineIndex) => (
            <span key={lineIndex} className="a2-line" aria-hidden="true">
              <span className="a2-line-inner" style={{ '--line': lineIndex }}>
                {words.map((word, index) => (
                  <span key={word} className={index === accent ? 'a2-accent' : undefined}>
                    {word}
                    {index < words.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </h1>
        <p className="a2-sub">
          Tailwind components that each ship rules for when to use them and when not to. Your agent
          reads them before it picks.
        </p>
        <div className="a2-actions">
          <Link href="/components" className="spec-cta">
            <span className="spec-cta-label">Browse all {facts.components} components</span>
            <span className="spec-cta-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </span>
          </Link>
          <CopyLine command="npx tessera-ui@latest init" className="spec-copy" />
        </div>
      </div>

      <div className="a2-strip" aria-label="Live component previews">
        {mode === 'strip' && (
          <div className="a2-strip-track">
            {stripTiles.map((tile, index) => (
              <Tile
                key={tile.slug}
                tile={{ ...tile, depth: 2 }}
                index={index}
                style={{ width: `${tile.w}px`, '--ratio': `1 / ${tile.ratio.toFixed(4)}` }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
