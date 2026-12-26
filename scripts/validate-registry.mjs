import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { componentRegistrySchema } from '../src/lib/registry-schema.js'

const registryRoot = path.join(process.cwd(), 'registry', 'components')
const sectionIds = new Set(
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'registry', 'sections.json'), 'utf8')).sections.map(({ id }) => id),
)
const selectedCategories = process.argv.slice(2)

function getSelectedCategories() {
  if (selectedCategories.length === 0) {
    return null
  }

  return new Set(selectedCategories)
}

function findRegistryFiles(directoryPath) {
  return fs.readdirSync(directoryPath, { withFileTypes: true }).flatMap((directoryEntry) => {
    const entryPath = path.join(directoryPath, directoryEntry.name)

    if (directoryEntry.isDirectory()) {
      return findRegistryFiles(entryPath)
    }

    return directoryEntry.name === 'registry.json' ? [entryPath] : []
  })
}

// Tracked files under a Pro entry's tsx/ or a Pro iOS piece's swift/. Empty outside a git checkout.
function listCommittedProSource() {
  let trackedFiles
  try {
    trackedFiles = execFileSync('git', ['ls-files', 'registry'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n')
      .filter(Boolean)
  } catch {
    return []
  }
  const proSourceFolders = findRegistryFiles(path.join(process.cwd(), 'registry'))
    .filter((registryFilePath) => JSON.parse(fs.readFileSync(registryFilePath, 'utf8')).tier === 'pro')
    .map((registryFilePath) => {
      const entryDirectory = path.relative(process.cwd(), path.dirname(registryFilePath)).split(path.sep).join('/')
      return `${entryDirectory}/${entryDirectory.startsWith('registry/ios/') ? 'swift' : 'tsx'}/`
    })
  return trackedFiles.filter((trackedFile) => proSourceFolders.some((folder) => trackedFile.startsWith(folder)))
}

function validateRegistryFile(registryFilePath) {
  const registryDirectory = path.dirname(registryFilePath)
  const parsedRegistry = componentRegistrySchema.safeParse(
    JSON.parse(fs.readFileSync(registryFilePath, 'utf8')),
  )

  if (!parsedRegistry.success) {
    const formattedErrors = parsedRegistry.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid registry entry: ${registryFilePath}\n${formattedErrors}`)
  }

  if (!sectionIds.has(parsedRegistry.data.section)) {
    throw new Error(
      `Unknown section "${parsedRegistry.data.section}" in ${registryFilePath}. Use an id from registry/sections.json.`,
    )
  }

  for (const registryVariant of parsedRegistry.data.variants) {
    for (const sourcePath of Object.values(registryVariant.source)) {
      const absoluteSourcePath = path.resolve(registryDirectory, sourcePath)
      // Pro TSX lives in the private repo; a checkout without it is fine (scripts/fetch-pro-source.mjs).
      if (!fs.existsSync(absoluteSourcePath) && parsedRegistry.data.tier === 'pro' && sourcePath.endsWith('.tsx')) {
        withheldProSourceCount += 1
        continue
      }
      if (!fs.existsSync(absoluteSourcePath)) {
        throw new Error(`Missing source file for ${parsedRegistry.data.name}: ${sourcePath}`)
      }
    }
  }
}

let withheldProSourceCount = 0
const categoryFilter = getSelectedCategories()
const registryFiles = findRegistryFiles(registryRoot).filter((registryFilePath) => {
  if (!categoryFilter) {
    return true
  }

  const relativeSegments = path.relative(registryRoot, registryFilePath).split(path.sep)
  return categoryFilter.has(relativeSegments[0])
})
registryFiles.forEach(validateRegistryFile)

// Pro source belongs in the private repo, never in git here: a merged branch that adds a
// Pro piece's tsx/ or swift/ fails until `pnpm pro:export` moves it (and lists it in .gitignore).
const committedProFiles = listCommittedProSource()
if (committedProFiles.length > 0) {
  throw new Error(
    `Pro source is committed to this public repo:\n${committedProFiles.slice(0, 20).join('\n')}\n` +
      'Copy it to the private repo with `pnpm pro:export -- --to <checkout of tessera-ui-pro>`, push that, then `git rm -r --cached` these files.',
  )
}
console.log(`Validated ${registryFiles.length} registry entries.`)
if (withheldProSourceCount > 0) {
  console.log(`${withheldProSourceCount} Pro TSX files are not in this checkout (private repo).`)
}
