'use client'

import { useEffect, useRef, useState } from 'react'

import LivePreview from '../LivePreview'
import HeroCopy from './HeroCopy'

function Pane({ tile, className = '', label }) {
  return (
    <div className={`card-pane ${className}`}>
      {label && (
        <span className="absolute top-3 left-4 z-10 text-[11px] font-medium text-gray-400">
          {label}
        </span>
      )}
      {tile && (
        <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
      )}
    </div>
  )
}

// Hero C, "Big card": one full-width card like a product shot. Copy top
// left at 72px; below it a dashboard built from live components sits in a
// window that starts tipped back and settles flat as you scroll, over two
// soft lights that drift slowly behind it.
export default function CardHero({ total, tiles }) {
  const sceneReference = useRef(null)
  const windowReference = useRef(null)
  const [wide, setWide] = useState(null)

  useEffect(() => {
    const query = matchMedia('(min-width: 768px)')
    const update = () => setWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // Scroll-linked settle: --settle goes 0 -> 1 over the first 360px.
  useEffect(() => {
    const scene = sceneReference.current
    if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const product = windowReference.current
    let lastSettle = -1
    let frame = 0
    const update = () => {
      frame = 0
      const settle = Math.min(1, Math.max(0, window.scrollY / 360))
      if (settle === lastSettle) {
        return
      }
      lastSettle = settle
      // Set the transform directly (not via an inherited custom property),
      // so a scroll frame restyles one element, not the whole window.
      product.style.transform = `rotateX(${((1 - settle) * 14).toFixed(2)}deg) translateY(${((1 - settle) * 24).toFixed(1)}px) scale(${(0.96 + settle * 0.04).toFixed(4)})`
    }
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  // Pointer spotlight across the window.
  useEffect(() => {
    const element = windowReference.current
    if (!element) {
      return undefined
    }
    const onMove = (event) => {
      const rect = element.getBoundingClientRect()
      element.style.setProperty('--mx', `${event.clientX - rect.left}px`)
      element.style.setProperty('--my', `${event.clientY - rect.top}px`)
      element.style.setProperty('--spot', '1')
    }
    const onLeave = () => element.style.setProperty('--spot', '0')
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerleave', onLeave)
    return () => {
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <section className="px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="card-hero mx-auto max-w-[1400px] md:h-[clamp(760px,calc(100svh-80px),900px)]">
        <div className="card-lights" />
        <div className="card-grid" />

        <div className="px-5 pt-10 sm:px-10 md:px-16 md:pt-14">
          <HeroCopy
            total={total}
            lineClassNames={['block md:inline md:after:content-["_"]', 'block md:inline', 'block']}
            headlineClassName="text-[2.25rem] leading-[1.05] sm:text-6xl md:text-[72px] md:leading-[0.98]"
            subClassName="md:max-w-[30rem]"
            footClassName="lg:flex lg:items-end lg:justify-between lg:gap-10"
            actionsClassName="lg:mt-0"
          />
        </div>

        <div ref={sceneReference} className="card-scene mt-10 px-3 sm:px-6 md:mt-12 md:px-16">
          <div className="card-product-in">
            <div
              ref={windowReference}
              className="card-product card-window relative mx-auto max-w-[1180px] p-2.5 sm:p-3"
            >
              <div className="card-spot" />
              <div className="flex h-9 items-center gap-2 px-2">
                <span className="size-2.5 rounded-full bg-gray-200 dark:bg-[#2c2c30]" />
                <span className="size-2.5 rounded-full bg-gray-200 dark:bg-[#2c2c30]" />
                <span className="size-2.5 rounded-full bg-gray-200 dark:bg-[#2c2c30]" />
                <span className="ml-3 text-xs font-medium text-gray-500">Acme · Analytics</span>
                <span className="ml-auto hidden rounded-md border border-gray-200 px-2 py-0.5 text-[11px] text-gray-500 sm:inline dark:border-[#2a2a2e]">
                  Built from 4 Tessera components
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Pane
                  tile={wide === null ? null : wide ? tiles.chart : tiles.chartPhone}
                  className="h-[300px] md:h-[380px]"
                />
                <div className="grid grid-rows-[1fr_auto] gap-2.5 max-md:hidden">
                  <Pane tile={wide ? tiles.side : null} className="h-[238px]" />
                  <Pane tile={wide ? tiles.spark : null} className="h-[132px]" />
                </div>
                <Pane
                  tile={wide ? tiles.metrics : null}
                  className="h-[240px] max-md:hidden md:col-span-2"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
