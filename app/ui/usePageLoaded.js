'use client'

import { useEffect, useState } from 'react'

// True once the page has finished loading (the window load event) and the
// browser has had a moment to paint. Live example iframes wait for it: an
// iframe mounted earlier holds the load event back, so on a phone the page
// kept "loading" for seconds while showpieces fetched three.js and fonts.
// Their stored screenshots show until then.
export default function usePageLoaded() {
  const [isPageLoaded, setIsPageLoaded] = useState(false)

  useEffect(() => {
    let idleCallbackId = 0
    let timeoutId = 0
    const markLoaded = () => {
      if ('requestIdleCallback' in window) {
        idleCallbackId = window.requestIdleCallback(() => setIsPageLoaded(true), { timeout: 1500 })
      } else {
        timeoutId = window.setTimeout(() => setIsPageLoaded(true), 200)
      }
    }
    if (document.readyState === 'complete') {
      markLoaded()
    } else {
      window.addEventListener('load', markLoaded, { once: true })
    }
    return () => {
      window.removeEventListener('load', markLoaded)
      if (idleCallbackId) {
        window.cancelIdleCallback(idleCallbackId)
      }
      window.clearTimeout(timeoutId)
    }
  }, [])

  return isPageLoaded
}
