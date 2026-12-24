'use client'

import { useEffect, useRef } from 'react'

// Our iPhone 17 Pro bezel (from the SwiftUI-Styles Figma mockup) over a real
// Simulator recording. The frame PNG is 667x1402 with the screen at 20,21
// 626x1360; the video is clipped to the exact screen shape with a mask.
export const screenBox = {
  left: `${(20 / 667) * 100}%`,
  top: `${(21 / 1402) * 100}%`,
  width: `${(626 / 667) * 100}%`,
  height: `${(1360 / 1402) * 100}%`,
}

export const screenMask = {
  WebkitMaskImage: 'url(/ios/frame/screen-mask.png)',
  maskImage: 'url(/ios/frame/screen-mask.png)',
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
}

// Plays while on screen and pauses when scrolled away. With Reduce Motion it
// shows the poster and plays only while hovered or focused.
export default function IosPhone({ piece, className = '', eager = false }) {
  const videoRef = useRef(null)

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
      { rootMargin: '200px 0px' },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={`relative aspect-[667/1402] ${className}`}>
      <div className="absolute overflow-hidden bg-black" style={{ ...screenBox, ...screenMask }}>
        <video
          ref={videoRef}
          className="size-full object-cover"
          src={piece.preview.video}
          poster={piece.preview.poster}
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
