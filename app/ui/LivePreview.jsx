'use client'

import { useEffect, useRef, useState } from 'react'

import usePageLoaded from './usePageLoaded'

// Narrowest layout width a hero tile example gets.
const MIN_LAYOUT_WIDTH = 440
// Grid cards show the component at its real size, as an object on the
// preview well: laid out at its preview width (`example.width`, default
// below), centred with generous padding, scaled 1 where it fits and never
// below MIN_CARD_SCALE. A piece taller than the well is cropped, not shrunk:
// anchored at its top with a fade at the bottom edge.
const DEFAULT_CARD_LAYOUT = 330
const MIN_CARD_SCALE = 0.85
// Side padding: up to 72px, at least 44px on desktop cards (so a 330px piece
// sits at scale 1 on a 3-up 1440 card), less on narrow phone cards.
const cardPadding = (cardWidth) =>
  cardWidth >= 400 ? Math.min(72, Math.max(44, (cardWidth - DEFAULT_CARD_LAYOUT) / 2)) : cardWidth >= 300 ? 32 : 24
// Phones show one card per row, so a card there can be as tall as its
// component: the well grows from 4:3 to fit the whole piece, up to this
// height. Only something taller still is cropped with the fade.
const PHONE_QUERY = '(max-width: 639px)'
const MAX_PHONE_WELL = 520
// Room inside the frame around the component, so its shadow isn't clipped.
const FRAME_PAD = 40
// The example page's own frame (body padding, `mx-auto max-w-*`, margins,
// `min-h-screen`) is replaced by FRAME_PAD, so the layout width is the
// component's width and only the component itself is measured.
const CARD_STYLE = `body{padding:${FRAME_PAD}px!important;margin:0!important;max-width:none!important;min-height:0!important;height:auto!important}`
// The component's own card gets a soft shadow so it reads as an object on
// the well, deepened while the grid card is hovered (html[data-hover]).
const cardShadowStyle = (dark) =>
  dark
    ? '[data-card-root]{box-shadow:0 0 0 1px rgb(255 255 255/.07),0 12px 32px -12px rgb(0 0 0/.7)!important;transition:box-shadow .22s ease-out}html[data-hover] [data-card-root]{box-shadow:0 0 0 1px rgb(255 255 255/.12),0 18px 40px -14px rgb(0 0 0/.85)!important}'
    : '[data-card-root]{box-shadow:0 1px 2px rgb(0 0 0/.06),0 12px 32px -12px rgb(0 0 0/.18)!important;transition:box-shadow .22s ease-out}html[data-hover] [data-card-root]{box-shadow:0 1px 2px rgb(0 0 0/.08),0 18px 40px -14px rgb(0 0 0/.26)!important}'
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
// card the component sits at its real size (0.85 at least) on the preview
// well, centred; one too tall for the well sits at the top and fades out at
// the bottom edge.
// Shows the screenshot until the example has loaded and been measured. `bare` (opt-in,
// homepage mosaic only) strips the example's page padding and, when the page
// is a single card, that card's border, surface, shadow and padding, so the
// preview card is the only frame. Library grid cards don't pass it.
// `tint="brand"` (the homepage) remaps Tailwind's blue, sky and indigo scales
// to violet inside the example, so every preview shares the site's accent.
// Status colours (green, amber, red) stay as they are.
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
const BRAND_TINT = `:root{${['blue', 'sky', 'indigo'].flatMap((hue) => SHADES.map((shade) => `--color-${hue}-${shade}:var(--color-violet-${shade})`)).join(';')}}`

// `lazy`: a hero tile (`bare`) that still waits until it is near the viewport,
// like the copies in the drifting hero row.
export default function LivePreview({ example, thumbnails, title, bare = false, lazy = false, autoplay = true, tint = null }) {
  const dark = useIsDark()
  const boxReference = useRef(null)
  const frameReference = useRef(null)
  const [ready, setReady] = useState(false)
  const [cropped, setCropped] = useState(false)
  // Below-the-fold cards mount their example (and screenshot) only within
  // 600 px of the viewport. Hero tiles (`bare`) mount at once.
  const [near, setNear] = useState(bare && !lazy)
  const isPageLoaded = usePageLoaded()
  useEffect(() => {
    const box = boxReference.current
    if (near || !box) {
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(box)
    return () => observer.disconnect()
  }, [near])
  // A light-only example shows its light page in dark mode too (the
  // screenshot would be the same white block, without the fit).
  // The example itself also waits for the page load (see usePageLoaded); the
  // screenshot shows until then.
  const page = dark === null || !near || !isPageLoaded ? null : dark ? (example.dark ?? example.light) : example.light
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
    // Grid cards: once the example has settled, its height only grows, so a
    // demo loop that adds and removes rows doesn't make the card jump. A new
    // card size starts over.
    let settled = false
    let tallest = 0
    let lastCardSize = ''
    // Phone wells grow to fit until the example has settled, then hold.
    const well = bare ? null : box.closest('.lib-card-well')
    let lastCardWidth = 0
    let wellHeld = false

    const fit = () => {
      const doc = frame.contentDocument
      if (!doc?.body) {
        return
      }
      if (!doc.getElementById('card-preview-style')) {
        const style = doc.createElement('style')
        style.id = 'card-preview-style'
        style.textContent = `${tint === 'brand' ? BRAND_TINT : ''}:root{color-scheme:${dark ? 'dark' : 'normal'}!important}html,body{background:transparent!important;overflow:hidden!important;overscroll-behavior:none}body{min-height:0!important;height:auto!important}${dark && !darkPage ? 'body{color-scheme:light;color:CanvasText}:where(body>:not(script,style,template)){background-color:#fff}' : ''}${bare ? BARE_STYLE : CARD_STYLE}`
        doc.head.append(style)
        if (!bare) {
          // A page whose content is one element with its own surface is a
          // card: it gets the object shadow.
          const roots = [...doc.body.children].filter((element) => !['SCRIPT', 'STYLE', 'TEMPLATE'].includes(element.tagName))
          const surface = roots.length === 1 && doc.defaultView.getComputedStyle(roots[0]).backgroundColor
          if (surface && !/rgba\(0, 0, 0, 0\)|transparent/.test(surface)) {
            roots[0].setAttribute('data-card-root', '')
            style.textContent += cardShadowStyle(dark)
          }
          doc.documentElement.toggleAttribute('data-hover', Boolean(box.closest('.lib-card')?.matches(':hover')))
        }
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
    // Grid card: lay the component out at its preview width, measure the
    // component itself, and place it at real size.
    const fitCard = (doc, cardWidth, cardHeight) => {
      const cardSize = `${cardWidth}x${cardHeight}`
      if (cardSize !== lastCardSize) {
        lastCardSize = cardSize
        tallest = 0
      }
      if (cardWidth !== lastCardWidth) {
        // A new width (first fit, rotation): start again from the 4:3 well.
        lastCardWidth = cardWidth
        wellHeld = false
        if (well?.style.height) {
          well.style.height = ''
          return
        }
      }
      const pad = cardPadding(cardWidth)
      const availableWidth = cardWidth - pad * 2
      const availableHeight = cardHeight - pad * 2
      // Place content (a box in frame pixels) at `scale`: centred, or from
      // the top with the bottom fade when it runs taller than the well.
      const place = (content, height, scale, layoutWidth) => {
        const tall = height * scale > availableHeight + 0.5
        const wide = content.width * scale > availableWidth + 0.5
        const x = (wide ? pad : (cardWidth - content.width * scale) / 2) - content.left * scale
        const y = (tall ? pad : (cardHeight - height * scale) / 2) - content.top * scale
        frame.style.width = `${layoutWidth + FRAME_PAD * 2}px`
        frame.style.height = `${Math.max(content.top + height + FRAME_PAD, (cardHeight - y) / scale)}px`
        // After the first fit, ease the re-centring when a demo loop grows.
        frame.style.transitionProperty = settled ? 'opacity, transform' : 'opacity'
        frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
        frame.dataset.scale = scale.toFixed(3)
        setCropped(tall)
      }
      const measure = (layoutWidth) => {
        frame.style.width = `${layoutWidth + FRAME_PAD * 2}px`
        frame.style.height = `${cardHeight}px`
        return contentBox(doc)
      }
      if (example.page) {
        // A whole page (templates): laid out at desktop width, its content
        // scaled to the well's width, from the top.
        const content = measure(PAGE_LAYOUT_WIDTH)
        if (content) {
          place(content, content.height, Math.min(1, availableWidth / content.width), PAGE_LAYOUT_WIDTH)
        }
        return
      }
      // Real size where it fits; a well narrower than the preview width lays
      // the component out a little wider and scales it, never below 0.85.
      const preferred = example.width ?? DEFAULT_CARD_LAYOUT
      const layoutWidth = Math.round(Math.min(preferred, availableWidth / MIN_CARD_SCALE))
      const content = measure(layoutWidth)
      if (!content) {
        return
      }
      tallest = settled ? Math.max(tallest, content.height) : content.height
      // Never enlarged; something wider than its layout (a table with a
      // min-width) still keeps 0.85 and crops on the right.
      const scale = Math.max(MIN_CARD_SCALE, Math.min(1, availableWidth / content.width))
      if (well && !wellHeld && window.matchMedia(PHONE_QUERY).matches) {
        const wanted = Math.min(MAX_PHONE_WELL, Math.ceil(tallest * scale + pad * 2))
        if (wanted > cardHeight + 1) {
          // The box observer refits at the new height.
          well.style.height = `${wanted}px`
          return
        }
      }
      place(content, tallest, scale, layoutWidth)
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
      // mid-interaction. Grid cards keep watching (a demo loop can add rows);
      // their height only grows from here on, so only the centring follows.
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
            wellHeld = true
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
    // Hovering the grid card deepens the component's shadow inside the frame.
    const card = bare ? null : box.closest('.lib-card')
    const setHover = (on) => () => frame.contentDocument?.documentElement?.toggleAttribute('data-hover', on)
    const hoverOn = setHover(true)
    const hoverOff = setHover(false)
    card?.addEventListener('pointerenter', hoverOn)
    card?.addEventListener('pointerleave', hoverOff)
    // The live frame sits above the card's link so real hover effects run
    // (eyes, particles, dock lift). A click inside it still opens the card.
    const openCardFromFrame = (clickEvent) => {
      clickEvent.preventDefault()
      clickEvent.stopPropagation()
      card?.querySelector('.lib-card-link')?.click()
    }
    const bindFrameClick = () => frame.contentDocument?.addEventListener('click', openCardFromFrame, true)
    if (card) {
      frame.addEventListener('load', bindFrameClick)
      bindFrameClick()
    }
    return () => {
      card?.removeEventListener('pointerenter', hoverOn)
      card?.removeEventListener('pointerleave', hoverOff)
      frame.removeEventListener('load', bindFrameClick)
      frame.contentDocument?.removeEventListener('click', openCardFromFrame, true)
      cancelAnimationFrame(pollRequest)
      frame.removeEventListener('load', onLoad)
      boxObserver.disconnect()
      contentObserver?.disconnect()
      cancelAnimationFrame(frameRequest)
      clearTimeout(settleTimer)
      if (well) {
        well.style.height = ''
      }
    }
  }, [src, dark, darkPage, example.width, example.page, bare])

  return (
    <div
      ref={boxReference}
      className={`absolute inset-0 overflow-hidden ${bare ? '' : 'z-[2]'} ${cropped ? '[mask-image:linear-gradient(to_bottom,#000_calc(100%-56px),transparent_calc(100%-4px))]' : ''}`}
    >
      {near && thumbnail && (!ready || !src) && (
        <img
          src={thumbnail}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 size-full ${bare ? 'object-contain' : 'object-contain object-top p-[12%]'}`}
        />
      )}
      {src && (
        // The lift wrapper raises the component 2px while its card is hovered.
        <div className={`lib-preview-lift absolute inset-0 ${bare ? '' : 'z-[2]'}`}>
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
        </div>
      )}
    </div>
  )
}
