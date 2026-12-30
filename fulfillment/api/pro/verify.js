// Vercel Function: GET https://<fulfillment project>/api/pro/verify  (Authorization: Bearer <token>)
import { handleVerifyRequest } from '../../lib/pro-token.js'
import { preflight, respondSafely } from '../../lib/respond.js'

export async function GET(request) {
  return respondSafely(() => handleVerifyRequest(request.headers.get('authorization')))
}

export const OPTIONS = preflight
