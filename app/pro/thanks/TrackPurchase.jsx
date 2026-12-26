'use client'

import { useEffect } from 'react'

import { grantProAccess } from '../../../src/lib/pro-access'
import { takeCheckoutSource, trackPurchase } from '../../../src/lib/track'

// Marks this browser as Pro (see src/lib/pro-access.js) and sends the
// funnel's last event, Purchase, once per checkout. The payment
// links return here as /pro/thanks/?plan=<yearly|lifetime>&session_id=<id>
// (see docs/pro-funnel.md); the session id stops a reload from counting the
// same sale twice. Renders nothing.
const COUNTED_SESSIONS_KEY = 'tessera-ui:counted-checkouts'

export default function TrackPurchase() {
  useEffect(() => {
    grantProAccess()
    const searchParameters = new URLSearchParams(window.location.search)
    const plan = searchParameters.get('plan') || 'unknown'
    const sessionId = searchParameters.get('session_id')
    if (sessionId) {
      try {
        const countedSessionIds = JSON.parse(localStorage.getItem(COUNTED_SESSIONS_KEY) || '[]')
        if (countedSessionIds.includes(sessionId)) {
          return
        }
        localStorage.setItem(COUNTED_SESSIONS_KEY, JSON.stringify([...countedSessionIds, sessionId].slice(-20)))
      } catch {
        // Storage blocked: count it; a reload may count it again.
      }
    }
    trackPurchase(plan, takeCheckoutSource())
  }, [])
  return null
}
