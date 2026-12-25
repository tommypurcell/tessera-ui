// Local stand-in for the Vercel Function, for `stripe listen --forward-to`.
//   STRIPE_WEBHOOK_SECRET=whsec_... node fulfillment/dev-server.mjs
// Dry run unless GITHUB_TOKEN and PRO_REPO are set and FULFILLMENT_DRY_RUN is not 1.
import http from 'node:http'
import { handleWebhook, readConfig } from './lib/fulfill.js'

const PORT = Number(process.env.PORT || 4242)
const config = readConfig()

http
  .createServer(async (request, response) => {
    if (request.method !== 'POST' || request.url !== '/api/stripe-webhook') {
      response.writeHead(404).end('not found')
      return
    }
    const chunks = []
    for await (const chunk of request) {
      chunks.push(chunk)
    }
    const rawBody = Buffer.concat(chunks).toString('utf8')
    const result = await handleWebhook(rawBody, request.headers['stripe-signature'], config)
    response.writeHead(result.status, { 'Content-Type': 'text/plain' }).end(result.body)
  })
  .listen(PORT, () => {
    console.log(
      `fulfillment on http://localhost:${PORT}/api/stripe-webhook (${config.dryRun ? 'dry run' : 'LIVE'})`,
    )
  })
