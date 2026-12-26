'use client'

import { useEffect, useRef, useState } from 'react'

import usePageLoaded from '../usePageLoaded'

// A phone-width tile shows the example's own phone layout instead of a
// shrunken desktop one.
const NARROW_BELOW = 520
// A contained example grows at most this much to fill its box.
const MAX_ENLARGE = 1.5

// One live showpiece: the component's example page in an iframe, laid out at
// its real size and scaled to the tile's width. The frame exists only while
// the tile is on screen; scrolled away, it is removed (which stops its WebGL
// loop, timers and image loading) and the stored screenshot stands in. So the
// page never runs more showpieces than the visitor can see.
// `crop` shows only `piece.crop`, a rectangle of the wide layout in px (the
// 3D object without the example's own copy); `crop="narrow"` does that at
// phone width only. `contain` is for a box whose size the parent sets (the
// /pro stage): the example is fitted inside it, and small ones are enlarged.
export default function ShowpieceFrame({ piece, crop = false, contain = false }) {
  const boxReference = useRef(null)
  const [dark, setDark] = useState(null)
  const [visible, setVisible] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [boxWidth, setBoxWidth] = useState(0)
  const [boxHeight, setBoxHeight] = useState(0)
  const isPageLoaded = usePageLoaded()

  useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains('dark'))
    update()
    const themeObserver = new MutationObserver(update)
    themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] })

    const box = boxReference.current
    const sizeObserver = new ResizeObserver(([entry]) => {
      setBoxWidth(entry.contentRect.width)
      setBoxHeight(entry.contentRect.height)
    })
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

  const narrow = boxWidth > 0 && boxWidth < (piece.narrowBelow ?? NARROW_BELOW)
  const region = (crop === 'narrow' ? narrow : crop) ? (piece.crop ?? null) : null
  const size = !region && narrow ? piece.narrow : piece.wide
  const shown = region ?? size
  // Fit the width, never enlarge, and respect a tile's height cap. A cropped
  // frame fills its box with the region instead; a contained one fits both ways.
  const fit =
    boxWidth === 0
      ? 0
      : contain
        ? Math.min(MAX_ENLARGE, boxWidth / shown.width, boxHeight / shown.height)
        : region
          ? boxWidth / region.width
          : Math.min(1, boxWidth / size.width, size.maxHeight ? size.maxHeight / size.height : 1)
  const height = shown.height * fit
  // Where the layout's top left corner goes so the shown part is centred.
  const left = (boxWidth - shown.width * fit) / 2 - (region?.x ?? 0) * fit
  const top = ((boxHeight || height) - shown.height * fit) / 2 - (region?.y ?? 0) * fit
  const base = `/examples/${piece.category}/${piece.slug}/${dark ? '1-dark' : '1'}.html`
  // Waits for the page load too, so a WebGL showpiece never holds the page's loading back.
  const src = isPageLoaded && visible && dark !== null && fit > 0 ? `${base}${piece.autoplay ? '?autoplay=1' : ''}` : null
  const poster = `/screenshots/components/${piece.id}/${piece.slug}-1${dark ? '-dark' : ''}.jpg`

  useEffect(() => {
    setLoaded(false)
  }, [src])

  return (
    <div
      ref={boxReference}
      // The well matches the example pages' own background, so a frame narrower
      // than its tile has no visible edge.
      className={`showpiece-well relative overflow-hidden ${contain ? 'size-full' : 'flex-1'} ${size.cropped ? '[mask-image:linear-gradient(to_bottom,#000_calc(100%-72px),transparent)]' : ''}`}
      style={contain ? undefined : { minHeight: height || undefined, aspectRatio: height ? undefined : `${shown.width} / ${shown.height}` }}
    >
      {dark !== null && !loaded && !region && <img src={poster} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" />}
      {src && (
        <iframe
          key={src}
          src={src}
          title={`${piece.name}, live example`}
          scrolling="no"
          onLoad={() => setLoaded(true)}
          className={`absolute top-0 left-0 origin-top-left border-0 transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          style={{
            width: size.width,
            height: size.height,
            transform: `translate(${left}px, ${top}px) scale(${fit})`,
            // The region fades out at its edges, so the object sits on the well instead of in a box.
            maskImage: region
              ? `radial-gradient(ellipse ${region.width / 2}px ${region.height / 2}px at ${region.x + region.width / 2}px ${region.y + region.height / 2}px, #000 72%, transparent 100%)`
              : undefined,
          }}
        />
      )}
    </div>
  )
}
