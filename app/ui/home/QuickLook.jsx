'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { proSourceLocked } from '../../../src/lib/pricing'
import { hasProAccess } from '../../../src/lib/pro-access'
import { rememberCheckoutSource, trackCopy, trackProGate, trackQuickLook } from '../../../src/lib/track'
import { screenBox, screenMask } from '../IosPhone'

// Quick look: a component (live) or a SwiftUI piece (its recording in the
// iPhone frame) opened large in a modal, with its name, one line about it,
// a copy button and a link to its page. Esc, the backdrop or the close button
// dismiss it; the arrows in the header (and ← →) step through the hero tiles.
//
// Opening it from anywhere on the homepage:
//
//   window.dispatchEvent(new CustomEvent('tessera:quicklook', {
//     detail: { kind: 'web' | 'ios', slug, category?, from? },
//   }))
//
// `from` names the opener for analytics ("hero" for the tile row); cards
// leave it out and count as "library".
//
// Pro pieces: for a visitor without Pro, Copy and Open go to /pricing
// instead. Every step is an analytics event; the list is in src/lib/track.js.
//
// `slug` is the component or SwiftUI piece slug. Web pieces are looked up by
// `category/slug` when `category` is given, else by slug alone (the first
// piece the homepage lists with that slug). Only pieces in `items` (every
// hero tile, every homepage tab card, every SwiftUI piece) open; anything
// else is ignored, so the caller should keep its link working as a fallback.
export const QUICK_LOOK_EVENT = 'tessera:quicklook'

// Panel geometry (px). The stage sits between a 56px header and footer and
// is clamped so the panel always fits the viewport with OVERLAY_GAP around it.
const OVERLAY_GAP = 24
const OVERLAY_GAP_PHONE = 12
const STAGE_PAD = 24
const PANEL_MAX = 1080
const PANEL_MIN = 560
const PHONE_PANEL = 720
// Unknown layout width: lay the example out at this width and measure it.
const DEFAULT_LAYOUT = 760
const PAGE_LAYOUT = 1280
// A component a bit too tall for the stage is shrunk to fit, down to this
// share of its width-fit scale; a taller one keeps its scale and scrolls.
const MIN_HEIGHT_FIT = 0.72
const SETTLE_MS = 1500

const STYLE =
  'html,body{background:transparent!important;overflow:hidden!important;overscroll-behavior:none}' +
  'body{padding:0!important;margin:0!important;max-width:none!important;min-height:0!important;height:auto!important}'

// The stored screenshots (public/screenshots) are the component's bounding
// box plus 48px a side, taken on a 1200px page, at least 600 x 400 and at
// most 1200 x 800. So a shot between 600 and 1200 wide gives the component's
// own width exactly; a 600px shot means "narrower than 504", found by laying
// the example out at the full page width; a 1200px one is a fluid or
// full-page example, laid out at its preview width.
const SHOT_MARGIN = 96
function layoutFor(item) {
  const shot = item.shot
  if (shot && shot.width > 600 && shot.width < 1200) {
    return { layoutWidth: shot.width - SHOT_MARGIN, estimate: shot.width - SHOT_MARGIN }
  }
  if (shot && shot.width <= 600) {
    return { layoutWidth: 1200 - SHOT_MARGIN, estimate: shot.width - SHOT_MARGIN }
  }
  const width = item.naturalWidth ?? DEFAULT_LAYOUT
  return { layoutWidth: width, estimate: width, fluid: true }
}

const firstSentence = (text = '') => {
  const match = text.match(/^.*?[.!?](?=\s|$)/)
  return (match ? match[0] : text).trim()
}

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
  return left === Infinity ? null : { left, top, width: right - left, height: bottom - top }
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

const editable = (target) =>
  target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"]')

function Icon({ d, ...rest }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...rest}>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CopyIcon({ done }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {done ? (
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <>
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" />
          <path d="M10.5 5.5V3.9A1.4 1.4 0 0 0 9.1 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v5.2a1.4 1.4 0 0 0 1.4 1.4h1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

// The live example, sized to the component: laid out at its own width,
// measured, scaled to fit the panel (never above 1, so its type is never
// larger than on the page), and the stage takes the component's height.
// Until the example is measured, its screenshot stands in at about the same
// scale, then the two crossfade.
function LiveStage({ item, availableWidth, maxStageHeight, onClose, onStep, onSize }) {
  const dark = useIsDark()
  const stageReference = useRef(null)
  const frameReference = useRef(null)
  const [ready, setReady] = useState(false)
  const [layout, setLayout] = useState(null)
  const page = dark === null ? null : dark ? (item.example.dark ?? item.example.light) : item.example.light
  const src = page ? `${page}?autoplay=1` : null
  const thumbnail = dark ? (item.thumbnails?.dark ?? item.thumbnails?.light) : (item.thumbnails?.light ?? item.thumbnails?.dark)
  const plan = layoutFor(item)
  // On a narrow screen a wide component is laid out narrower (down to 400px)
  // rather than shrunk to an unreadable scale.
  const layoutWidth =
    plan.estimate > availableWidth && !plan.fluid ? Math.max(availableWidth, 400) : plan.layoutWidth
  // The screenshot at the scale the live example will most likely get.
  const shot = item.shot
  const poster = shot
    ? (() => {
        const content = Math.max(1, Math.min(layoutWidth, shot.width - SHOT_MARGIN))
        const scale = Math.min(1, availableWidth / content)
        return { scale, width: shot.width * scale, height: (shot.height - SHOT_MARGIN) * scale + STAGE_PAD * 2 }
      })()
    : null
  const posterHeight = poster?.height
  useEffect(() => {
    if (!ready && posterHeight) {
      onSize(Math.min(maxStageHeight, posterHeight))
    }
  }, [ready, posterHeight, maxStageHeight, onSize])

  useEffect(() => {
    setReady(false)
    setLayout(null)
  }, [src])

  useEffect(() => {
    const frame = frameReference.current
    const stage = stageReference.current
    if (!src || !frame || !stage) {
      return undefined
    }
    let observer
    let settleTimer = 0
    let request = 0
    let settled = false
    let lockedScale = 0
    let tallest = 0
    let width = layoutWidth
    let pageMode = false

    const fit = () => {
      const doc = frame.contentDocument
      if (!doc?.body) {
        return
      }
      if (!doc.getElementById('quick-look-style')) {
        const style = doc.createElement('style')
        style.id = 'quick-look-style'
        style.textContent = `:root{color-scheme:${dark ? 'dark' : 'normal'}!important}${STYLE}`
        doc.head.append(style)
        doc.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') {
            onClose()
          } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !editable(event.target)) {
            onStep(event.key === 'ArrowLeft' ? -1 : 1)
          }
        })
        // The frame never scrolls: hand the wheel to the stage.
        doc.addEventListener(
          'wheel',
          (event) => {
            event.preventDefault()
            stage.scrollBy({ top: event.deltaY, behavior: 'instant' })
          },
          { passive: false },
        )
      }
      frame.style.width = `${width}px`
      const content = contentBox(doc)
      if (!content) {
        return
      }
      tallest = settled ? Math.max(tallest, content.height) : content.height
      const innerHeight = maxStageHeight - STAGE_PAD * 2
      let scale = Math.min(1, availableWidth / content.width)
      if (plan.fluid && !item.naturalWidth && !pageMode && tallest * scale > innerHeight * 2.5) {
        // A whole page, not a component: show it at desktop width and let
        // the stage scroll.
        pageMode = true
        width = PAGE_LAYOUT
        frame.style.width = `${width}px`
        request = requestAnimationFrame(fit)
        return
      }
      if (lockedScale) {
        scale = lockedScale
      } else {
        const heightScale = innerHeight / tallest
        if (heightScale < scale && heightScale >= scale * MIN_HEIGHT_FIT) {
          scale = heightScale
        }
      }
      if (settled) {
        lockedScale = scale
      }
      const height = tallest * scale + STAGE_PAD * 2
      const visibleWidth = content.width * scale
      const x = (stage.clientWidth - visibleWidth) / 2 - content.left * scale
      const y = STAGE_PAD - content.top * scale
      frame.style.height = `${Math.max(content.top + tallest, (Math.min(height, maxStageHeight) - y) / scale)}px`
      frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
      setLayout({ height, scale, contentHeight: tallest })
      // A component narrower than the room narrows the panel to fit it.
      onSize(Math.min(maxStageHeight, height), scale === 1 ? visibleWidth : null)
      setReady(true)
    }
    const schedule = () => {
      cancelAnimationFrame(request)
      request = requestAnimationFrame(fit)
    }
    const onLoad = () => {
      schedule()
      const body = frame.contentDocument?.body
      if (body && 'ResizeObserver' in window) {
        observer?.disconnect()
        observer = new ResizeObserver(schedule)
        observer.observe(body)
        clearTimeout(settleTimer)
        settleTimer = setTimeout(() => {
          settled = true
          schedule()
        }, SETTLE_MS)
      }
    }
    // Start as soon as the DOM and styles are in, without waiting for fonts.
    let poll = 0
    const check = () => {
      const doc = frame.contentDocument
      if (doc && doc.URL !== 'about:blank' && doc.readyState !== 'loading' && doc.body?.childElementCount) {
        onLoad()
        return
      }
      poll = requestAnimationFrame(check)
    }
    poll = requestAnimationFrame(check)
    frame.addEventListener('load', onLoad)
    return () => {
      cancelAnimationFrame(poll)
      cancelAnimationFrame(request)
      clearTimeout(settleTimer)
      observer?.disconnect()
      frame.removeEventListener('load', onLoad)
    }
    // Refit only when the example, theme or room changes.
  }, [src, dark, availableWidth, maxStageHeight, layoutWidth])

  return (
    <div ref={stageReference} className="quick-live" data-scroll={layout && layout.height > maxStageHeight ? '' : undefined}>
      {layout && <div aria-hidden="true" style={{ height: layout.height }} />}
      {thumbnail && (
        <img
          key={thumbnail}
          src={thumbnail}
          alt=""
          className="quick-poster"
          data-hidden={ready || undefined}
          style={
            poster
              ? {
                  width: poster.width,
                  // Top-anchored like the live example: the shot's component
                  // starts its page margin (48px, or more when the shot was
                  // padded up to its 400px minimum) below the image top.
                  top:
                    STAGE_PAD -
                    Math.max(SHOT_MARGIN / 2, layout ? (shot.height - layout.contentHeight) / 2 : SHOT_MARGIN / 2) *
                      poster.scale,
                }
              : { top: 0, width: '100%', height: '100%', objectFit: 'contain' }
          }
        />
      )}
      {src && (
        <iframe
          ref={frameReference}
          key={src}
          src={src}
          title={`${item.title} preview`}
          scrolling="no"
          className="quick-frame"
          data-ready={ready || undefined}
          style={{ width: layoutWidth }}
        />
      )}
    </div>
  )
}

// A SwiftUI piece: the recording in the iPhone frame, as tall as the stage
// allows (at most 70% of the viewport), never cut off.
function PhoneStage({ item }) {
  const [reduced, setReduced] = useState(false)
  useEffect(() => setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches), [])
  // No bezel: the video shows its own device mockup.
  if (!item.preview.frame) {
    return (
      <div className="quick-device">
        {reduced ? (
          <img src={item.preview.poster} alt="" draggable="false" />
        ) : (
          <video key={item.preview.video} src={item.preview.video} poster={item.preview.poster} autoPlay muted loop playsInline preload="auto" />
        )}
      </div>
    )
  }
  return (
    <div className="quick-phone">
      <span className="quick-phone-screen" style={{ ...screenBox, ...screenMask }}>
        <img src={item.preview.poster} alt="" draggable="false" />
        {!reduced && (
          <video
            key={item.preview.video}
            src={item.preview.video}
            poster={item.preview.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
        )}
      </span>
      <img src={item.preview.frame} alt="" className="quick-phone-frame" draggable="false" />
    </div>
  )
}

// "application/agent-swarm" or "ios/koi": the id every analytics event uses.
const componentIdFor = (item) => (item.kind === 'ios' ? `ios/${item.slug}` : `${item.category}/${item.slug}`)

function useCopy() {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(await text)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }
  return [copied, copy, () => setCopied(false)]
}

export default function QuickLook({ items, order = [], onOpenChange }) {
  const router = useRouter()
  const [current, setCurrent] = useState(null)
  const [viewport, setViewport] = useState(null)
  const [stageHeight, setStageHeight] = useState(null)
  const [contentWidth, setContentWidth] = useState(null)
  const panelReference = useRef(null)
  const headReference = useRef(null)
  const footReference = useRef(null)
  const previousFocus = useRef(null)
  const swiftCache = useRef(new Map())
  const [chrome, setChrome] = useState(112)
  const [copied, copy, resetCopied] = useCopy()

  const resolve = useCallback(
    (detail) => {
      if (!detail?.slug) {
        return null
      }
      if (detail.kind === 'ios') {
        return items.ios[detail.slug] ?? null
      }
      return (detail.category && items.web[`${detail.category}/${detail.slug}`]) || items.web[detail.slug] || null
    },
    [items],
  )
  const item = current && resolve(current)
  const index = item ? order.findIndex((entry) => entry.kind === item.kind && entry.slug === item.slug) : -1

  const close = useCallback(() => setCurrent(null), [])
  const step = useCallback(
    (direction) => {
      if (index === -1 || order.length < 2) {
        return
      }
      setCurrent(order[(index + direction + order.length) % order.length])
    },
    [index, order],
  )
  const stepReference = useRef(step)
  stepReference.current = step
  const onStep = useCallback((direction) => stepReference.current(direction), [])

  // Open on the page-wide event.
  useEffect(() => {
    const onOpen = (event) => {
      const openedItem = resolve(event.detail)
      if (openedItem) {
        setCurrent(event.detail)
        trackQuickLook(componentIdFor(openedItem), event.detail.from ?? 'library')
      }
    }
    window.addEventListener(QUICK_LOOK_EVENT, onOpen)
    return () => window.removeEventListener(QUICK_LOOK_EVENT, onOpen)
  }, [resolve])

  const open = Boolean(item)
  useEffect(() => {
    onOpenChange?.(open)
  }, [open, onOpenChange])

  // Lock the page, track the viewport, keep focus inside, restore it after.
  useEffect(() => {
    if (!open) {
      return undefined
    }
    previousFocus.current = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const measure = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    measure()
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      document.body.style.overflow = overflow
      previousFocus.current?.focus?.({ preventScroll: true })
    }
  }, [open])

  // Focus the panel itself (not the close button), so no ring shows until
  // someone uses the keyboard.
  const shown = open && viewport !== null
  useEffect(() => {
    if (shown) {
      panelReference.current?.focus({ preventScroll: true })
    }
  }, [shown])

  useEffect(() => {
    if (!open) {
      return undefined
    }
    const onKey = (event) => {
      if (event.key === 'Escape') {
        close()
      } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !editable(event.target)) {
        event.preventDefault()
        step(event.key === 'ArrowLeft' ? -1 : 1)
      } else if (event.key === 'Tab') {
        const panel = panelReference.current
        const focusable = [...panel.querySelectorAll('a[href], button:not([disabled])')]
        if (focusable.length === 0) {
          return
        }
        const first = focusable[0]
        const last = focusable.at(-1)
        if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close, step])

  // New piece: forget the old size and copied state; fetch the Swift early so
  // "Copy Swift" can write it straight away.
  const key = item ? `${item.kind}/${item.category ?? ''}/${item.slug}` : null
  useEffect(() => {
    setStageHeight(null)
    setContentWidth(null)
    resetCopied()
    // Pro Swift has no /swift file once Pro is on sale (proSourceLocked).
    const isSwiftWithheld = item?.pro && proSourceLocked
    if (item?.kind === 'ios' && !isSwiftWithheld && !swiftCache.current.has(item.slug)) {
      const request = fetch(`/swift/${item.slug}.swift`).then((response) => {
        if (!response.ok) {
          throw new Error(String(response.status))
        }
        return response.text()
      })
      request.catch(() => swiftCache.current.delete(item.slug))
      swiftCache.current.set(item.slug, request)
    }
  }, [key])

  useLayoutEffect(() => {
    if (open) {
      setChrome((headReference.current?.offsetHeight ?? 56) + (footReference.current?.offsetHeight ?? 56) + 2)
    }
  }, [open, key, viewport])

  const onSize = useCallback((height, width) => {
    setStageHeight(Math.round(height))
    if (width) {
      setContentWidth((previous) => (previous && Math.abs(previous - width) < 2 ? previous : Math.ceil(width)))
    }
  }, [])

  if (!item || !viewport) {
    return null
  }

  const phone = item.kind === 'ios'
  const narrow = viewport.width <= 640
  const gap = narrow ? OVERLAY_GAP_PHONE : OVERLAY_GAP
  const roomWidth = viewport.width - gap * 2
  const maxStageHeight = Math.max(200, viewport.height - gap * 2 - chrome)
  // Panel width: the component's own width plus 48px, between 640 and 1080;
  // the phone gets one fixed width.
  const naturalWidth = contentWidth ?? (phone ? 0 : layoutFor(item).estimate)
  const panelWidth = Math.min(roomWidth, phone ? PHONE_PANEL : Math.max(PANEL_MIN, Math.min(PANEL_MAX, naturalWidth + 48)))
  // At full width the preview fills 92% of the panel; a narrower panel is
  // already the component's width plus 24px a side.
  const availableWidth = Math.round(panelWidth >= PANEL_MAX ? panelWidth * 0.92 : panelWidth - STAGE_PAD * 2)
  const href = phone ? `/ios/${item.slug}` : `/components/${item.category}/${item.slug}`
  const install = phone ? null : `npx tessera-ui@latest add ${item.category}-${item.slug}`
  const description = firstSentence(item.description)
  const stepper = index !== -1 && order.length > 1

  const component = componentIdFor(item)
  // A Pro piece without Pro: send them to the plans, remembering the piece
  // so the Purchase event after checkout can name it.
  const isProLocked = item.pro && !hasProAccess()
  const sendToPricing = (trigger) => {
    trackProGate(component, trigger)
    rememberCheckoutSource(component)
    close()
    router.push('/pricing')
  }
  const copyAction = () => {
    if (isProLocked) {
      sendToPricing('copy')
      return
    }
    // A Pro buyer, with the source withheld from the site: its page says where it is.
    if (item.pro && proSourceLocked) {
      close()
      router.push(href)
      return
    }
    trackCopy(phone ? 'swift' : 'command', component)
    if (phone) {
      const cached = swiftCache.current.get(item.slug)
      copy(cached ?? fetch(`/swift/${item.slug}.swift`).then((response) => response.text()))
    } else {
      copy(install)
    }
  }

  return createPortal(
    <div className="quick" role="presentation" onPointerDown={(event) => event.target === event.currentTarget && close()}>
      <div
        ref={panelReference}
        className={`quick-panel ${phone ? 'quick-panel-phone' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-title"
        aria-describedby="quick-desc"
        tabIndex={-1}
        style={{ width: panelWidth }}
      >
        <header ref={headReference} className="quick-head">
          <div className="quick-heading">
            <h2 id="quick-title" className="quick-title">
              {item.title}
            </h2>
            {phone ? (
              <span className="quick-tag quick-tag-swift">SwiftUI</span>
            ) : item.pro ? (
              <span className="quick-tag quick-tag-pro">Pro</span>
            ) : null}
          </div>
          <div className="quick-tools">
            {stepper && (
              <>
                <button type="button" className="quick-icon" onClick={() => step(-1)} aria-label="Previous" title="Previous (←)">
                  <Icon d="M10 3.5 5.5 8l4.5 4.5" />
                </button>
                <button type="button" className="quick-icon" onClick={() => step(1)} aria-label="Next" title="Next (→)">
                  <Icon d="M6 3.5 10.5 8 6 12.5" />
                </button>
                <span className="quick-tools-sep" aria-hidden="true" />
              </>
            )}
            <button type="button" className="quick-icon" onClick={close} aria-label="Close" title="Close (Esc)">
              <Icon d="M4 4l8 8M12 4l-8 8" />
            </button>
          </div>
        </header>

        <div className="quick-stage" style={phone ? undefined : { height: stageHeight ?? Math.min(maxStageHeight, 360) }}>
          {phone ? (
            <PhoneStage item={item} />
          ) : (
            <LiveStage
              key={key}
              item={item}
              availableWidth={availableWidth}
              maxStageHeight={maxStageHeight}
              onClose={close}
              onStep={onStep}
              onSize={onSize}
            />
          )}
        </div>

        <footer ref={footReference} className="quick-foot">
          <div className="quick-about">
            <p id="quick-desc" className="quick-desc" title={item.description}>
              {description}
            </p>
            {phone && (
              <p className="quick-meta">
                {item.typeLabel} · iOS {item.minIOS}+
              </p>
            )}
          </div>
          <div className="quick-actions">
            <button type="button" className="quick-button" onClick={copyAction} data-copied={copied || undefined}>
              <CopyIcon done={copied} />
              <span aria-live="polite">{copied ? 'Copied' : phone ? 'Copy Swift' : 'Copy install'}</span>
            </button>
            <Link
              href={isProLocked ? '/pricing' : href}
              className="quick-button quick-button-primary"
              onClick={(clickEvent) => {
                if (isProLocked) {
                  clickEvent.preventDefault()
                  sendToPricing('open')
                }
              }}
            >
              {phone ? 'Open SwiftUI page' : 'Open page'}
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
