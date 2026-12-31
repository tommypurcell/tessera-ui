// Local stand-in for the Vercel Functions.
//   STRIPE_WEBHOOK_SECRET=whsec_... node fulfillment/dev-server.mjs     (for `stripe listen --forward-to`)
//   PRO_TOKEN_SECRET=... STRIPE_SECRET_KEY=sk_test_... GITHUB_TOKEN=... PRO_REPO=owner/repo node fulfillment/dev-server.mjs
// The webhook is a dry run unless GITHUB_TOKEN and PRO_REPO are set and FULFILLMENT_DRY_RUN is not 1.
import http from 'node:http'
import { handleWebhook, readConfig } from './lib/fulfill.js'
import { handleFileRequest, handleTokenRequest, handleVerifyRequest } from './lib/pro-token.js'
import { handleWaitlistRequest } from './lib/waitlist.js'

const PORT = Number(process.env.PORT || 4242)
const config = readConfig()

async function route(request) {
  const url = new URL(request.url, `http://localhost:${PORT}`)
  if (request.method === 'POST' && url.pathname === '/api/stripe-webhook') {
    const chunks = []
    for await (const chunk of request) {
      chunks.push(chunk)
    }
    const rawBody = Buffer.concat(chunks).toString('utf8')
    return handleWebhook(rawBody, request.headers['stripe-signature'], config)
  }
  if (request.method === 'GET' && url.pathname === '/api/pro/token') {
    return handleTokenRequest(url.searchParams.get('session_id'))
  }
  if (request.method === 'GET' && url.pathname === '/api/pro/verify') {
    return handleVerifyRequest(request.headers.authorization)
  }
  if (request.method === 'GET' && url.pathname === '/api/pro/file') {
    return handleFileRequest(url.searchParams.get('path'), request.headers.authorization)
  }
  if (request.method === 'POST' && url.pathname === '/api/waitlist') {
    const chunks = []
    for await (const chunk of request) {
      chunks.push(chunk)
    }
    return handleWaitlistRequest(JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null'))
  }
  return { status: 404, body: 'not found' }
}

http
  .createServer(async (request, response) => {
    const result = await route(request).catch((error) => ({ status: 500, body: error.message }))
    response
      .writeHead(result.status, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*', ...result.headers })
      .end(result.body)
  })
  .listen(PORT, () => {
    console.log(`fulfillment on http://localhost:${PORT} (webhook ${config.dryRun ? 'dry run' : 'LIVE'})`)
  })
