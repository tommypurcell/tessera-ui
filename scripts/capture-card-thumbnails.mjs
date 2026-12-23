// Regenerate only the library card thumbnails (public/screenshots/cards).
// `pnpm screenshots:generate` also runs this after the variant screenshots.
//   pnpm thumbnails:generate [--component <registry-name>] [--concurrency 6]
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

import { chromium } from '@playwright/test'

import { captureCards, writeCardsManifest } from './lib/card-thumbnails.mjs'

const projectRoot = process.cwd()
const publicRoot = path.join(projectRoot, 'public')

function option(name, fallback) {
  const optionIndex = process.argv.indexOf(`--${name}`)
  return optionIndex === -1 ? fallback : process.argv[optionIndex + 1]
}

const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const server = http.createServer((request, response) => {
  const filePath = path.resolve(
    publicRoot,
    `.${decodeURIComponent(new URL(request.url, 'http://localhost').pathname)}`,
  )
  if (
    !filePath.startsWith(`${publicRoot}${path.sep}`) ||
    !fs.existsSync(filePath) ||
    fs.statSync(filePath).isDirectory()
  ) {
    response.writeHead(404).end('Not found')
    return
  }
  response.setHeader(
    'Content-Type',
    types[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
  )
  response.end(fs.readFileSync(filePath))
})

const selectedComponent = option('component', null)
const concurrency = Number(option('concurrency', '6'))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch({ headless: true })
try {
  const completed = await captureCards({
    browser,
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    projectRoot,
    selectedComponent,
    concurrency,
  })
  if (completed.length === 0) {
    throw new Error(
      selectedComponent ? `Unknown component '${selectedComponent}'.` : 'No components found.',
    )
  }
  const count = writeCardsManifest(projectRoot, completed, { partial: Boolean(selectedComponent) })
  console.log(
    `Wrote ${completed.length} card thumbnails (${count} in public/screenshots/cards.json).`,
  )
} finally {
  await browser.close()
  server.close()
}
