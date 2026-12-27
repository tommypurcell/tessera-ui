// Validates registry/ios/* and writes what agents read for the iOS track:
//   public/llms-ios.txt                       one plain-text section per piece (committed)
//   public/registry/ios.json                  index (generated, gitignored like the web registry)
//   public/registry/ios/<slug>.json           full manifest
//   public/registry/ios/<slug>/<File>.swift   raw source files the manifests link to
import fs from 'node:fs'
import path from 'node:path'

import { getIosPieces, hasIosSource, iosTypeLabels } from '../src/lib/ios-registry.js'
import { proSourceLocked } from '../src/lib/pricing.js'

// WITHHOLD_PRO_SOURCE=1: as in build-agent-registry.mjs (the npm package build).
const isProSourceWithheld = proSourceLocked || process.env.WITHHOLD_PRO_SOURCE === '1'

const root = process.cwd()
const iosRoot = path.join(root, 'registry', 'ios')
const outRoot = path.join(root, 'public', 'registry', 'ios')
const site = 'https://www.tessera-ui.com'
const maxVideoBytes = 1.5 * 1024 * 1024

const pieces = getIosPieces()
const problems = []

for (const piece of pieces) {
  for (const file of piece.files) {
    const filePath = path.join(iosRoot, piece.slug, file.path)
    // Pro Swift lives in the private repo; a checkout without it is fine.
    if (!fs.existsSync(filePath) && piece.tier === 'pro') {
      continue
    }
    if (!fs.existsSync(filePath)) {
      problems.push(`${piece.slug}: missing ${file.path}`)
      continue
    }
    const lines = fs.readFileSync(filePath, 'utf8').split('\n').length - 1
    if (lines !== file.lines) {
      problems.push(`${piece.slug}: ${file.path} has ${lines} lines, registry says ${file.lines}`)
    }
  }
  for (const key of ['video', 'poster', 'frame']) {
    if (key === 'frame' && !piece.preview.frame) {
      continue
    }
    const mediaPath = path.join(root, 'public', piece.preview[key])
    if (!fs.existsSync(mediaPath)) {
      problems.push(`${piece.slug}: missing preview ${piece.preview[key]}`)
    }
  }
  const videoPath = path.join(root, 'public', piece.preview.video)
  if (fs.existsSync(videoPath) && fs.statSync(videoPath).size > maxVideoBytes) {
    problems.push(`${piece.slug}: ${piece.preview.video} is over 1.5 MB`)
  }
  for (const related of piece.related) {
    const isIos = pieces.some((other) => other.slug === related)
    const isWeb = /^(application|marketing|neobrutalism|templates|building-blocks)-/.test(related)
    if (!isIos && !isWeb) {
      problems.push(`${piece.slug}: related "${related}" is neither an iOS slug nor a web component id`)
    }
  }
}

if (problems.length > 0) {
  console.error(problems.map((problem) => `✗ ${problem}`).join('\n'))
  process.exit(1)
}

const sourceUrl = (piece, file) => `${site}/registry/ios/${piece.slug}/${path.basename(file.path)}`

const sections = pieces.map((piece) => {
  const req = piece.requirements
  return [
    `## ${piece.title} (\`${piece.slug}\`)`,
    '',
    piece.description,
    '',
    `- Type: ${iosTypeLabels[piece.type]} · Tier: ${piece.tier} · Min iOS: ${req.minIOS} (project target ${req.projectTarget}) · Packages: ${req.packages.length ? req.packages.join(', ') : 'none'}`,
    `- Frameworks: ${req.frameworks.join(', ')} · Key APIs: ${req.apis.join(', ')}`,
    `- Assets you must supply: ${req.assets.length ? req.assets.join('; ') : 'none'}`,
    `- Page: ${site}/ios/${piece.slug} · Manifest: ${site}/registry/ios/${piece.slug}.json`,
    '',
    'Use when:',
    ...piece.useWhen.map((text) => `- ${text}`),
    '',
    'Avoid when:',
    ...piece.avoidWhen.map((text) => `- ${text}`),
    '',
    'Accessibility:',
    ...piece.accessibility.map((text) => `- ${text}`),
    '',
    'Files:',
    ...piece.files.map((file) => `- ${path.basename(file.path)} (${file.role}, ${file.lines} lines): ${sourceUrl(piece, file)}`),
    '',
    `Integration: ${piece.integration.note} Keep: ${piece.integration.extract.join('; ')}.`,
    '',
    'Install (paste):',
    ...piece.install.paste.map((step, index) => `${index + 1}. ${step}`),
    `CLI (${piece.install.cli.status}): \`${piece.install.cli.command}\``,
  ].join('\n')
})

const llms = [
  '# Tessera UI: iOS / SwiftUI track (preview)',
  '',
  'SwiftUI components, animations and screens with the same when-to-use metadata as the web registry.',
  'Every piece was recorded in the iOS Simulator from the exact source listed here.',
  '',
  'How to use this file:',
  '1. Pick a piece by its "Use when" list, and rule it out with "Avoid when". Check "Min iOS" against the project.',
  '2. Most pieces are small demo apps: copy only the files marked component/app/shader, then drop the demo helpers named under Integration.',
  '3. Add the listed assets. No Swift packages are needed for any free piece.',
  '4. Read Accessibility and apply it; the original demos do not handle Reduce Motion.',
  '',
  `Index: ${site}/registry/ios.json · Web components: ${site}/llms.txt`,
  `Pieces: ${pieces.length} (${pieces.filter((piece) => piece.tier === 'free').length} free)`,
  '',
  ...sections.flatMap((section) => [section, '']),
].join('\n')

fs.writeFileSync(path.join(root, 'public', 'llms-ios.txt'), llms)

fs.rmSync(outRoot, { recursive: true, force: true })
fs.mkdirSync(outRoot, { recursive: true })
for (const piece of pieces) {
  fs.writeFileSync(path.join(outRoot, `${piece.slug}.json`), `${JSON.stringify(piece, null, 2)}\n`)
  fs.mkdirSync(path.join(outRoot, piece.slug), { recursive: true })
  // Pro Swift stays in the private repo once Pro is on sale (proSourceLocked).
  if ((isProSourceWithheld && piece.tier === 'pro') || !hasIosSource(piece)) {
    continue
  }
  for (const file of piece.files) {
    fs.copyFileSync(path.join(iosRoot, piece.slug, file.path), path.join(outRoot, piece.slug, path.basename(file.path)))
  }
}
fs.writeFileSync(
  path.join(root, 'public', 'registry', 'ios.json'),
  `${JSON.stringify(
    {
      schemaVersion: 1,
      platform: 'ios',
      count: pieces.length,
      pieces: pieces.map(({ slug: pieceSlug, title, type, tier, description, useWhen, requirements }) => ({
        slug: pieceSlug,
        title,
        type,
        tier,
        description,
        useWhen,
        minIOS: requirements.minIOS,
        manifest: `/registry/ios/${pieceSlug}.json`,
      })),
    },
    null,
    2,
  )}\n`,
)

console.log(`✓ ${pieces.length} iOS pieces → public/llms-ios.txt, public/registry/ios.json`)
