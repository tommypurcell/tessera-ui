'use client'

import { useState } from 'react'

import { PRO_API_URL } from '../../src/lib/pricing'

// One email field: "tell me when Pro opens". Shown only while Pro is in preview. The address
// goes to the Pro server (fulfillment/api/waitlist.js), which adds it to the waitlist.
export default function ProWaitlist({ className = '' }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ status: 'idle' })

  async function joinWaitlist(event) {
    event.preventDefault()
    setState({ status: 'sending' })
    try {
      const response = await fetch(`${PRO_API_URL}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, from: window.location.pathname }),
      })
      const body = await response.json().catch(() => ({}))
      setState(response.ok ? { status: 'done' } : { status: 'failed', reason: body.error })
    } catch {
      setState({ status: 'failed', reason: 'Could not reach the server. Try again in a minute.' })
    }
  }

  if (state.status === 'done') {
    return (
      <p className={`pr-waitlist-done ${className}`} role="status">
        You are on the list. One email when Pro opens, nothing else.
      </p>
    )
  }

  return (
    <form className={`pr-waitlist ${className}`} onSubmit={joinWaitlist}>
      <label htmlFor="pro-waitlist-email">Pro is free while in preview. Get one email when it opens.</label>
      <div className="pr-waitlist-row">
        <input
          id="pro-waitlist-email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button type="submit" disabled={state.status === 'sending'}>
          {state.status === 'sending' ? 'Adding…' : 'Tell me'}
        </button>
      </div>
      {state.status === 'failed' && (
        <p className="pr-waitlist-error" role="alert">
          {state.reason || 'Something went wrong. Try again in a minute.'}
        </p>
      )}
    </form>
  )
}
