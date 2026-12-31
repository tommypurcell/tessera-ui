// The Pro waitlist: one email address in, one contact added to a Resend audience.
// RESEND_API_KEY and RESEND_AUDIENCE_ID are set on the fulfillment project.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function json(status, body) {
  return { status, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json; charset=utf-8' } }
}

export async function handleWaitlistRequest(payload, env = process.env, fetchImplementation = fetch) {
  const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : ''
  if (!EMAIL.test(email) || email.length > 254) {
    return json(400, { error: 'That does not look like an email address.' })
  }
  if (!env.RESEND_API_KEY || !env.RESEND_AUDIENCE_ID) {
    return json(503, { error: 'The waitlist is not set up yet.' })
  }
  const response = await fetchImplementation(`https://api.resend.com/audiences/${env.RESEND_AUDIENCE_ID}/contacts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, unsubscribed: false }),
  })
  if (!response.ok) {
    console.log(`waitlist: Resend answered ${response.status}`)
    return json(502, { error: 'Could not save that just now. Try again in a minute.' })
  }
  return json(200, { ok: true })
}
