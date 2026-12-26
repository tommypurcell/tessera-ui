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
console.log(`Validated ${registryFiles.length} registry entries.`)
if (withheldProSourceCount > 0) {
  console.log(`${withheldProSourceCount} Pro TSX files are not in this checkout (private repo).`)
}
