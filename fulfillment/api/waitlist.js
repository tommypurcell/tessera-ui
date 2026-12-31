// Vercel Function: POST https://<fulfillment project>/api/waitlist  { "email": "...", "from": "/pricing" }
// Adds the address to the "Tessera Pro waitlist" audience in Resend. Nothing is emailed here.
import { preflight, respondSafely } from '../lib/respond.js'
import { handleWaitlistRequest } from '../lib/waitlist.js'

export async function POST(request) {
  return respondSafely(async () => handleWaitlistRequest(await request.json().catch(() => null)))
}

export const OPTIONS = preflight
