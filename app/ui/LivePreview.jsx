'use client'

import { useEffect, useRef, useState } from 'react'

// Narrowest layout width an example gets. Below this, card-sized components
// wrap awkwardly, so they are laid out at this width and scaled down.
const MIN_LAYOUT_WIDTH = 440
// Breathing room between the example's own padding and the card edge.
const INSET = 12
// `bare` previews: the tile is the only frame, so the example's own card
// chrome is removed and its content fills 92% of the tile's width.
const BARE_INSET_RATIO = 0.04
const BARE_STYLE =
  'body{padding:0!important;margin:0!important;max-width:none!important}' +
  '[data-bare-root]{border-width:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;max-width:none!important}'
// Full-page examples (templates, sections) are laid out at desktop width and
// shown from the top, like a page thumbnail.
const PAGE_LAYOUT_WIDTH = 1280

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

// Renders a component's live, interactive example inside a card at natural
// scale, centred on the card surface, and shrinks it only when it would not fit. Shows the
// screenshot until the example has loaded and been measured. `bare` (opt-in,
// homepage mosaic only) strips the example's page padding and, when the page
// is a single card, that card's border, surface, shadow and padding, so the
// preview card is the only frame. Library grid cards don't pass it.
export default function LivePreview({ example, thumbnails, title, bare = false, autoplay = true }) {
  const dark = useIsDark()
  const boxReference = useRef(null)
  const frameReference = useRef(null)
  const [ready, setReady] = useState(false)
  // A light-only example would be a white block on a dark card: keep the
  // screenshot for those in dark mode.
  const page = dark === null ? null : dark ? example.dark : example.light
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

    const fit = () => {
      const doc = frame.contentDocument
      if (!doc?.body) {
        return
      }
      if (!doc.getElementById('card-preview-style')) {
        const style = doc.createElement('style')
        style.id = 'card-preview-style'
        style.textContent = `:root{color-scheme:${dark ? 'dark' : 'normal'}!important}html,body{background:transparent!important;overflow:hidden!important;overscroll-behavior:none}body{min-height:0!important;height:auto!important}${bare ? BARE_STYLE : ''}`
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
      setReady(true)
    }
    const scheduleFit = () => {
      cancelAnimationFrame(frameRequest)
      frameRequest = requestAnimationFrame(fit)
    }
    const onLoad = () => {
      scheduleFit()
      // Refit while fonts and images settle, then stop, so opening a menu or
      // picker inside the preview doesn't rescale the card mid-interaction.
      const body = frame.contentDocument?.body
      if (body && 'ResizeObserver' in window) {
        contentObserver?.disconnect()
        contentObserver = new ResizeObserver(scheduleFit)
        contentObserver.observe(body)
        settleTimer = setTimeout(() => contentObserver?.disconnect(), 1500)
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
  }, [src, dark, example.width, bare])

  return (
    <div ref={boxReference} className="absolute inset-0 overflow-hidden">
      {thumbnail && (!ready || !src) && <img src={thumbnail} alt="" className="absolute inset-0 size-full object-contain" />}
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
