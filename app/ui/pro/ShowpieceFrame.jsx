'use client'

import { useEffect, useRef, useState } from 'react'

// A phone-width tile shows the example's own phone layout instead of a
// shrunken desktop one.
const NARROW_BELOW = 520

// One live showpiece: the component's example page in an iframe, laid out at
// its real size and scaled to the tile's width. The frame exists only while
// the tile is on screen; scrolled away, it is removed (which stops its WebGL
// loop, timers and image loading) and the stored screenshot stands in. So the
// page never runs more showpieces than the visitor can see.
// `crop` shows only `piece.crop`, a rectangle of the wide layout in px (the
// /pro hero uses it to show the 3D object without the example's own copy).
export default function ShowpieceFrame({ piece, crop = false }) {
  const boxReference = useRef(null)
  const [dark, setDark] = useState(null)
  const [visible, setVisible] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [boxWidth, setBoxWidth] = useState(0)

  useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains('dark'))
    update()
    const themeObserver = new MutationObserver(update)
    themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] })

    const box = boxReference.current
    const sizeObserver = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width))
    sizeObserver.observe(box)
    // Mount when the tile's edge enters the viewport, unmount once it has left.
    const viewObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    viewObserver.observe(box)
    return () => {
      themeObserver.disconnect()
      sizeObserver.disconnect()
      viewObserver.disconnect()
    }
  }, [])

  const region = crop ? piece.crop : null
  const size = !region && boxWidth > 0 && boxWidth < (piece.narrowBelow ?? NARROW_BELOW) ? piece.narrow : piece.wide
  // Fit the width, never enlarge, and respect a tile's height cap. A cropped
  // frame fills its box with the region instead.
  const fit = region
    ? boxWidth / region.width
    : boxWidth > 0
      ? Math.min(1, boxWidth / size.width, size.maxHeight ? size.maxHeight / size.height : 1)
      : 0
  const height = (region ?? size).height * fit
  const base = `/examples/${piece.category}/${piece.slug}/${dark ? '1-dark' : '1'}.html`
  const src = visible && dark !== null && fit > 0 ? `${base}${piece.autoplay ? '?autoplay=1' : ''}` : null
  const poster = `/screenshots/components/${piece.id}/${piece.slug}-1${dark ? '-dark' : ''}.jpg`

  useEffect(() => {
    setLoaded(false)
  }, [src])

  return (
    <div
      ref={boxReference}
      // The well matches the example pages' own background, so a frame narrower
      // than its tile has no visible edge.
      className={`showpiece-well relative flex-1 overflow-hidden ${size.cropped ? '[mask-image:linear-gradient(to_bottom,#000_calc(100%-72px),transparent)]' : ''}`}
      style={{ minHeight: height || undefined, aspectRatio: height ? undefined : `${(region ?? piece.wide).width} / ${(region ?? piece.wide).height}` }}
    >
      {dark !== null && !loaded && !region && <img src={poster} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" />}
      {src && (
        <iframe
          key={src}
          src={src}
          title={`${piece.name}, live example`}
          scrolling="no"
          onLoad={() => setLoaded(true)}
          className={`absolute border-0 transition-opacity duration-300 ${region ? 'top-0 left-0 origin-top-left' : 'top-1/2 left-1/2 origin-center'} ${loaded ? 'opacity-100' : 'opacity-0'}`}
          style={{
            width: size.width,
            height: size.height,
            transform: region ? `translate(${-region.x * fit}px, ${-region.y * fit}px) scale(${fit})` : `translate(-50%, -50%) scale(${fit})`,
          }}
        />
      )}
    </div>
  )
}
