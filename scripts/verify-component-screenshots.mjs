import fs from 'node:fs'
import path from 'node:path'

import { cardTasks, cardsManifestPath, sha256File } from './lib/card-thumbnails.mjs'

const projectRoot = process.cwd()
const registryRoot = path.join(projectRoot, 'public', 'registry')
const screenshotRoot = path.join(projectRoot, 'public', 'screenshots')
const screenshotManifestPath = path.join(screenshotRoot, 'manifest.json')

if (!fs.existsSync(screenshotManifestPath)) {
  throw new Error('Screenshot manifest is missing. Run pnpm screenshots:generate.')
}

const registryIndex = JSON.parse(
  fs.readFileSync(path.join(registryRoot, 'registry.json'), 'utf8'),
)
const screenshotManifest = JSON.parse(fs.readFileSync(screenshotManifestPath, 'utf8'))
const screenshots = new Map(
  screenshotManifest.screenshots.map((entry) => [
    `${entry.componentId}/${entry.variantId}`,
    entry,
  ]),
)
let expectedCount = 0

for (const { id: componentId } of registryIndex.components) {
  const component = JSON.parse(
    fs.readFileSync(path.join(registryRoot, 'components', `${componentId}.json`), 'utf8'),
  )
  for (const variant of component.variants) {
    expectedCount += 1
    const key = `${componentId}/${variant.id}`
    const screenshot = screenshots.get(key)
    if (!screenshot) {
      throw new Error(`Missing screenshot manifest entry for ${key}.`)
    }
    const htmlFile = variant.files.find((file) => file.format === 'html')
    if (screenshot.sourceSha256 !== htmlFile?.sha256) {
      throw new Error(`Stale screenshot for ${key}.`)
    }
    const screenshotPath = path.join(projectRoot, 'public', screenshot.url.replace(/^\//, ''))
    if (!fs.existsSync(screenshotPath) || fs.statSync(screenshotPath).size < 1000) {
      throw new Error(`Missing or empty screenshot file for ${key}.`)
    }
    const header = fs.readFileSync(screenshotPath).subarray(0, 3).toString('hex')
    if (header !== 'ffd8ff') {
      throw new Error(`Invalid JPEG screenshot for ${key}.`)
    }
  }
}

if (screenshots.size !== expectedCount || screenshotManifest.screenshotCount !== expectedCount) {
  throw new Error(
    `Screenshot count mismatch: expected ${expectedCount}, found ${screenshots.size}.`,
  )
}

// Library card thumbnails: one per component, matching its MDX `preview` options.
const cardsPath = cardsManifestPath(projectRoot)
if (!fs.existsSync(cardsPath)) {
  throw new Error('Card thumbnail manifest is missing. Run pnpm thumbnails:generate.')
}
const cardsManifest = JSON.parse(fs.readFileSync(cardsPath, 'utf8'))
const cards = new Map(cardsManifest.cards.map((entry) => [entry.componentId, entry]))
const expectedCards = cardTasks(projectRoot)
for (const task of expectedCards) {
  const card = cards.get(task.componentId)
  if (!card) {
    throw new Error(
      `Missing card thumbnail for ${task.componentId}. Run pnpm thumbnails:generate --component ${task.componentId}.`,
    )
  }
  if (JSON.stringify(card.preview) !== JSON.stringify(task.options)) {
    throw new Error(
      `Card thumbnail for ${task.componentId} does not match its MDX preview options.`,
    )
  }
  for (const appearance of ['light', 'dark']) {
    const source = task[appearance]
    const image = card[appearance]
    if (Boolean(source) !== Boolean(image) || (source && image.variantId !== source.variantId)) {
      throw new Error(
        `Card thumbnail for ${task.componentId} (${appearance}) shows the wrong variant.`,
      )
    }
    if (!source) {
      continue
    }
    if (image.sourceSha256 !== sha256File(path.join(projectRoot, 'public', source.previewPath))) {
      throw new Error(`Stale ${appearance} card thumbnail for ${task.componentId}.`)
    }
    const imagePath = path.join(
      projectRoot,
      'public',
      image.url.replace(/^\//, '').replace(/\?.*$/, ''),
    )
    if (!fs.existsSync(imagePath) || fs.statSync(imagePath).size < 1000) {
      throw new Error(`Missing or empty ${appearance} card thumbnail for ${task.componentId}.`)
    }
    const bytes = fs.readFileSync(imagePath).subarray(0, 12)
    if (bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP') {
      throw new Error(`Invalid WebP card thumbnail for ${task.componentId} (${appearance}).`)
    }
  }
}
if (cards.size !== expectedCards.length || cardsManifest.cardCount !== expectedCards.length) {
  throw new Error(
    `Card thumbnail count mismatch: expected ${expectedCards.length}, found ${cards.size}.`,
  )
}

console.log(
  `Verified ${expectedCount} component variant screenshots and ${expectedCards.length} card thumbnails.`,
)
