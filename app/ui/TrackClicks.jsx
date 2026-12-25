'use client'

import { useEffect } from 'react'

import { trackProClick } from '../../src/lib/track'

// Counts clicks on every link to /pro or /pricing, wherever it sits, so a new
// Pro button is tracked without wiring it up. Renders nothing.
export default function TrackClicks() {
  useEffect(() => {
    function onClick(event) {
      const link = event.target.closest?.('a[href]')
      const path = link?.getAttribute('href').replace(/\/$/, '')
      if (path === '/pro' || path === '/pricing') {
        trackProClick(path)
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}
