'use client'

import { useEffect, useState } from 'react'

import { PRO_API_URL } from '../../../src/lib/pricing'

// Shows the buyer their Pro token: the code `npx tessera-ui login` takes to unlock every Pro
// component and SwiftUI piece. Stripe returns here with ?session_id=<id>; the Pro server
// (fulfillment/api/pro/token.js) trades that id for the token. Renders nothing without one.
export default function ProToken() {
  const [state, setState] = useState({ status: 'idle' })
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    const sessionId = new URLSearchParams(window.location.search).get('session_id')
    if (!sessionId) {
      return
    }
    let isCurrent = true
    setState({ status: 'loading' })
    fetch(`${PRO_API_URL}/api/pro/token?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (response) => ({ ok: response.ok, body: await response.json() }))
      .then(({ ok, body }) => {
        if (isCurrent) {
          setState(ok ? { status: 'ready', token: body.token } : { status: 'failed', reason: body.error })
        }
      })
      .catch(() => {
        if (isCurrent) {
          setState({ status: 'failed', reason: 'We could not reach the Pro server.' })
        }
      })
    return () => {
      isCurrent = false
    }
  }, [])

  if (state.status === 'idle') {
    return null
  }
  if (state.status === 'loading') {
    return (
      <section className="pr-token" aria-busy="true">
        <p className="pr-token-label">Getting your Pro token…</p>
      </section>
    )
  }
  if (state.status === 'failed') {
    return (
      <section className="pr-token">
        <p className="pr-token-label">Your Pro token is not ready yet</p>
        <p className="pr-token-help">
          {state.reason} Reload this page in a minute. Keep this link: it is how you get your token.
        </p>
      </section>
    )
  }

  const loginCommand = `npx tessera-ui login ${state.token}`
  async function copyLoginCommand() {
    try {
      await navigator.clipboard.writeText(loginCommand)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // Clipboard blocked: the command is selectable text.
    }
  }

  return (
    <section className="pr-token">
      <p className="pr-token-label">Your Pro token</p>
      <p className="pr-token-help">
        Run this once in your terminal. After that, <code>npx tessera-ui add</code> installs every Pro
        component and SwiftUI piece.
      </p>
      <div className="pr-token-command">
        <code>{loginCommand}</code>
        <button type="button" onClick={copyLoginCommand} aria-live="polite">
          {isCopied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="pr-token-help">
        Bookmark this page: it shows your token again any time. If you ever lose both, run{' '}
        <code>npx tessera-ui login --github</code> with the GitHub account you gave at checkout.
      </p>
    </section>
  )
}
