// The iOS (SwiftUI) track: one registry/ios/<slug>/registry.json per piece,
// with its Swift files next to it in swift/. Read at build time by the /ios
// pages and by scripts/build-ios-registry.mjs (which writes public/llms-ios.txt).
import fs from 'node:fs'
import path from 'node:path'

import { z } from 'zod'

const iosRoot = path.join(process.cwd(), 'registry', 'ios')

const slug = z.string().regex(/^[a-z0-9-]+$/)

export const iosRegistrySchema = z.object({
  schemaVersion: z.literal(1),
  platform: z.literal('ios'),
  name: z.string().regex(/^ios-[a-z0-9-]+$/),
  slug,
  title: z.string().min(1),
  description: z.string().min(20),
  type: z.enum(['component', 'animation', 'screen', 'paywall', 'onboarding', 'flow']),
  category: slug,
  tier: z.enum(['free', 'pro']),
  tags: z.array(z.string()).min(1),
  useWhen: z.array(z.string().min(10)).min(1),
  avoidWhen: z.array(z.string().min(10)).min(1),
  accessibility: z.array(z.string().min(10)).min(1),
  related: z.array(z.string()),
  requirements: z.object({
    minIOS: z.string().regex(/^\d+\.\d+$/),
    minIOSSource: z.string().min(10),
    projectTarget: z.string().regex(/^\d+\.\d+$/),
    xcode: z.string(),
    frameworks: z.array(z.string()).min(1),
    packages: z.array(z.string()),
    assets: z.array(z.string()),
    apis: z.array(z.string()),
  }),
  files: z
    .array(
      z.object({
        path: z.string().regex(/^swift\/[\w.-]+\.(swift|metal)$/),
        role: z.enum(['component', 'app', 'demo', 'shader']),
        language: z.enum(['swift', 'metal']),
        lines: z.number().int().positive(),
      }),
    )
    .min(1),
  integration: z.object({
    kind: z.enum(['drop-in', 'demo-app']),
    extract: z.array(z.string()).min(1),
    note: z.string().min(10),
  }),
  preview: z.object({
    video: z.string().startsWith('/ios/'),
    poster: z.string().startsWith('/ios/'),
    // The iPhone bezel drawn around the video. Leave it out when the video already
    // shows its own device (for example a drawn dual-screen mockup); `device` then
    // names that device under the preview.
    frame: z.string().startsWith('/ios/').optional(),
    device: z.string().min(5).optional(),
    width: z.number().int(),
    height: z.number().int(),
    fps: z.number(),
    durationSeconds: z.number(),
    source: z.string(),
  }),
  install: z.object({
    paste: z.array(z.string()).min(1),
    cli: z.object({ command: z.string(), status: z.enum(['coming', 'available']) }),
  }),
  source: z.object({
    repo: z.string(),
    path: z.string(),
    license: z.string(),
    post: z.string().url().optional(),
  }),
})

// Grid order on /ios (most visual first).
const order = [
  'parallax-carousel',
  'thinking-orb',
  'glass-card',
  'jelly-button',
  'tilt-parallax-card',
  'liquid-tab-bar',
  'lock-screen',
  'dock-magnify',
  'glass-weather-carousel',
  'card-reveal',
  'solar-system',
  'menu-styles',
  'theme-reveal',
  'sprite-sheet-octopus',
  'share-fan',
  'upload-hoop',
  'upload-pill',
  'symbol-effects',
  'page-transitions',
  'easing-curves',
  'animated-text',
  'lizard-follow',
  'glass-navbar',
  'modifier-order',
]

export const iosTypeLabels = {
  component: 'Component',
  animation: 'Animation',
  screen: 'Screen',
  paywall: 'Paywall',
  onboarding: 'Onboarding',
  flow: 'App flow',
}

export function getIosPieces() {
  if (!fs.existsSync(iosRoot)) {
    return []
  }
  const pieces = fs
    .readdirSync(iosRoot, { withFileTypes: true })
    // A folder without registry.json is Pro Swift copied in by pro:fetch for a piece whose
    // public registry.json is not merged yet. It is not a piece until that file lands.
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(iosRoot, entry.name, 'registry.json')))
    .map((entry) => {
      const file = path.join(iosRoot, entry.name, 'registry.json')
      return iosRegistrySchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')))
    })
  const rank = (piece) => {
    const index = order.indexOf(piece.slug)
    return index === -1 ? order.length : index
  }
  return pieces.sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title))
}

export function getIosPiece(pieceSlug) {
  return getIosPieces().find((piece) => piece.slug === pieceSlug)
}

// False when a piece's Swift is not in this checkout: Pro Swift lives in the
// private repo, and scripts/fetch-pro-source.mjs puts it back for production.
export function hasIosSource(piece) {
  return piece.files.every((file) => fs.existsSync(path.join(iosRoot, piece.slug, file.path)))
}

// Source files in display order: what you paste first, demo scaffolding last.
export function getIosSources(piece) {
  const roleOrder = { component: 0, app: 1, shader: 2, demo: 3 }
  return [...piece.files]
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role])
    .map((file) => ({
      ...file,
      filename: path.basename(file.path),
      code: fs.readFileSync(path.join(iosRoot, piece.slug, file.path), 'utf8'),
    }))
}
