// Vercel Function: GET https://<fulfillment project>/api/pro/token?session_id=cs_...
import { handleTokenRequest } from '../../lib/pro-token.js'
import { preflight, respondSafely } from '../../lib/respond.js'

export async function GET(request) {
  return respondSafely(() => handleTokenRequest(new URL(request.url).searchParams.get('session_id')))
}

export const OPTIONS = preflight
