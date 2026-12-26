// Vercel Function: POST https://<fulfillment project>/api/stripe-webhook
// Web-standard handler, so the raw body reaches the signature check untouched.
import { handleWebhook } from '../lib/fulfill.js'

export async function POST(request) {
  const rawBody = await request.text()
  const result = await handleWebhook(rawBody, request.headers.get('stripe-signature'))
  return new Response(result.body, { status: result.status })
}
