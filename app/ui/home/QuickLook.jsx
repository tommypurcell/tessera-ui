'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import LivePreview from '../LivePreview'
import { screenBox, screenMask } from '../IosPhone'

// Quick look: click a hero tile and the component opens large in a modal,
// with its name, what it is, the install command and a link to its page.
// Esc, the backdrop or the close button dismiss it. The page stays put.
export default function QuickLook({ tile, onClose }) {
  const closeReference = useRef(null)
  const [copied, setCopied] = useState(false)
  const phone = tile?.kind === 'ios'
  const href = tile ? (phone ? `/ios/${tile.slug}` : `/components/${tile.category}/${tile.slug}`) : '#'
  const install = tile && !phone ? `npx tessera-ui@latest add ${tile.category}-${tile.slug}` : ''

  useEffect(() => {
    if (!tile) {
      return undefined
    }
    const previous = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    closeReference.current?.focus()
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [tile, onClose])

  if (!tile) {
    return null
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(install)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return createPortal(
    <div className="quick" role="presentation" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className={`quick-panel ${phone ? 'quick-panel-phone' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-title"
      >
        <header className="quick-head">
          <div className="quick-heading">
            <h2 id="quick-title" className="quick-title">
              {tile.title}
            </h2>
            {phone ? (
              <span className="quick-tag quick-tag-swift">SwiftUI</span>
            ) : tile.pro ? (
              <span className="quick-tag quick-tag-pro">Pro</span>
            ) : null}
          </div>
          <button ref={closeReference} type="button" className="quick-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="quick-stage">
          {phone ? (
            <div className="quick-phone">
              <span className="quick-phone-screen" style={{ ...screenBox, ...screenMask }}>
                <video
                  src={tile.preview.video}
                  poster={tile.preview.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                />
              </span>
              <img src={tile.preview.frame} alt="" className="quick-phone-frame" draggable="false" />
            </div>
          ) : (
            <div className="quick-preview">
              <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
            </div>
          )}
        </div>

        <footer className="quick-foot">
          <p className="quick-desc">{phone ? `SwiftUI ${tile.type ?? 'piece'}, recorded in the iOS Simulator.` : tile.description}</p>
          <div className="quick-actions">
            {!phone && (
              <button type="button" className="quick-button" onClick={copy} data-copied={copied || undefined}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  {copied ? (
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <>
                      <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" />
                      <path d="M10.5 5.5V3.9A1.4 1.4 0 0 0 9.1 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v5.2a1.4 1.4 0 0 0 1.4 1.4h1.6" strokeLinecap="round" />
                    </>
                  )}
                </svg>
                {copied ? 'Copied' : 'Copy install'}
              </button>
            )}
            <Link href={href} className="quick-button quick-button-primary">
              {phone ? 'Open SwiftUI page' : 'Open component page'}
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
