// Loads every featured web example at the layout width the homepage card
// uses and fails if anything overflows that width (sparklines poking out of
// tiles, labels wrapping into a second line, horizontal scroll). Run against a
// dev server: `pnpm previews:check` (BASE_URL defaults to http://localhost:3000).
import { chromium } from '@playwright/test'
import { featuredComponents, previewWidths } from '../src/lib/featured.js'

const base = process.env.BASE_URL ?? 'http://localhost:3000'
const DEFAULT_WIDTH = 330
const web = featuredComponents.filter((path) => !path.startsWith('ios/'))
const browser = await chromium.launch()
const failures = []
for (const path of web) {
  const width = previewWidths[path] ?? DEFAULT_WIDTH
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: 'dark' })
  let response = await page.goto(`${base}/examples/${path}/1-dark.html?autoplay=1`, { waitUntil: 'networkidle' }).catch(() => null)
  if (!response || response.status() !== 200) {
    response = await page.goto(`${base}/examples/${path}/1.html?autoplay=1`, { waitUntil: 'networkidle' }).catch(() => null)
  }
  if (!response || response.status() !== 200) {
    failures.push(`${path}: could not load example`)
    await page.close()
    continue
  }
  // The card strips the example page's own padding and column width.
  await page.addStyleTag({ content: 'body{padding:0!important;margin:0!important} body>*{max-width:none!important;margin-left:0!important;margin-right:0!important}' })
  await page.waitForTimeout(1000)
  const result = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth
    let spill = 0
    let maxRight = 0
    for (const element of document.querySelectorAll('body *')) {
      const rect = element.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {continue}
      if (rect.right > viewport + 1) {
        spill += 1
        maxRight = Math.max(maxRight, rect.right)
      }
    }
    const wrapped = [...document.querySelectorAll('h1,h2,h3,h4,dt,th,label,button')]
      .filter((element) => element.children.length === 0 && element.innerText.trim() && element.getClientRects().length > 1)
      .map((element) => element.innerText.trim())
      .slice(0, 3)
    return { scrollWidth: document.documentElement.scrollWidth, viewport, spill, maxRight: Math.round(maxRight), wrapped }
  })
  const overflow = result.scrollWidth > result.viewport + 1 || result.spill > 0
  if (overflow || result.wrapped.length) {
    failures.push(`${path} at ${width}px: ${overflow ? `overflows to ${Math.max(result.scrollWidth, result.maxRight)}px` : ''}${result.wrapped.length ? ` wrapped headings: ${result.wrapped.join(' | ')}` : ''}`)
  }
  await page.close()
}
await browser.close()
if (failures.length) {
  console.error(`Preview fit: ${failures.length} problem(s)\n` + failures.map((line) => `  ${line}`).join('\n'))
  process.exit(1)
}
console.log(`Preview fit: ${web.length} featured examples fit their layout width.`)
