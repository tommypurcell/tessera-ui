'use client'

import { useEffect, useRef, useState } from 'react'

import LivePreview from '../LivePreview'
import HeroCopy from './HeroCopy'

// Pointer parallax per depth layer, in px at full pointer travel.
const PARALLAX = [10, 22, 40]
// A tile within this many px of the pointer comes forward and takes input.
const NEAR_RADIUS = 70

function tileStyle({ x, y, w, ratio }, index) {
  return {
    left: `${x}%`,
    top: `${y}%`,
    // Scales with the viewport around a 1440px design, within limits.
    width: `clamp(${Math.round(w * 0.72)}px, ${(w / 14.4).toFixed(2)}vw, ${Math.round(w * 1.18)}px)`,
    aspectRatio: `1 / ${ratio.toFixed(4)}`,
    '--tile-index': index,
  }
}

function Tile({ tile, index, style }) {
  return (
    <div
      className="field-tile"
      data-depth={tile.depth}
      data-tile
      style={style ?? tileStyle(tile, index)}
    >
      <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
    </div>
  )
}

// Hero A, "Component field": the copy sits centred on a soft light while a
// field of live components drifts slowly around it in three depth layers.
// The pointer tilts the field (near layers move more) and the tile nearest
// the pointer comes forward and becomes interactive. Phones get the copy,
// then a strip of tiles drifting side to side.
export default function FieldHero({ total, tiles, stripTiles }) {
  const sectionReference = useRef(null)
  const layerReferences = useRef([])
  const [mode, setMode] = useState(null)

  useEffect(() => {
    const query = matchMedia('(min-width: 900px)')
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
      section.style.setProperty('--play', entry.isIntersecting ? 'running' : 'paused')
      section.querySelectorAll('.field-drift, .field-strip-track').forEach((element) => {
        element.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused'
      })
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [mode])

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
      if (!pointer) {
        return
      }
      let best = null
      let bestScore = Infinity
      section.querySelectorAll('[data-tile]').forEach((tile) => {
        const rect = tile.getBoundingClientRect()
        const dx = Math.max(rect.left - pointer.x, 0, pointer.x - rect.right)
        const dy = Math.max(rect.top - pointer.y, 0, pointer.y - rect.bottom)
        const distance = Math.hypot(dx, dy)
        // Prefer nearer layers when the pointer is over overlapping tiles.
        const score = distance - Number(tile.dataset.depth) * 8
        if (distance <= NEAR_RADIUS && score < bestScore) {
          best = tile
          bestScore = score
        }
      })
      section
        .querySelectorAll('[data-near]')
        .forEach((tile) => tile !== best && tile.removeAttribute('data-near'))
      best?.setAttribute('data-near', '')
    }

    const tick = () => {
      current.x += (target.x - current.x) * 0.08
      current.y += (target.y - current.y) * 0.08
      layerReferences.current.forEach((layer, depth) => {
        if (layer) {
          layer.style.transform = `translate3d(${(-current.x * PARALLAX[depth]).toFixed(2)}px, ${(-current.y * PARALLAX[depth]).toFixed(2)}px, 0)`
        }
      })
      updateNear()
      if (Math.abs(target.x - current.x) > 0.001 || Math.abs(target.y - current.y) > 0.001) {
        frame = requestAnimationFrame(tick)
      } else {
        frame = 0
      }
    }
    const onMove = (event) => {
      const rect = section.getBoundingClientRect()
      if (event.clientY > rect.bottom || event.clientY < rect.top) {
        return
      }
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
      section.querySelectorAll('[data-near]').forEach((tile) => tile.removeAttribute('data-near'))
      if (!frame && !reduced) {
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
    <section
      ref={sectionReference}
      className="field-hero min-[900px]:h-[clamp(680px,calc(100svh-64px),880px)]"
      aria-label="Introduction"
    >
      <div className="field-stage max-[899px]:hidden" aria-hidden="true">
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
                    tile.depth === depth && <Tile key={tile.slug} tile={tile} index={index} />,
                )}
              </div>
            </div>
          ))}
      </div>
      <div className="field-light max-[899px]:hidden" />

      <div className="relative z-10 mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-4 pt-12 min-[900px]:pt-0">
        <HeroCopy
          total={total}
          align="center"
          headlineClassName="text-[2.5rem] leading-[1.04] sm:text-6xl min-[900px]:text-[72px] min-[900px]:leading-[1.0]"
        />
      </div>

      <div className="field-strip mt-10 min-[900px]:hidden" aria-label="Live component previews">
        {mode === 'strip' && (
          <div className="field-strip-track">
            {stripTiles.map((tile, index) => (
              <Tile
                key={tile.slug}
                tile={tile}
                index={index}
                style={{
                  left: `${tile.x}px`,
                  top: `${tile.y}px`,
                  width: `${tile.w}px`,
                  aspectRatio: `1 / ${tile.ratio.toFixed(4)}`,
                  '--tile-index': index,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
