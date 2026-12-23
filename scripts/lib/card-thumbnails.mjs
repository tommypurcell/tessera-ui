// Card thumbnails: one centered, crisp picture of a component per library card.
//
// Each thumbnail is rendered at 2x (or higher, so small components are never
// upscaled), cropped tight to the pixels the component actually paints, then
// centered on a fixed 16:10 canvas filled with the example page's own body
// background. Defaults need no configuration; a component can tune its card
// with a `preview` block in its MDX frontmatter (see CONTRIBUTING.md).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import matter from 'gray-matter'
import sharp from 'sharp'

export const cardCanvas = { width: 1200, height: 750 }
export const cardCategories = [
  'application',
  'marketing',
  'neobrutalism',
  'templates',
  'building-blocks',
]

// Share of the canvas the component fills along its binding axis.
const fill = 0.76
// Largest on-canvas scale (canvas px per CSS px) before overrides. Cards show
// the 1200px canvas at roughly a third of its width, so tiny components (a
// badge, a single button) are shown at a little over their real size.
const maxScale = 4
const defaultPadding = 48
const defaultViewportWidth = 1200
const viewportHeight = 800
const maxCaptureHeight = 2400
const maxDeviceScaleFactor = 4
const colorTolerance = 10

const previewKeys = new Set(['variant', 'width', 'height', 'zoom', 'padding', 'action'])
const previewActions = new Set(['click', 'hover', 'focus'])

export function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')
}

export function cardsManifestPath(projectRoot) {
  return path.join(projectRoot, 'public', 'screenshots', 'cards.json')
}

export function readPreviewOptions(projectRoot, category, slug) {
  const mdxPath = path.join(projectRoot, 'src', 'content', 'collection', category, `${slug}.mdx`)
  const { data } = matter(fs.readFileSync(mdxPath, 'utf8'))
  const preview = data.preview ?? {}
  for (const key of Object.keys(preview)) {
    if (!previewKeys.has(key)) {
      throw new Error(`${category}/${slug}: unknown preview option '${key}'.`)
    }
  }
  if (preview.action !== undefined && !previewActions.has(preview.action)) {
    throw new Error(`${category}/${slug}: preview action must be click, hover or focus.`)
  }
  return {
    variant: preview.variant ?? 1,
    // null = automatic: 1200px, or narrower for full-bleed strips (see below).
    width: preview.width ?? null,
    // null = 800px viewport, full page captured; a set height captures only that viewport.
    height: preview.height ?? null,
    zoom: preview.zoom ?? 1,
    padding: preview.padding ?? defaultPadding,
    action: preview.action ?? null,
  }
}

// Every component with a canonical registry source, with the HTML files its
// card should show.
export function cardTasks(projectRoot, selectedComponent) {
  const publicRoot = path.join(projectRoot, 'public')
  const registryRoot = path.join(projectRoot, 'registry', 'components')
  return cardCategories.flatMap((category) => {
    const categoryRoot = path.join(registryRoot, category)
    if (!fs.existsSync(categoryRoot)) {
      return []
    }
    return (
      fs
        .readdirSync(categoryRoot)
        // Only components with an MDX page get a library card.
        .filter(
          (slug) =>
            fs.existsSync(path.join(categoryRoot, slug, 'registry.json')) &&
            fs.existsSync(
              path.join(projectRoot, 'src', 'content', 'collection', category, `${slug}.mdx`),
            ),
        )
        .flatMap((slug) => {
          const directory = path.join(categoryRoot, slug)
          const entry = JSON.parse(fs.readFileSync(path.join(directory, 'registry.json'), 'utf8'))
          if (selectedComponent && entry.name !== selectedComponent) {
            return []
          }
          const options = readPreviewOptions(projectRoot, category, slug)
          const pick = (filename) => {
            const variant = entry.variants.find((candidate) =>
              candidate.source.html.endsWith(`/${filename}`),
            )
            if (!variant) {
              // Some entries point every variant at one file; fall back to the
              // numbered example next to it.
              const exampleDirectory = path.dirname(
                path.resolve(directory, entry.variants[0].source.html),
              )
              const previewFile = path.join(exampleDirectory, filename)
              return fs.existsSync(previewFile)
                ? {
                    variantId: filename.replace(/\.html$/, ''),
                    previewPath: path.relative(publicRoot, previewFile).split(path.sep).join('/'),
                  }
                : null
            }
            const previewFile = path.resolve(directory, variant.source.html)
            return {
              variantId: variant.id,
              previewPath: path.relative(publicRoot, previewFile).split(path.sep).join('/'),
            }
          }
          const light = pick(`${options.variant}.html`)
          const dark = pick(`${options.variant}-dark.html`)
          if (!light && !dark) {
            throw new Error(
              `${category}/${slug}: preview variant ${options.variant} has no HTML example.`,
            )
          }
          return [{ componentId: entry.name, category, slug, options, light, dark }]
        })
    )
  })
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts?.ready
    await Promise.allSettled(
      [...document.images]
        .filter((image) => !image.complete)
        .map(
          (image) =>
            new Promise((resolve) => {
              image.addEventListener('load', resolve, { once: true })
              image.addEventListener('error', resolve, { once: true })
              window.setTimeout(resolve, 2000)
            }),
        ),
    )
  })
  await page.waitForTimeout(150)
}

function parseColor(value) {
  const match = value?.match(/rgba?\(([^)]+)\)/)
  if (!match) {
    return null
  }
  const [r, g, b, a = 1] = match[1]
    .split(/[ ,/]+/)
    .filter(Boolean)
    .map(Number)
  return a === 0 ? null : { r, g, b }
}

// Render the example; return a PNG of the page, its background color, and
// the region (device px) where the component sits on that background.
async function render(
  page,
  baseUrl,
  previewPath,
  appearance,
  width,
  fixedHeight,
  focusFirst,
  action,
) {
  const height = fixedHeight ?? viewportHeight
  await page.setViewportSize({ width, height })
  const response = await page.goto(`${baseUrl}/${previewPath}`, {
    waitUntil: 'domcontentloaded',
    timeout: 15_000,
  })
  if (!response?.ok()) {
    throw new Error(`${previewPath} returned ${response?.status()}.`)
  }
  await page.evaluate((mode) => {
    document.documentElement.classList.toggle('dark', mode === 'dark')
  }, appearance)
  if (action) {
    // Show the open state of trigger-driven components (dialogs, tooltips).
    const trigger = page.locator('body button, body a[href], body [tabindex="0"]').first()
    await trigger[action]({ timeout: 3000 })
    await page.waitForTimeout(300)
  }
  if (focusFirst) {
    // Focus-only components (skip links) paint nothing until focused.
    await page.keyboard.press('Tab')
  }
  await settle(page)
  const layout = await page.evaluate(() => {
    // Normalize any CSS color (Tailwind v4 emits oklch) to rgb via a canvas.
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const toRgb = (color) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
      return a === 0 ? null : `rgb(${r}, ${g}, ${b})`
    }
    const rect = document.body.getBoundingClientRect()
    return {
      rootColor: toRgb(getComputedStyle(document.documentElement).backgroundColor),
      bodyColor: toRgb(getComputedStyle(document.body).backgroundColor),
      body: {
        x: rect.left + window.scrollX,
        y: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
      },
      height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
      dpr: window.devicePixelRatio,
    }
  })
  const captureHeight =
    fixedHeight ?? Math.min(maxCaptureHeight, Math.max(height, Math.ceil(layout.height)))
  const png = await page.screenshot({
    type: 'png',
    animations: 'disabled',
    fullPage: true,
    clip: { x: 0, y: 0, width, height: captureHeight },
  })
  // The card background is the example's body background. When the root has
  // its own (different) background, the body's only paints the body box, so
  // the card is cut from that box; otherwise it covers the whole page.
  const background = parseColor(layout.bodyColor) ??
    parseColor(layout.rootColor) ?? { r: 255, g: 255, b: 255 }
  let region = { left: 0, top: 0, width: width * layout.dpr, height: captureHeight * layout.dpr }
  if (layout.bodyColor && layout.rootColor && layout.bodyColor !== layout.rootColor) {
    // Inset by a few device pixels so anti-aliased body edges never count as content.
    const inset = 2 * layout.dpr
    const left = Math.max(0, Math.ceil(layout.body.x * layout.dpr) + inset)
    const top = Math.max(0, Math.ceil(layout.body.y * layout.dpr) + inset)
    region = {
      left,
      top,
      width: Math.max(
        1,
        Math.min(region.width - left, Math.floor(layout.body.width * layout.dpr) - 2 * inset),
      ),
      height: Math.max(
        1,
        Math.min(region.height - top, Math.floor(layout.body.height * layout.dpr) - 2 * inset),
      ),
    }
  }
  return { png, background, region }
}

// Bounding box, in device pixels, of everything that differs from the background.
async function contentBox(png, background, requested) {
  const size = await sharp(png).metadata()
  const region = {
    left: Math.min(requested.left, size.width - 1),
    top: Math.min(requested.top, size.height - 1),
  }
  region.width = Math.max(1, Math.min(requested.width, size.width - region.left))
  region.height = Math.max(1, Math.min(requested.height, size.height - region.top))
  const { data, info } = await sharp(png)
    .extract(region)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let left = info.width
  let top = info.height
  let right = -1
  let bottom = -1
  for (let y = 0; y < info.height; y += 1) {
    let row = y * info.width * 3
    for (let x = 0; x < info.width; x += 1, row += 3) {
      if (
        Math.abs(data[row] - background.r) > colorTolerance ||
        Math.abs(data[row + 1] - background.g) > colorTolerance ||
        Math.abs(data[row + 2] - background.b) > colorTolerance
      ) {
        if (x < left) {
          left = x
        }
        if (x > right) {
          right = x
        }
        if (y < top) {
          top = y
        }
        if (y > bottom) {
          bottom = y
        }
      }
    }
  }
  if (right < 0) {
    return null
  }
  return {
    left: region.left + left,
    top: region.top + top,
    width: right - left + 1,
    height: bottom - top + 1,
  }
}

// On-canvas scale (canvas px per CSS px) for a component of the given CSS size.
function canvasScale(cssWidth, cssHeight, options) {
  const { padding, zoom } = options
  return Math.min(
    ((fill * cardCanvas.width) / cssWidth) * zoom,
    ((fill * cardCanvas.height) / cssHeight) * zoom,
    maxScale * zoom,
    cardCanvas.width / (cssWidth + 2 * padding),
    cardCanvas.height / (cssHeight + 2 * padding),
  )
}

async function compose(png, box, background, scale) {
  const width = Math.max(1, Math.round(box.width * scale))
  const height = Math.max(1, Math.round(box.height * scale))
  const component = await sharp(png)
    .extract(box)
    .resize(width, height, { kernel: 'lanczos3', fit: 'fill' })
    .toBuffer()
  return sharp({
    create: { ...cardCanvas, channels: 3, background },
  })
    .composite([
      {
        input: component,
        left: Math.round((cardCanvas.width - width) / 2),
        top: Math.round((cardCanvas.height - height) / 2),
      },
    ])
    .webp({ quality: 84, effort: 5 })
    .toBuffer()
}

// Pages per device scale factor, created on demand and reused by one worker.
export function createPagePool(browser) {
  const pages = new Map()
  return {
    async get(deviceScaleFactor) {
      if (!pages.has(deviceScaleFactor)) {
        const context = await browser.newContext({
          viewport: { width: defaultViewportWidth, height: viewportHeight },
          deviceScaleFactor,
          colorScheme: 'light',
          reducedMotion: 'reduce',
        })
        pages.set(deviceScaleFactor, await context.newPage())
      }
      return pages.get(deviceScaleFactor)
    },
    async close() {
      await Promise.all([...pages.values()].map((page) => page.context().close()))
    },
  }
}

// Render at one width and density, and measure the component.
async function measure(pool, baseUrl, source, appearance, options, width, deviceScaleFactor) {
  const page = await pool.get(deviceScaleFactor)
  for (const focusFirst of [false, true]) {
    const rendered = await render(
      page,
      baseUrl,
      source.previewPath,
      appearance,
      width,
      options.height,
      focusFirst,
      options.action,
    )
    const box = await contentBox(rendered.png, rendered.background, rendered.region)
    if (box) {
      const cssWidth = box.width / deviceScaleFactor
      const cssHeight = box.height / deviceScaleFactor
      return {
        ...rendered,
        box,
        width,
        deviceScaleFactor,
        cssWidth,
        cssHeight,
        scale: canvasScale(cssWidth, cssHeight, options),
      }
    }
  }
  throw new Error(`${source.previewPath} rendered nothing visible.`)
}

// Capture one card image; returns WebP bytes.
export async function captureCardImage(pool, baseUrl, source, appearance, options) {
  let best = await measure(
    pool,
    baseUrl,
    source,
    appearance,
    options,
    options.width ?? defaultViewportWidth,
    2,
  )
  // A wide strip (navbar, banner, toolbar, full-width row) usually stretches
  // to whatever width it gets and ends up tiny on a 16:10 card; a narrower
  // viewport often shows it larger. Keep the narrower render only if it wins.
  if (
    options.width === null &&
    best.cssWidth >= 0.5 * best.width &&
    best.cssWidth / best.cssHeight > 2.4
  ) {
    for (const width of [840, 640]) {
      const candidate = await measure(pool, baseUrl, source, appearance, options, width, 2)
      if (candidate.scale > best.scale * 1.1) {
        best = candidate
      }
    }
  }
  // Never upscale the bitmap: re-render at a higher density instead.
  const needed = Math.min(maxDeviceScaleFactor, Math.ceil(best.scale - 0.001))
  if (needed > best.deviceScaleFactor) {
    best = await measure(pool, baseUrl, source, appearance, options, best.width, needed)
  }
  return compose(
    best.png,
    best.box,
    best.background,
    Math.min(1, best.scale / best.deviceScaleFactor),
  )
}

export async function captureCards({
  browser,
  baseUrl,
  projectRoot,
  selectedComponent,
  concurrency,
}) {
  const tasks = cardTasks(projectRoot, selectedComponent)
  if (tasks.length === 0) {
    return []
  }
  const outputRoot = path.join(projectRoot, 'public', 'screenshots', 'cards')
  if (!selectedComponent) {
    fs.rmSync(outputRoot, { recursive: true, force: true })
  }
  const queue = [...tasks]
  const completed = []

  async function worker() {
    const pool = createPagePool(browser)
    try {
      while (queue.length > 0) {
        const task = queue.shift()
        const entry = {
          componentId: task.componentId,
          category: task.category,
          slug: task.slug,
          preview: task.options,
        }
        for (const appearance of ['light', 'dark']) {
          const source = task[appearance]
          if (!source) {
            continue
          }
          const bytes = await captureCardImage(pool, baseUrl, source, appearance, task.options)
          const relative = `screenshots/cards/${task.componentId}/${appearance}.webp`
          fs.mkdirSync(path.dirname(path.join(projectRoot, 'public', relative)), {
            recursive: true,
          })
          fs.writeFileSync(path.join(projectRoot, 'public', relative), bytes)
          const version = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10)
          entry[appearance] = {
            variantId: source.variantId,
            sourcePath: source.previewPath,
            sourceSha256: sha256File(path.join(projectRoot, 'public', source.previewPath)),
            url: `/${relative}?v=${version}`,
          }
        }
        completed.push(entry)
        if (completed.length % 25 === 0 || completed.length === tasks.length) {
          console.log(`Captured ${completed.length}/${tasks.length} card thumbnails.`)
        }
      }
    } finally {
      await pool.close()
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, worker))
  return completed
}

// Merge freshly captured cards into public/screenshots/cards.json.
export function writeCardsManifest(projectRoot, completed, { partial }) {
  const manifestPath = cardsManifestPath(projectRoot)
  const previous =
    partial && fs.existsSync(manifestPath)
      ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')).cards
      : []
  const byId = new Map(previous.map((entry) => [entry.componentId, entry]))
  for (const entry of completed) {
    byId.set(entry.componentId, entry)
  }
  const cards = [...byId.values()].sort((left, right) =>
    left.componentId.localeCompare(right.componentId),
  )
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify({ schemaVersion: 1, format: 'webp', canvas: cardCanvas, cardCount: cards.length, cards }, null, 2)}\n`,
  )
  return cards.length
}
