'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { screenBox, screenMask } from '../IosPhone'
import LivePreview from '../LivePreview'
import CopyLine from './CopyLine'
import QuickLook, { QUICK_LOOK_EVENT } from './QuickLook'

// Homepage hero, "component field": one headline, one button, the install line, and
// live components and SwiftUI phones drifting around them on three depths. Each tile moves
// in a straight line and reflects off the stage edges and the copy block,
// screensaver style, so the field reads as alive without covering the words.
// The pointer moves the depths apart and the tile nearest it comes forward
// and takes input. Phones: the copy, then a strip of tiles.
const lines = [
  ['A', 'UI', 'library', 'made'],
  ['FOR', 'your', 'agent.'],
]
const HEADLINE = 'A UI library made for your agent.'
const PARALLAX = [10, 20, 34]
const NEAR_RADIUS = 56
// Bounce speeds in px/s per depth (back layer slowest), plus the gap kept
// from the stage edges and around the copy block.
const SPEED = [56, 68, 82]
const EDGE_GAP = 12
const COPY_GAP = 28
const TILE_GAP = 16
const RESUME_MS = 2400
// How fast a tile's velocity turns toward its new heading after a bounce (1/s).
const TURN_RATE = 6
// Share of a tile-tile overlap removed per frame; the rest eases out.
const SEPARATE = 0.35
// After the copy block turns a tile around, it will not turn it again on the
// same axis for this long, so a tile wedged between a wall and the copy slides
// out instead of flipping every frame.
const FLIP_COOLDOWN = 280

const quickKey = (tile) => ({ kind: tile.kind === 'ios' ? 'ios' : 'web', slug: tile.slug, category: tile.category })
const openQuickLook = (tile) => window.dispatchEvent(new CustomEvent(QUICK_LOOK_EVENT, { detail: quickKey(tile) }))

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

  return (
    <Link href={`/ios/${tile.slug}`} tabIndex={-1} className="field-phone">
      <span className="field-phone-screen" style={{ ...screenBox, ...screenMask }}>
        <img src={tile.preview.poster} alt="" draggable="false" />
        <video
          ref={videoReference}
          src={tile.preview.video}
          poster={tile.preview.poster}
          muted
          loop
          playsInline
          preload="none"
          tabIndex={-1}
          data-playing={playing || undefined}
          onPlaying={() => setPlaying(true)}
        />
      </span>
      <img className="field-phone-frame" src={tile.preview.frame} alt="" draggable="false" />
    </Link>
  )
}

function Tile({ tile, index, style, grab = false, opener = false }) {
  const phone = tile.kind === 'ios'
  return (
    <div className="field-tile" data-depth={tile.depth} data-tile data-slug={tile.slug} style={style}>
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
              />
            )}
            {grab && <div className="field-grab" aria-hidden="true" />}
            {opener && (
              <button
                type="button"
                className="field-open"
                onClick={() => openQuickLook(tile)}
                aria-label={`Quick look: ${tile.title}`}
              />
            )}
          </div>
          <p className="field-tile-label" aria-hidden="true">
            {phone ? `SwiftUI · ${tile.title}` : tile.title}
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
      stored = localStorage.getItem('tessera-toast-dismissed') === '1'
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
      localStorage.setItem('tessera-toast-dismissed', '1')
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

export default function HomeHero({ total, tiles, stripTiles, quickItems }) {
  const sectionReference = useRef(null)
  const layerReferences = useRef([])
  const [mode, setMode] = useState(null)
  // Short windows (stage under ~780 px tall) drop the back-layer tiles and
  // scale the rest down, so the field never jams against the headline.
  const [compact, setCompact] = useState(false)
  // Quick look: the bounce loop reads this ref so it holds still while the
  // modal is up. Tiles open it with the page-wide event (see QuickLook.jsx).
  const quickReference = useRef(false)
  const onQuickChange = useCallback((open) => {
    quickReference.current = open
  }, [])
  const openQuick = (slug) => {
    const tile = tiles.find((entry) => entry.slug === slug)
    if (tile) {
      openQuickLook(tile)
    }
  }
  const openQuickReference = useRef(openQuick)
  openQuickReference.current = openQuick
  // Prev / next order: the tiles as shown (desktop field or phone strip).
  const quickOrder = useMemo(() => (mode === 'strip' ? stripTiles : tiles).map(quickKey), [mode, tiles, stripTiles])

  useEffect(() => {
    const query = matchMedia('(min-width: 1024px)')
    const short = matchMedia('(max-height: 843px)')
    const update = () => {
      setMode(query.matches ? 'field' : 'strip')
      setCompact(short.matches)
      const section = sectionReference.current
      if (section) {
        const fit = Math.min(1, Math.max(0.72, (window.innerHeight - 64) / 836))
        section.style.setProperty('--field-fit', fit.toFixed(3))
      }
    }
    short.addEventListener('change', update)
    update()
    query.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
      short.removeEventListener('change', update)
    }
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

  // Screensaver bounce: every tile keeps a constant velocity and reflects off
  // the stage edges, the copy block and the other tiles. Movement is applied
  // with the CSS `translate` property (no layout per frame). Hovering a tile
  // holds it; dragging moves it; it starts again RESUME_MS after the last
  // interaction. A plain click hands the pointer to the live component.
  useEffect(() => {
    if (mode !== 'field' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const section = sectionReference.current
    const stage = section.querySelector('.field-stage')
    const copy = section.querySelector('.field-copy-box')
    const elements = [...stage.querySelectorAll('[data-tile]')]
    let bodies = []
    const build = () => {
      bodies = elements.map((element, index) => {
        const angle = ((index * 137.5 + 20) * Math.PI) / 180
        const speed = SPEED[Number(element.dataset.depth)] ?? 36
        const baseX = (parseFloat(element.style.left) / 100) * stage.clientWidth
        const baseY = (parseFloat(element.style.top) / 100) * stage.clientHeight
        return {
          element,
          baseX,
          baseY,
          x: baseX,
          y: baseY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          // Where the velocity is heading; vx/vy ease toward it so bounces
          // round off instead of snapping.
          tx: Math.cos(angle) * speed,
          ty: Math.sin(angle) * speed,
          hw: element.offsetWidth / 2,
          hh: element.offsetHeight / 2,
          pauseUntil: 0,
          dragging: false,
        }
      })
    }
    build()
    // Geometry reads (sizes, copy block) happen a few times a second, not
    // every frame, so the loop never forces layout mid-animation.
    let block = { left: 0, right: 0, top: 0, bottom: 0 }
    let measuredAt = 0
    const measure = () => {
      const stageRect = stage.getBoundingClientRect()
      const copyRect = copy.getBoundingClientRect()
      block = {
        left: copyRect.left - stageRect.left - COPY_GAP,
        right: copyRect.right - stageRect.left + COPY_GAP,
        top: copyRect.top - stageRect.top - COPY_GAP,
        bottom: copyRect.bottom - stageRect.top + COPY_GAP,
      }
      bodies.forEach((body) => {
        body.hw = body.element.offsetWidth / 2
        body.hh = body.element.offsetHeight / 2
      })
    }
    const held = (body, now) => body.dragging || now < body.pauseUntil
    const apply = (body) => {
      // Snap to half pixels (one device pixel at 2x) so a slow drift steps
      // evenly instead of shimmering between sub-pixel positions.
      const dx = Math.round((body.x - body.baseX) * 2) / 2
      const dy = Math.round((body.y - body.baseY) * 2) / 2
      body.element.style.translate = `calc(-50% + ${dx}px) calc(-50% + ${dy}px)`
    }

    // Impact: squash along the contact axis, at most once per 500 ms per tile.
    const bumpedAt = new WeakMap()
    const bump = (body, axis, now) => {
      if (now - (bumpedAt.get(body) ?? -1000) < 500 || body.element.hasAttribute('data-bump')) {
        return
      }
      bumpedAt.set(body, now)
      body.element.removeAttribute('data-bump')
      void body.element.offsetWidth
      body.element.setAttribute('data-bump', axis)
    }
    const onBumpEnd = (event) => {
      if (/field-bump/.test(event.animationName)) {
        event.target.closest('[data-tile]')?.removeAttribute('data-bump')
      }
    }
    section.addEventListener('animationend', onBumpEnd)

    let frame = 0
    let last = performance.now()
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!section.hasAttribute('data-offscreen') && !document.hidden && !quickReference.current) {
        const W = stage.clientWidth
        const H = stage.clientHeight
        if (now - measuredAt > 400) {
          measure()
          measuredAt = now
        }
        const ease = 1 - Math.exp(-dt * TURN_RATE)
        bodies.forEach((body) => {
          const { hw, hh } = body
          if (!held(body, now)) {
            body.vx += (body.tx - body.vx) * ease
            body.vy += (body.ty - body.vy) * ease
            body.x += body.vx * dt
            body.y += body.vy * dt
          }
          body.wallX = false
          body.wallY = false
          if (body.x - hw < EDGE_GAP) {
            body.x = EDGE_GAP + hw
            body.wallX = true
            if (body.tx < 0) {bump(body, 'x', now)}
            body.tx = Math.abs(body.tx)
          } else if (body.x + hw > W - EDGE_GAP) {
            body.x = W - EDGE_GAP - hw
            body.wallX = true
            if (body.tx > 0) {bump(body, 'x', now)}
            body.tx = -Math.abs(body.tx)
          }
          if (body.y - hh < EDGE_GAP) {
            body.y = EDGE_GAP + hh
            body.wallY = true
            if (body.ty < 0) {bump(body, 'y', now)}
            body.ty = Math.abs(body.ty)
          } else if (body.y + hh > H - EDGE_GAP) {
            body.y = H - EDGE_GAP - hh
            body.wallY = true
            if (body.ty > 0) {bump(body, 'y', now)}
            body.ty = -Math.abs(body.ty)
          }
          if (body.dragging) {
            return
          }
          // Keep clear of the copy: push out along the shallowest axis.
          const overlapX = Math.min(body.x + hw - block.left, block.right - (body.x - hw))
          const overlapY = Math.min(body.y + hh - block.top, block.bottom - (body.y - hh))
          if (overlapX > 0 && overlapY > 0) {
            // Push along the shallower axis that actually has room between the
            // copy and the wall on that side; otherwise slide out the other way.
            const fromLeft = body.x < (block.left + block.right) / 2
            const fromTop = body.y < (block.top + block.bottom) / 2
            const xOk = fromLeft ? block.left - hw * 2 >= EDGE_GAP : W - EDGE_GAP - block.right >= hw * 2
            const yOk = fromTop ? block.top - hh * 2 >= EDGE_GAP : H - EDGE_GAP - block.bottom >= hh * 2
            if (!xOk && !yOk) {
              return
            }
            let axis = overlapX < overlapY ? 'x' : 'y'
            if (axis === 'x' && !xOk && yOk) {
              axis = 'y'
            } else if (axis === 'y' && !yOk && xOk) {
              axis = 'x'
            }
            body.flipAt = body.flipAt || { x: -1000, y: -1000 }
            const mayFlip = now - body.flipAt[axis] > FLIP_COOLDOWN
            if (axis === 'x') {
              body.x = Math.min(Math.max(body.x + (fromLeft ? -overlapX : overlapX), EDGE_GAP + hw), W - EDGE_GAP - hw)
              if (mayFlip && (fromLeft ? body.tx > 0 : body.tx < 0)) {
                bump(body, 'x', now)
                body.tx = fromLeft ? -Math.abs(body.tx) : Math.abs(body.tx)
                body.flipAt.x = now
              }
            } else {
              body.y = Math.min(Math.max(body.y + (fromTop ? -overlapY : overlapY), EDGE_GAP + hh), H - EDGE_GAP - hh)
              if (mayFlip && (fromTop ? body.ty > 0 : body.ty < 0)) {
                bump(body, 'y', now)
                body.ty = fromTop ? -Math.abs(body.ty) : Math.abs(body.ty)
                body.flipAt.y = now
              }
            }
          }
        })
        // Tiles bounce off each other; a held tile does not move.
        for (let i = 0; i < bodies.length; i += 1) {
          for (let j = i + 1; j < bodies.length; j += 1) {
            const a = bodies[i]
            const b = bodies[j]
            const hw = a.hw + b.hw + TILE_GAP
            const hh = a.hh + b.hh + TILE_GAP
            const dx = b.x - a.x
            const dy = b.y - a.y
            const overlapX = hw - Math.abs(dx)
            const overlapY = hh - Math.abs(dy)
            if (overlapX <= 0 || overlapY <= 0) {
              continue
            }
            const aHeld = held(a, now)
            const bHeld = held(b, now)
            if (aHeld && bHeld) {
              continue
            }
            // Equal masses: the two tiles swap speed along the contact axis
            // (a real elastic bounce), and the overlap is taken out over a
            // few frames instead of in one jump.
            const shareA = aHeld ? 0 : bHeld ? 1 : 0.5
            const shareB = 1 - shareA
            if (overlapX < overlapY) {
              const sign = dx < 0 ? -1 : 1
              a.x = Math.min(Math.max(a.x - sign * overlapX * shareA * SEPARATE, EDGE_GAP + a.hw), W - EDGE_GAP - a.hw)
              b.x = Math.min(Math.max(b.x + sign * overlapX * shareB * SEPARATE, EDGE_GAP + b.hw), W - EDGE_GAP - b.hw)
              if ((b.tx - a.tx) * sign >= 0) {
                continue
              }
              const speedA = Math.abs(a.tx)
              const speedB = Math.abs(b.tx)
              a.tx = -sign * (aHeld ? speedA : bHeld ? speedA : speedB)
              b.tx = sign * (bHeld ? speedB : aHeld ? speedB : speedA)
              if (!aHeld) {bump(a, 'x', now)}
              if (!bHeld) {bump(b, 'x', now)}
            } else {
              const sign = dy < 0 ? -1 : 1
              a.y = Math.min(Math.max(a.y - sign * overlapY * shareA * SEPARATE, EDGE_GAP + a.hh), H - EDGE_GAP - a.hh)
              b.y = Math.min(Math.max(b.y + sign * overlapY * shareB * SEPARATE, EDGE_GAP + b.hh), H - EDGE_GAP - b.hh)
              if ((b.ty - a.ty) * sign >= 0) {
                continue
              }
              const speedA = Math.abs(a.ty)
              const speedB = Math.abs(b.ty)
              a.ty = -sign * (aHeld ? speedA : bHeld ? speedA : speedB)
              b.ty = sign * (bHeld ? speedB : aHeld ? speedB : speedA)
              if (!aHeld) {bump(a, 'y', now)}
              if (!bHeld) {bump(b, 'y', now)}
            }
          }
        }
        bodies.forEach(apply)
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)

    // Pointer: hover holds, drag moves, click toggles the live component.
    const bodyFor = (target) => {
      const tile = target.closest?.('[data-tile]')
      return bodies.find((body) => body.element === tile)
    }
    let drag = null
    const onDown = (event) => {
      const grab = event.target.closest?.('.field-grab')
      const body = grab && bodyFor(grab)
      if (!body || event.button !== 0) {
        return
      }
      event.preventDefault()
      try {
        grab.setPointerCapture(event.pointerId)
      } catch {
        // Synthetic or already-released pointer: drag still works via bubbling.
      }
      body.dragging = true
      body.element.setAttribute('data-dragging', '')
      drag = { body, grab, id: event.pointerId, x0: event.clientX, y0: event.clientY, sx: body.x, sy: body.y, moved: false }
    }
    const onMove = (event) => {
      const now = performance.now()
      if (drag && event.pointerId === drag.id) {
        const dx = event.clientX - drag.x0
        const dy = event.clientY - drag.y0
        if (Math.hypot(dx, dy) > 4) {
          drag.moved = true
        }
        drag.body.x = drag.sx + dx
        drag.body.y = drag.sy + dy
        return
      }
      const body = bodyFor(event.target)
      if (body) {
        body.pauseUntil = now + RESUME_MS
      }
    }
    const onUp = (event) => {
      if (!drag || event.pointerId !== drag.id) {
        return
      }
      const { body, grab, moved } = drag
      drag = null
      body.dragging = false
      body.element.removeAttribute('data-dragging')
      body.pauseUntil = performance.now() + RESUME_MS
      try {
        grab.releasePointerCapture(event.pointerId)
      } catch {
        // Capture already gone.
      }
      if (!moved) {
        openQuickReference.current(body.element.dataset.slug)
      }
    }
    const onLeaveTile = (event) => {
      const body = bodyFor(event.target)
      if (body && event.target === body.element) {
        body.pauseUntil = performance.now() + RESUME_MS
      }
    }
    const onResize = () => {
      build()
      measuredAt = 0
    }
    section.addEventListener('pointerdown', onDown)
    section.addEventListener('pointermove', onMove)
    section.addEventListener('pointerup', onUp)
    section.addEventListener('pointercancel', onUp)
    elements.forEach((element) => element.addEventListener('pointerleave', onLeaveTile))
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      section.removeEventListener('animationend', onBumpEnd)
      section.removeEventListener('pointerdown', onDown)
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerup', onUp)
      section.removeEventListener('pointercancel', onUp)
      elements.forEach((element) => element.removeEventListener('pointerleave', onLeaveTile))
      window.removeEventListener('resize', onResize)
    }
  }, [mode, compact])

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
                    tile.depth === depth &&
                    !(compact && depth === 0) && (
                      <Tile
                        key={tile.slug}
                        tile={tile}
                        index={index}
                        grab
                        style={{
                          left: `${tile.x}%`,
                          top: `${tile.y}%`,
                          // Full size at 1440, shrinking faster than the
                          // viewport below it (60% at 1024), so the larger
                          // tiles still clear the copy on a small laptop.
                          width: `calc(clamp(${Math.round(tile.w * 0.6)}px, calc(${(tile.w / 1040).toFixed(4)} * (100vw - 400px)), ${Math.round(tile.w * 1.14)}px) * var(--field-fit, 1))`,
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
          <Link href="/components" className="field-cta">
            Browse {total} components
            <Arrow />
          </Link>
          <CopyLine command="npx tessera-ui@latest init" className="field-command" />
        </div>
      </div>

      <div className="field-strip" aria-label="Live component previews">
        {mode === 'strip' && (
          <div className="field-strip-track">
            {stripTiles.map((tile, index) => (
              <Tile
                key={tile.slug}
                tile={{ ...tile, depth: 2 }}
                index={index}
                opener
                style={{ width: `${tile.w}px` }}
              />
            ))}
          </div>
        )}
      </div>
      <QuickLook items={quickItems} order={quickOrder} onOpenChange={onQuickChange} />
    </section>
  )
}
