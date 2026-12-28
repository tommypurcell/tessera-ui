'use client'

import { useEffect, useRef, useState } from 'react'

// Our iPhone 17 Pro bezel (from the SwiftUI-Styles Figma mockup) over a real
// Simulator recording. The frame PNG is 667x1402 with the screen at 20,21
// 626x1360; the video is clipped to the exact screen shape with a mask.
export const screenBox = {
  left: `${(20 / 667) * 100}%`,
  top: `${(21 / 1402) * 100}%`,
  width: `${(626 / 667) * 100}%`,
  height: `${(1360 / 1402) * 100}%`,
}

// Card-size copy of a recording: /ios/x.mp4 -> /ios/card/x.mp4 (same for the poster).
const toCard = (url) => url.replace(/^\/ios\/([^/]+)$/, '/ios/card/$1')
export function cardMedia(preview) {
  return { video: toCard(preview.video), poster: toCard(preview.poster) }
}

export const screenMask = {
  WebkitMaskImage: 'url(/ios/frame/screen-mask.png)',
  maskImage: 'url(/ios/frame/screen-mask.png)',
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
}

// Plays while on screen and pauses when scrolled away. With Reduce Motion it
// shows the poster and plays only while hovered or focused. Off-screen phones
// cost nothing: the poster loads within 600px of the viewport and the video
// only once the phone is on screen. Grid phones play the 300px-wide copies in
// public/ios/card/ (a third of the bytes); `full` (the piece's own page) plays
// the original recording.
export default function IosPhone({ piece, className = '', eager = false, full = false }) {
  const videoRef = useRef(null)
  const [near, setNear] = useState(eager)
  const [useOriginal, setUseOriginal] = useState(full)
  const media = useOriginal ? piece.preview : cardMedia(piece.preview)

  useEffect(() => {
    const video = videoRef.current
    if (near || !video) {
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
    observer.observe(video)
    return () => observer.disconnect()
  }, [near])

  useEffect(() => {
    const video = videoRef.current
    if (!video) {
      return undefined
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const play = () => video.play().catch(() => {})
    if (reduceMotion) {
      const host = video.closest('[data-ios-hover]') ?? video
      const stop = () => {
        video.pause()
        video.currentTime = 0
      }
      host.addEventListener('pointerenter', play)
      host.addEventListener('pointerleave', stop)
      host.addEventListener('focusin', play)
      host.addEventListener('focusout', stop)
      return () => {
        host.removeEventListener('pointerenter', play)
        host.removeEventListener('pointerleave', stop)
        host.removeEventListener('focusin', play)
        host.removeEventListener('focusout', stop)
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (video.preload === 'none') {
            video.preload = 'auto'
          }
          play()
        } else {
          video.pause()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  // No bezel: the video shows its own device (a drawn mockup), so it plays as is, fitted to the box.
  if (!piece.preview.frame) {
    return (
      <div className={`relative w-full ${className}`}>
        <video
          ref={videoRef}
          className="absolute inset-0 m-auto max-h-full max-w-full rounded-2xl object-contain"
          style={{ aspectRatio: `${piece.preview.width} / ${piece.preview.height}` }}
          src={media.video}
          poster={near ? media.poster : undefined}
          onError={() => setUseOriginal(true)}
          muted
          loop
          playsInline
          preload={eager ? 'auto' : 'none'}
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>
    )
  }

  return (
    <div className={`relative aspect-[667/1402] ${className}`}>
      <div className="absolute overflow-hidden bg-black" style={{ ...screenBox, ...screenMask }}>
        <video
          ref={videoRef}
          className="size-full object-cover"
          src={media.video}
          poster={near ? media.poster : undefined}
          onError={() => setUseOriginal(true)}
          muted
          loop
          playsInline
          preload={eager ? 'auto' : 'none'}
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>
      <img
        src={piece.preview.frame}
        alt=""
        draggable="false"
        className="pointer-events-none absolute inset-0 size-full select-none"
      />
    </div>
  )
}
