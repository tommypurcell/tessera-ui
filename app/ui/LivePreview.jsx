'use client'

import { useEffect, useRef, useState } from 'react'

// Narrowest layout width an example gets. Below this, card-sized components
// wrap awkwardly, so they are laid out at this width and scaled down.
const MIN_LAYOUT_WIDTH = 440
// Grid cards: the component fills 88% of the card's width (6% inset each
// side, never under 20px), whatever its layout width.
const CARD_INSET_RATIO = 0.06
const MIN_CARD_INSET = 20
// A component a little too tall for the card at full width is shrunk to fit,
// down to this share of the full-width scale. A taller one keeps its width,
// sits at the top and fades out at the bottom edge.
const MIN_HEIGHT_FIT = 0.92
// The example page's own frame (body padding, `mx-auto max-w-*`, margins,
// `min-h-screen`) is dropped, so the layout width is the component's width
// and only the component itself is measured.
const CARD_STYLE =
  'body{padding:0!important;margin:0!important;max-width:none!important;min-height:0!important;height:auto!important}'
// Old fit, kept for the homepage hero tiles (`bare`).
const INSET = 12
// `bare` previews: the tile is the only frame, so the example's own card
// chrome is removed and its content fills 92% of the tile's width.
const BARE_INSET_RATIO = 0.04
const BARE_STYLE =
  'body{padding:0!important;margin:0!important;max-width:none!important}' +
  '[data-bare-root]{border-width:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;max-width:none!important}'
// Full-page examples (templates, sections) are laid out at desktop width and
// shown from the top, scaled like any other card preview.
const PAGE_LAYOUT_WIDTH = 1280

// Bounding box of the page's top-level elements, in frame pixels.
function contentBox(doc) {
  let left = Infinity
  let right = -Infinity
  let top = Infinity
  let bottom = -Infinity
  for (const element of doc.body.children) {
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(element.tagName)) {
      continue
    }
    const rect = element.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) {
      continue
    }
    left = Math.min(left, rect.left)
    right = Math.max(right, rect.right)
    top = Math.min(top, rect.top)
    bottom = Math.max(bottom, rect.bottom)
  }
  if (left === Infinity) {
    return null
  }
  return { left, top, width: right - left, height: bottom - top }
}

function useIsDark() {
  const [dark, setDark] = useState(null)
  useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains('dark'))
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return dark
}

// Example pages with a demo loop read `?autoplay=1` and play it while they are
// on screen (each page watches its own visibility), so a preview moves without
// anyone touching it. Pages without a loop ignore the flag.
const withAutoplay = (url) => (url ? `${url}?autoplay=1` : url)

// Renders a component's live, interactive example inside a card. In a grid
// card the component is scaled to fill 88% of the card's width and centred;
// one too tall for the card sits at the top and fades out at the bottom edge.
// Shows the screenshot until the example has loaded and been measured. `bare` (opt-in,
// homepage mosaic only) strips the example's page padding and, when the page
// is a single card, that card's border, surface, shadow and padding, so the
// preview card is the only frame. Library grid cards don't pass it.
export default function LivePreview({ example, thumbnails, title, bare = false, autoplay = true }) {
  const dark = useIsDark()
  const boxReference = useRef(null)
  const frameReference = useRef(null)
  const [ready, setReady] = useState(false)
  const [cropped, setCropped] = useState(false)
  // A light-only example shows its light page in dark mode too (the
  // screenshot would be the same white block, without the fit).
  const page = dark === null ? null : dark ? (example.dark ?? example.light) : example.light
  // The frame's root follows the site theme either way (a mismatched
  // color-scheme paints the frame white); a light page's body stays light.
  const darkPage = Boolean(dark && example.dark)
  const src = autoplay ? withAutoplay(page) : page
  const thumbnail = dark ? (thumbnails?.dark ?? thumbnails?.light) : (thumbnails?.light ?? thumbnails?.dark)

  useEffect(() => {
    setReady(false)
    const box = boxReference.current
    const frame = frameReference.current
    if (!src || !box || !frame) {
      return undefined
    }
    let contentObserver
    let settleTimer = 0
    let frameRequest = 0
    // Grid cards: once the example has settled, its scale is kept and its
    // height only grows, so a demo loop that adds and removes rows doesn't
    // make the card zoom or jump. A new card size starts over.
    let settled = false
    let lockedScale = 0
    let tallest = 0
    let lastCardSize = ''

    const fit = () => {
      const doc = frame.contentDocument
      if (!doc?.body) {
        return
      }
      if (!doc.getElementById('card-preview-style')) {
        const style = doc.createElement('style')
        style.id = 'card-preview-style'
        style.textContent = `:root{color-scheme:${dark ? 'dark' : 'normal'}!important}html,body{background:transparent!important;overflow:hidden!important;overscroll-behavior:none}body{min-height:0!important;height:auto!important}${dark && !darkPage ? 'body{color-scheme:light;color:CanvasText}:where(body>:not(script,style,template)){background-color:#fff}' : ''}${bare ? BARE_STYLE : CARD_STYLE}`
        doc.head.append(style)
        if (bare) {
          // Only a page whose content is one element is treated as a card.
          const roots = [...doc.body.children].filter((element) => !['SCRIPT', 'STYLE', 'TEMPLATE'].includes(element.tagName))
          if (roots.length === 1) {
            roots[0].setAttribute('data-bare-root', '')
          }
        }
        // The frame never scrolls, so hand wheel scrolling to the page.
        doc.addEventListener(
          'wheel',
          (event) => {
            event.preventDefault()
            window.scrollBy({ left: event.deltaX, top: event.deltaY, behavior: 'instant' })
          },
          { passive: false },
        )
      }
      const cardWidth = box.clientWidth
      const cardHeight = box.clientHeight
      if (bare) {
        fitBare(doc, cardWidth, cardHeight)
      } else {
        fitCard(doc, cardWidth, cardHeight)
      }
      setReady(true)
    }
    // Grid card: lay the component out at its own width (the registry's
    // preview width, or the card's), measure the component itself, and scale
    // it to the card's width.
    const fitCard = (doc, cardWidth, cardHeight) => {
      const cardSize = `${cardWidth}x${cardHeight}`
      if (cardSize !== lastCardSize) {
        lastCardSize = cardSize
        lockedScale = 0
        tallest = 0
      }
      const inset = Math.max(MIN_CARD_INSET, cardWidth * CARD_INSET_RATIO)
      const availableWidth = cardWidth - inset * 2
      const availableHeight = cardHeight - inset * 2
      const fitPage = () => {
        // A whole page (templates, full sections): laid out at desktop width
        // and given the same fit as a component: its content scaled to 88% of
        // the card's width (never enlarged), centred, from its top, fading
        // out at the bottom edge when it runs taller than the card.
        frame.style.width = `${PAGE_LAYOUT_WIDTH}px`
        frame.style.height = `${cardHeight}px`
        const pageBox = contentBox(doc) ?? { left: 0, top: 0, width: PAGE_LAYOUT_WIDTH, height: cardHeight }
        const scale = Math.min(1, availableWidth / pageBox.width)
        const tall = pageBox.height * scale > availableHeight + 0.5
        const x = (cardWidth - pageBox.width * scale) / 2 - pageBox.left * scale
        const y = (tall ? inset : (cardHeight - pageBox.height * scale) / 2) - pageBox.top * scale
        frame.style.height = `${Math.max(pageBox.top + pageBox.height, (cardHeight - y) / scale)}px`
        frame.style.transitionProperty = 'opacity'
        frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
        setCropped(tall)
      }
      if (example.page) {
        fitPage()
        return
      }
      const layoutWidth = example.width ?? Math.max(MIN_LAYOUT_WIDTH, availableWidth)
      frame.style.width = `${layoutWidth}px`
      frame.style.height = `${cardHeight}px`
      const content = contentBox(doc)
      if (!content) {
        return
      }
      tallest = settled ? Math.max(tallest, content.height) : content.height
      const height = tallest
      // Never enlarged: a small control stays at its own size, centred.
      const widthScale = Math.min(1, availableWidth / content.width)
      if (!example.width && height * widthScale > cardHeight * 2.2) {
        fitPage()
        return
      }
      let scale = lockedScale
      if (!scale) {
        const heightScale = availableHeight / height
        scale = heightScale < widthScale && heightScale >= widthScale * MIN_HEIGHT_FIT ? heightScale : widthScale
      }
      if (settled) {
        lockedScale = scale
      }
      const tall = height * scale > availableHeight + 0.5
      const x = (cardWidth - content.width * scale) / 2 - content.left * scale
      const y = (tall ? inset : (cardHeight - height * scale) / 2) - content.top * scale
      frame.style.height = `${Math.max(content.top + height, (cardHeight - y) / scale)}px`
      // After the first fit, ease the re-centring when a demo loop grows.
      frame.style.transitionProperty = settled ? 'opacity, transform' : 'opacity'
      frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
      setCropped(tall)
    }
    // Hero tile (`bare`): the earlier fit, unchanged.
    const fitBare = (doc, cardWidth, cardHeight) => {
      const measure = (width) => {
        frame.style.width = `${width}px`
        frame.style.height = `${cardHeight}px`
        return { width: Math.max(width, doc.documentElement.scrollWidth), height: doc.body.scrollHeight }
      }
      const inset = bare ? cardWidth * BARE_INSET_RATIO : INSET
      const availableWidth = cardWidth - inset * 2
      const availableHeight = cardHeight - inset * 2
      let layoutWidth = Math.max(availableWidth, example.width ?? MIN_LAYOUT_WIDTH)
      let natural = measure(layoutWidth)
      if (natural.width > layoutWidth) {
        layoutWidth = natural.width
        natural = measure(layoutWidth)
      }
      let scale
      let height
      let x
      let y
      if (natural.height > cardHeight * 2.2) {
        layoutWidth = PAGE_LAYOUT_WIDTH
        measure(layoutWidth)
        scale = cardWidth / layoutWidth
        height = cardHeight / scale
        x = 0
        y = 0
      } else {
        scale = Math.min(1, availableWidth / layoutWidth, availableHeight / natural.height)
        height = natural.height
        x = (cardWidth - layoutWidth * scale) / 2
        y = (cardHeight - height * scale) / 2
        // Run the frame to the card's bottom edge, so content that grows
        // after the fit (a toggle revealing a line, an opened menu) has
        // room instead of being cut off at its first-measured height.
        height = Math.max(height, (cardHeight - y) / scale)
      }
      frame.style.width = `${layoutWidth}px`
      frame.style.height = `${height}px`
      frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    }
    const scheduleFit = () => {
      cancelAnimationFrame(frameRequest)
      frameRequest = requestAnimationFrame(fit)
    }
    const onLoad = () => {
      scheduleFit()
      // Refit while fonts and images settle. Hero tiles then stop, so opening
      // a menu or picker inside the preview doesn't rescale the tile
      // mid-interaction. Grid cards keep watching (a demo loop can add rows)
      // but keep their scale from here on, so only the centring follows.
      const body = frame.contentDocument?.body
      if (body && 'ResizeObserver' in window) {
        contentObserver?.disconnect()
        clearTimeout(settleTimer)
        contentObserver = new ResizeObserver(scheduleFit)
        contentObserver.observe(body)
        settleTimer = setTimeout(() => {
          if (bare) {
            contentObserver?.disconnect()
          } else {
            settled = true
            scheduleFit()
          }
        }, 1500)
      }
    }
    frame.addEventListener('load', onLoad)
    if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.body?.childElementCount) {
      onLoad()
    }
    // Show the example as soon as its DOM and styles are in, without waiting
    // for web fonts (the load event can trail by a second on a cold cache).
    // The content observer refits when the font swaps in.
    let pollRequest = 0
    const poll = () => {
      const doc = frame.contentDocument
      if (doc && doc.URL !== 'about:blank' && doc.readyState !== 'loading' && doc.body?.childElementCount) {
        onLoad()
        return
      }
      pollRequest = requestAnimationFrame(poll)
    }
    pollRequest = requestAnimationFrame(poll)
    const boxObserver = new ResizeObserver(scheduleFit)
    boxObserver.observe(box)
    return () => {
      cancelAnimationFrame(pollRequest)
      frame.removeEventListener('load', onLoad)
      boxObserver.disconnect()
      contentObserver?.disconnect()
      cancelAnimationFrame(frameRequest)
      clearTimeout(settleTimer)
    }
  }, [src, dark, darkPage, example.width, example.page, bare])

  return (
    <div
      ref={boxReference}
      className={`absolute inset-0 overflow-hidden ${cropped ? '[mask-image:linear-gradient(to_bottom,#000_calc(100%-48px),transparent_calc(100%-8px))]' : ''}`}
    >
      {thumbnail && (!ready || !src) && (
        <img src={thumbnail} alt="" className={`absolute inset-0 size-full ${bare ? 'object-contain' : 'object-cover'}`} />
      )}
      {src && (
        <iframe
          ref={frameReference}
          key={src}
          src={src}
          title={`${title} preview`}
          tabIndex={-1}
          scrolling="no"
          loading="lazy"
          className={`absolute top-0 left-0 origin-top-left border-0 transition-opacity duration-200 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}
