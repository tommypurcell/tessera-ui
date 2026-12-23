'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import LivePreview from '../LivePreview'
import CopyLine from './CopyLine'

// E, "Registry console": the whole library as a map. One cell per real
// component (all of them, in category order). An agent query runs against
// it: every component the search returns lights up, the one whose rules fit
// turns violet under a reticle, and that live component opens in the
// console. Three real searches take turns; hover pauses, off-screen stops.
// Cut at a word boundary so the rule fits two lines.
const clip = (text, max) =>
  text.length <= max ? text : `${text.slice(0, text.lastIndexOf(' ', max)).replace(/[,;:]$/, '')}…`

const SCENE = 7600
const T = { type: 150, typeEnd: 900, match: 1000, read: 1750, fit: 2350, mount: 2750 }

export default function ConsoleHero({ facts, cells, groups, scenes, tiles }) {
  const rootReference = useRef(null)

  useEffect(() => {
    const root = rootReference.current
    if (!root) {
      return undefined
    }
    const cellElements = [...root.querySelectorAll('[data-cell]')]
    const typed = root.querySelector('[data-typed]')
    const caret = root.querySelector('[data-caret]')
    const counts = [...root.querySelectorAll('[data-count]')]
    const stages = [...root.querySelectorAll('[data-scene-stage]')]
    const ruleBlocks = [...root.querySelectorAll('[data-scene-rule]')]
    const dots = [...root.querySelectorAll('[data-scene-dot]')]
    const reticle = root.querySelector('[data-reticle]')
    const glow = root.querySelector('[data-glow]')
    const wire = root.querySelector('[data-wire]')
    const wirePath = wire?.querySelector('path')
    const card = root.querySelector('[data-console]')
    const map = root.querySelector('[data-map]')

    // Precompute each scene: rank of every matching cell (search order).
    const prepared = scenes.map((scene) => {
      const rank = new Map(scene.matches.map((index, position) => [index, position]))
      const top = new Set(scene.matches.slice(0, 3))
      return { ...scene, rank, top }
    })

    const placeReticle = (index) => {
      const cell = cellElements[index]
      if (!cell || !map) {
        return
      }
      const mapBox = root.getBoundingClientRect()
      const box = cell.getBoundingClientRect()
      const x = box.left - mapBox.left + box.width / 2
      const y = box.top - mapBox.top + box.height / 2
      reticle.style.transform = `translate(${x}px, ${y}px)`
      glow.style.transform = `translate(${x}px, ${y}px)`
      // Wire: from the cell up to the bottom edge of the console card.
      if (card && wirePath && getComputedStyle(wire).display !== 'none') {
        const cardBox = card.getBoundingClientRect()
        const endX = cardBox.left - mapBox.left + cardBox.width * 0.5
        const endY = cardBox.bottom - mapBox.top
        // Run the horizontal leg just above the index ruler, clear of its labels.
        const midY = map.getBoundingClientRect().top - mapBox.top - 34
        wirePath.setAttribute('d', `M${x} ${y - box.height / 2 - 6} V${midY} H${endX} V${endY + 2}`)
        const length = wirePath.getTotalLength()
        wirePath.style.strokeDasharray = `${length}`
        wirePath.style.setProperty('--wire-length', `${length}`)
      }
    }

    let current = -1
    let lastT = -1
    const setCount = (element, value) => {
      if (element.textContent !== String(value)) {
        element.textContent = String(value)
      }
    }
    const render = (sceneIndex, t) => {
      const scene = prepared[sceneIndex]
      if (sceneIndex !== current) {
        current = sceneIndex
        lastT = -1
        dots.forEach((dot, index) => dot.toggleAttribute('data-on', index === sceneIndex))
        root.removeAttribute('data-fit')
        placeReticle(scene.pick)
      }
      const text = `find "${scene.query}"`
      const typedCount =
        t < T.type ? 0 : Math.min(text.length, Math.ceil(((t - T.type) / (T.typeEnd - T.type)) * text.length))
      if (typed.textContent.length !== typedCount || !typed.textContent.startsWith(text.slice(0, typedCount))) {
        typed.textContent = text.slice(0, typedCount)
      }
      caret.hidden = t > T.typeEnd + 200
      // Funnel numbers: 544 always, then matches, read, fit.
      const progress = (start, span) => Math.max(0, Math.min(1, (t - start) / span))
      setCount(counts[1], Math.round(scene.total * progress(T.match, 520)))
      setCount(counts[2], t >= T.read ? 3 : 0)
      setCount(counts[3], t >= T.fit ? 1 : 0)
      counts.forEach((element, index) => element.parentElement.toggleAttribute('data-on', index === 0 || (index === 1 && t >= T.match) || (index === 2 && t >= T.read) || (index === 3 && t >= T.fit)))
      // Cells: light in search order over 600ms once matching starts.
      if (lastT < T.match || t < lastT || (t >= T.match && t < T.fit + 50) || (lastT < T.fit && t >= T.fit)) {
        const lit = t < T.match ? -1 : Math.floor(((t - T.match) / 600) * scene.matches.length)
        cellElements.forEach((cell, index) => {
          const position = scene.rank.get(index)
          let state = ''
          if (position !== undefined && position <= lit) {
            state = 'match'
            if (t >= T.read && scene.top.has(index)) {
              state = 'top'
            }
            if (t >= T.fit && index === scene.pick) {
              state = 'pick'
            }
          }
          if (cell.dataset.state !== state) {
            if (state) {
              cell.dataset.state = state
            } else {
              delete cell.dataset.state
            }
          }
        })
      }
      if (lastT < T.fit && t >= T.fit) {
        root.setAttribute('data-fit', '')
      }
      if (lastT < T.mount && t >= T.mount) {
        // Swap at mount, so the previous component stays until the next lands.
        stages.forEach((stage, index) => stage.toggleAttribute('data-on', index === sceneIndex))
        ruleBlocks.forEach((block, index) => block.toggleAttribute('data-on', index === sceneIndex))
      }
      lastT = t
    }

    const onResize = () => current >= 0 && placeReticle(prepared[current].pick)
    window.addEventListener('resize', onResize)

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      requestAnimationFrame(() => render(0, SCENE - 1))
      return () => window.removeEventListener('resize', onResize)
    }

    let elapsed = 0
    let previous = performance.now()
    let paused = false
    let visible = true
    let frame = 0
    const tick = (now) => {
      const delta = Math.max(0, Math.min(now - previous, 100))
      previous = now
      if (!paused && visible) {
        elapsed = (elapsed + delta) % (SCENE * prepared.length)
        render(Math.floor(elapsed / SCENE), elapsed % SCENE)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const pause = () => {
      paused = true
      root.setAttribute('data-paused', '')
    }
    const resume = () => {
      paused = false
      root.removeAttribute('data-paused')
    }
    card?.addEventListener('pointerenter', pause)
    card?.addEventListener('pointerleave', resume)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(root)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', onResize)
      card?.removeEventListener('pointerenter', pause)
      card?.removeEventListener('pointerleave', resume)
    }
  }, [scenes])

  // Hover a cell: name the component. Click: open its page.
  const [hover, setHover] = useState(null)
  const onMapMove = (event) => {
    const cell = event.target.closest?.('[data-cell]')
    if (!cell) {
      setHover(null)
      return
    }
    const index = Number(cell.dataset.cell)
    const box = cell.getBoundingClientRect()
    const rootBox = rootReference.current.getBoundingClientRect()
    setHover({ index, x: box.left - rootBox.left + box.width / 2, y: box.top - rootBox.top })
  }
  const onMapClick = (event) => {
    const cell = event.target.closest?.('[data-cell]')
    if (cell) {
      window.location.href = `/components/${cells[Number(cell.dataset.cell)][2]}/`
    }
  }

  // Category spans in cell order, for the labels over the map.
  const spans = []
  cells.forEach(([group], index) => {
    const last = spans[spans.length - 1]
    if (last && last.group === group) {
      last.count++
    } else {
      spans.push({ group, start: index, count: 1 })
    }
  })

  return (
    <section className="cons" aria-labelledby="cons-title">
      <div ref={rootReference} className="cons-inner">
        <div className="cons-glow" data-glow aria-hidden="true" />
        <div className="cons-copy">
          <p className="cons-eyebrow">
            <span className="cons-live" aria-hidden="true" />
            {facts.components} components · each with use/avoid rules · MIT
          </p>
          <h1 id="cons-title" className="cons-title">
            <span className="cons-title-line">Components your</span>{' '}
            <span className="cons-title-line">coding agent knows</span>{' '}
            <span className="cons-title-line">
              <span className="cons-when">when</span> to use.
            </span>
          </h1>
          <p className="cons-sub">
            Each one ships rules for when to use it and when not to. Your agent searches, reads
            them, and installs the one that fits.
          </p>
          <div className="cons-actions">
            <Link href="/components" className="cons-cta">
              <span className="cons-cta-corner cons-cta-corner--tl" aria-hidden="true" />
              <span className="cons-cta-corner cons-cta-corner--tr" aria-hidden="true" />
              <span className="cons-cta-corner cons-cta-corner--bl" aria-hidden="true" />
              <span className="cons-cta-corner cons-cta-corner--br" aria-hidden="true" />
              <span className="cons-cta-label">Open the registry</span>
              <span className="cons-cta-key" aria-hidden="true">
                ↵
              </span>
            </Link>
            <CopyLine command="npx tessera-ui@latest init" className="cons-copyline" />
          </div>
        </div>

        <div className="cons-console" data-console>
          <div className="cons-console-bar">
            <span>agent › registry</span>
            <span className="cons-dots" aria-hidden="true">
              {scenes.map((scene, index) => (
                <span key={scene.query} data-scene-dot className="cons-dot" data-on={index === 0 || undefined} />
              ))}
            </span>
          </div>
          <p className="cons-query">
            <span className="cons-query-mark" aria-hidden="true">›</span>
            <span data-typed>{`find "${scenes[0].query}"`}</span>
            <span data-caret className="cons-caret" hidden />
          </p>
          <dl className="cons-funnel">
            {[
              ['in registry', facts.components],
              ['match', scenes[0].total],
              ['read', 3],
              ['fit', 1],
            ].map(([label, value], index) => (
              <div key={label} className="cons-funnel-step" data-on>
                <dd data-count={index}>{value}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
          <div className="cons-rules">
            {scenes.map((scene, index) => (
              <p key={scene.query} className="cons-rule" data-scene-rule data-on={index === 0 || undefined}>
                <span className="cons-rule-id">{scene.rules.id}</span>
                <span className="cons-rule-key">use when</span> {clip(scene.rules.useWhen[0], 96)}
              </p>
            ))}
          </div>
          <div className="cons-stage">
            {tiles.map((tile, index) => (
              <div key={tile.slug} className="cons-stage-item" data-scene-stage data-on={index === 0 || undefined}>
                <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
              </div>
            ))}
          </div>
        </div>

        <div className="cons-map-wrap">
          <div className="cons-ruler" aria-hidden="true">
            <span className="cons-ruler-title">Registry map · 1 cell = 1 component</span>
            {Array.from({ length: Math.ceil(cells.length / 64) }, (_, index) => (
              <span key={index} className="cons-ruler-tick" style={{ '--col': index * 8 }}>
                {String(index * 64).padStart(3, '0')}
              </span>
            ))}
          </div>
          <div
            className="cons-map"
            data-map
            role="img"
            aria-label={`Map of all ${facts.components} components by category`}
            onPointerMove={onMapMove}
            onPointerLeave={() => setHover(null)}
            onClick={onMapClick}
          >
            {cells.map(([group], index) => (
              <span key={index} data-cell={index} data-group={group} className="cons-cell" />
            ))}
          </div>
          <div className="cons-legend">
            <span className="cons-legend-groups">
              {spans.map(({ group, count }) => (
                <span key={group} className="cons-legend-item">
                  <span className="cons-swatch" data-group={group} aria-hidden="true" />
                  {groups[group]} <b>{count}</b>
                </span>
              ))}
            </span>
            <span className="cons-legend-groups">
              <span className="cons-legend-item">
                <span className="cons-swatch" data-group="lit" aria-hidden="true" /> Search match
              </span>
              <span className="cons-legend-item">
                <span className="cons-swatch" data-group="pick" aria-hidden="true" /> Rules fit
              </span>
            </span>
          </div>
        </div>

        <span className="cons-reticle" data-reticle aria-hidden="true">
          <i /><i /><i /><i />
        </span>
        <svg className="cons-wire" data-wire aria-hidden="true">
          <path d="" />
        </svg>
        {hover && (
          <span className="cons-tip" style={{ transform: `translate(${hover.x}px, ${hover.y}px)` }}>
            {cells[hover.index][1]}
          </span>
        )}
      </div>
    </section>
  )
}
