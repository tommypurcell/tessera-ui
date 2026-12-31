// Turns a { status, body, headers } result into a Response any site may read.
// Safe to open to every origin: each route needs a secret (a session id or a Pro token),
// except the waitlist, which only ever adds one email address.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

export function respond(result) {
  return new Response(result.body, { status: result.status, headers: { ...result.headers, ...CORS_HEADERS } })
}

export function preflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

// Unexpected failures (Stripe or GitHub down) become a plain 500 instead of a stack trace.
export async function respondSafely(work) {
  try {
    return respond(await work())
  } catch (error) {
    console.log(`pro route error: ${error.message}`)
    return respond({
      status: 500,
      body: JSON.stringify({ error: 'Something went wrong on our side. Try again in a minute.' }),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}
