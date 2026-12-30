// Vercel Function: GET https://<fulfillment project>/api/pro/file?path=registry/...  (Authorization: Bearer <token>)
import { handleFileRequest } from '../../lib/pro-token.js'
import { preflight, respondSafely } from '../../lib/respond.js'

export async function GET(request) {
  return respondSafely(() =>
    handleFileRequest(new URL(request.url).searchParams.get('path'), request.headers.get('authorization')),
  )
}

export const OPTIONS = preflight
