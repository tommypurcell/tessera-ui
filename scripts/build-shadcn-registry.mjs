// Writes a shadcn-format registry for the FREE components, so these work:
//   npx shadcn add @tessera/<item-name>
//   npx shadcn add https://www.tessera-ui.com/r/<item-name>.json
//   npx shadcn add tommypurcell/tessera-ui/<item-name>   (GitHub source registry)
//
// Outputs:
//   public/r/<item-name>.json  one item per component, files with inline `content` (gitignored)
//   public/r/registry.json     the index: no `content`, flat, same level as the items (gitignored)
//   registry.json (repo root)  the same index, COMMITTED: GitHub registries read it from the repo
//                              and resolve each file `path` from the repo root
//
// `node scripts/build-shadcn-registry.mjs --check` writes nothing and fails when the committed
// root registry.json is out of date.
//
// What becomes an item (see docs in README.md, "Install with the shadcn CLI"):
// - Only components whose registry.json has tier "free" (a missing tier means free). The tier is
//   what decides, never whether the TSX happens to exist: `pnpm pro:fetch` copies Pro TSX in.
// - <item-name>: the first light variant. <item-name>-dark: its dark twin (the variant whose id is
//   `<base id>-dark`, else the first dark variant), which adds `dark:` utilities.
// - <item-name> is the folder slug. When more than one group has a free component with the same
//   slug, the group listed first in GROUP_PRIORITY keeps the bare slug and the others are named
//   `<group>-<slug>` (buttons, marketing-buttons, neobrutalism-buttons).
// - Files install to components/tessera/<item-name>/<File>.tsx (the -dark item uses the same folder).
import fs from 'node:fs'
import path from 'node:path'

import { componentRegistrySchema } from '../src/lib/registry-schema.js'

const projectRoot = process.cwd()
const registryRoot = path.join(projectRoot, 'registry', 'components')
const outputRoot = path.join(projectRoot, 'public', 'r')
const rootIndexPath = path.join(projectRoot, 'registry.json')
const isCheckOnly = process.argv.includes('--check')

const REGISTRY_NAME = 'tessera'
const PUBLIC_SITE_URL = 'https://www.tessera-ui.com'
const REGISTRY_SCHEMA_URL = 'https://ui.shadcn.com/schema/registry.json'
const ITEM_SCHEMA_URL = 'https://ui.shadcn.com/schema/registry-item.json'
const AUTHOR = 'Tommy Purcell <https://www.tessera-ui.com>'
const GROUP_PRIORITY = ['application', 'marketing', 'building-blocks', 'templates', 'neobrutalism']
const GROUP_TITLES = {
  application: 'Application',
  marketing: 'Marketing',
  'building-blocks': 'Building Blocks',
  templates: 'Templates',
  neobrutalism: 'Neobrutalism',
}
// Whole pages are blocks; everything else is a component.
const BLOCK_GROUPS = new Set(['templates'])
// Every shadcn project already has these.
const PROVIDED_PACKAGES = new Set(['react', 'react-dom'])
// Tailwind plugins named in a component's `dependencies`: installed, then enabled in the CSS file.
const TAILWIND_PLUGIN_PACKAGES = new Set(['@tailwindcss/forms'])
const CLIENT_DIRECTIVE_PATTERN = /^\s*['"]use client['"]/
const REACT_HOOK_PATTERN = /\buse[A-Z]\w*\s*[(<]/
const EVENT_HANDLER_PATTERN = /\son[A-Z]\w*=\{/
const IMPORT_PATTERN =
  /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g

function findRegistryFiles(directoryPath) {
  return fs.readdirSync(directoryPath, { withFileTypes: true }).flatMap((directoryEntry) => {
    const entryPath = path.join(directoryPath, directoryEntry.name)

    if (directoryEntry.isDirectory()) {
      return findRegistryFiles(entryPath)
    }

    return directoryEntry.name === 'registry.json' ? [entryPath] : []
  })
}

function toPosixPath(filePath) {
  return filePath.split(path.sep).join('/')
}

// The .gitignore block that keeps Pro source out of the repo. A second guard behind the tier check.
function readIgnoredProDirectories() {
  const gitignoreLines = fs.readFileSync(path.join(projectRoot, '.gitignore'), 'utf8').split('\n')
  const blockStartIndex = gitignoreLines.findIndex((gitignoreLine) =>
    gitignoreLine.startsWith('# Pro source'),
  )
  const blockEndIndex = gitignoreLines.findIndex((gitignoreLine) =>
    gitignoreLine.startsWith('# End of Pro source'),
  )

  if (blockStartIndex === -1 || blockEndIndex === -1) {
    return []
  }

  return gitignoreLines
    .slice(blockStartIndex + 1, blockEndIndex)
    .map((gitignoreLine) => gitignoreLine.trim())
    .filter((gitignoreLine) => gitignoreLine.startsWith('/'))
    .map((gitignoreLine) => gitignoreLine.slice(1))
}

function readFreeComponents() {
  return findRegistryFiles(registryRoot)
    .map((registryFilePath) => {
      const registryDirectory = path.dirname(registryFilePath)
      const [groupName, slug] = path.relative(registryRoot, registryDirectory).split(path.sep)
      const registryEntry = componentRegistrySchema.parse(
        JSON.parse(fs.readFileSync(registryFilePath, 'utf8')),
      )
      return { groupName, slug, registryDirectory, registryEntry }
    })
    .filter(({ registryEntry }) => (registryEntry.tier ?? 'free') === 'free')
}

function groupRank(groupName) {
  const priorityIndex = GROUP_PRIORITY.indexOf(groupName)
  if (priorityIndex === -1) {
    throw new Error(
      `Unknown group "${groupName}": add it to GROUP_PRIORITY in scripts/build-shadcn-registry.mjs`,
    )
  }
  return priorityIndex
}

function assignItemNames(freeComponents) {
  const componentsBySlug = new Map()

  for (const freeComponent of freeComponents) {
    const sameSlugComponents = componentsBySlug.get(freeComponent.slug) ?? []
    sameSlugComponents.push(freeComponent)
    componentsBySlug.set(freeComponent.slug, sameSlugComponents)
  }

  for (const sameSlugComponents of componentsBySlug.values()) {
    sameSlugComponents.sort(
      (firstComponent, secondComponent) =>
        groupRank(firstComponent.groupName) - groupRank(secondComponent.groupName),
    )
    sameSlugComponents.forEach((sameSlugComponent, componentIndex) => {
      const isPrefixed = componentIndex > 0
      sameSlugComponent.itemName = isPrefixed
        ? `${sameSlugComponent.groupName}-${sameSlugComponent.slug}`
        : sameSlugComponent.slug
      sameSlugComponent.isPrefixed = isPrefixed
    })
  }

  return freeComponents
}

// The TSX file plus every local file it imports, in import order. Package names come back separately.
function collectSourceFiles(entryFilePath) {
  const sourceFilePaths = []
  const packageNames = new Set()
  const pendingFilePaths = [entryFilePath]

  while (pendingFilePaths.length > 0) {
    const currentFilePath = pendingFilePaths.shift()
    if (sourceFilePaths.includes(currentFilePath)) {
      continue
    }
    sourceFilePaths.push(currentFilePath)

    const sourceText = fs.readFileSync(currentFilePath, 'utf8')
    for (const importMatch of sourceText.matchAll(IMPORT_PATTERN)) {
      const importSpecifier = importMatch[1] ?? importMatch[2]

      if (importSpecifier.startsWith('.')) {
        const importedBasePath = path.resolve(path.dirname(currentFilePath), importSpecifier)
        const importedFilePath = ['', '.tsx', '.ts']
          .map((extension) => `${importedBasePath}${extension}`)
          .find(
            (candidatePath) => fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile(),
          )
        if (!importedFilePath) {
          throw new Error(
            `${path.relative(projectRoot, currentFilePath)} imports ${importSpecifier}, which does not exist`,
          )
        }
        pendingFilePaths.push(importedFilePath)
        continue
      }

      // "@scope/name/sub" -> "@scope/name", "name/sub" -> "name"
      const specifierSegments = importSpecifier.split('/')
      const packageName = importSpecifier.startsWith('@')
        ? specifierSegments.slice(0, 2).join('/')
        : specifierSegments[0]
      if (!PROVIDED_PACKAGES.has(packageName)) {
        packageNames.add(packageName)
      }
    }
  }

  return { sourceFilePaths, packageNames }
}

// A file with hooks or inline event handlers needs 'use client' in a Next.js app router project
// (shadcn's own components carry it, and the CLI strips it again when components.json has rsc: false).
// Added here so installed components render from a server page as they are.
function readItemFileContent(sourceFilePath) {
  const sourceText = fs.readFileSync(sourceFilePath, 'utf8')
  const hasClientDirective = CLIENT_DIRECTIVE_PATTERN.test(sourceText)
  const needsClientDirective =
    REACT_HOOK_PATTERN.test(sourceText) || EVENT_HANDLER_PATTERN.test(sourceText)
  return needsClientDirective && !hasClientDirective ? `'use client'\n\n${sourceText}` : sourceText
}

function pickVariants(registryEntry) {
  const baseVariant =
    registryEntry.variants.find(({ appearance }) => appearance === 'light') ??
    registryEntry.variants[0]
  const darkVariant =
    registryEntry.variants.find(
      ({ id, appearance }) => appearance === 'dark' && id === `${baseVariant.id}-dark`,
    ) ?? registryEntry.variants.find(({ appearance }) => appearance === 'dark')
  return { baseVariant, darkVariant }
}

function buildItem(freeComponent, variant, isDarkItem, ignoredProDirectories) {
  const { groupName, slug, registryDirectory, registryEntry, itemName, isPrefixed } = freeComponent
  const entryFilePath = path.resolve(registryDirectory, variant.source.tsx)
  const { sourceFilePaths, packageNames } = collectSourceFiles(entryFilePath)
  const tailwindPluginNames = registryEntry.dependencies.filter((dependencyName) =>
    TAILWIND_PLUGIN_PACKAGES.has(dependencyName),
  )
  const fileType = 'registry:component'

  for (const tailwindPluginName of tailwindPluginNames) {
    packageNames.add(tailwindPluginName)
  }

  const files = sourceFilePaths.map((sourceFilePath) => {
    const repositoryPath = toPosixPath(path.relative(projectRoot, sourceFilePath))
    if (ignoredProDirectories.some((proDirectory) => repositoryPath.startsWith(proDirectory))) {
      throw new Error(
        `${repositoryPath} is Pro source (listed in .gitignore) but ${registryEntry.name} is free. Fix its tier.`,
      )
    }
    // Light and dark of one component share a folder, so relative imports between them still resolve.
    const targetPath = `@components/tessera/${itemName}/${path.basename(sourceFilePath)}`
    return {
      path: repositoryPath,
      type: fileType,
      target: targetPath,
      content: readItemFileContent(sourceFilePath),
    }
  })
  const groupSuffix = isPrefixed ? ` (${GROUP_TITLES[groupName]})` : ''
  const darkSuffix = isDarkItem ? ' (Dark)' : ''
  const pageUrl = `${PUBLIC_SITE_URL}/components/${groupName}/${slug}`

  return {
    $schema: ITEM_SCHEMA_URL,
    name: isDarkItem ? `${itemName}-dark` : itemName,
    type: BLOCK_GROUPS.has(groupName) ? 'registry:block' : 'registry:component',
    title: `${registryEntry.title}${groupSuffix}${darkSuffix}`,
    description: `${registryEntry.description} Variant: ${variant.title}.`,
    author: AUTHOR,
    dependencies: [...packageNames].sort(),
    registryDependencies: [],
    files,
    ...(tailwindPluginNames.length > 0
      ? {
          css: Object.fromEntries(
            tailwindPluginNames.map((tailwindPluginName) => [
              `@plugin "${tailwindPluginName}"`,
              {},
            ]),
          ),
        }
      : {}),
    categories: [registryEntry.section, groupName],
    docs: `Preview and all variants: ${pageUrl}`,
    meta: {
      tesseraId: registryEntry.name,
      group: groupName,
      slug,
      variant: variant.id,
      appearance: variant.appearance,
      page: pageUrl,
    },
  }
}

// The index (and the GitHub source registry) keeps what installing needs and leaves out the
// file `content`, which the directory forbids there, and the per-item docs and meta.
function toIndexItem(registryItem) {
  const indexFieldNames = [
    'name',
    'type',
    'title',
    'description',
    'dependencies',
    'registryDependencies',
    'css',
    'categories',
  ]
  const indexFields = Object.fromEntries(
    indexFieldNames
      .filter((fieldName) => fieldName in registryItem)
      .map((fieldName) => [fieldName, registryItem[fieldName]]),
  )
  const indexFiles = registryItem.files.map(({ path: filePath, type, target }) => ({
    path: filePath,
    type,
    target,
  }))
  return { ...indexFields, files: indexFiles }
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, serializeJson(value))
}

function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

const ignoredProDirectories = readIgnoredProDirectories()
const freeComponents = assignItemNames(readFreeComponents()).sort(
  (firstComponent, secondComponent) =>
    firstComponent.itemName.localeCompare(secondComponent.itemName),
)
const registryItems = freeComponents.flatMap((freeComponent) => {
  const { baseVariant, darkVariant } = pickVariants(freeComponent.registryEntry)
  const baseItem = buildItem(freeComponent, baseVariant, false, ignoredProDirectories)
  return darkVariant
    ? [baseItem, buildItem(freeComponent, darkVariant, true, ignoredProDirectories)]
    : [baseItem]
})

// "registry" would overwrite the index at public/r/registry.json.
const seenItemNames = new Set(['registry'])
for (const { name: itemName } of registryItems) {
  if (seenItemNames.has(itemName)) {
    throw new Error(
      `The shadcn item name "${itemName}" is taken. Change the naming rule in scripts/build-shadcn-registry.mjs.`,
    )
  }
  seenItemNames.add(itemName)
}

const registryIndex = {
  $schema: REGISTRY_SCHEMA_URL,
  name: REGISTRY_NAME,
  homepage: PUBLIC_SITE_URL,
  items: registryItems.map(toIndexItem),
}

if (isCheckOnly) {
  const committedIndexText = fs.existsSync(rootIndexPath)
    ? fs.readFileSync(rootIndexPath, 'utf8')
    : ''
  if (committedIndexText !== serializeJson(registryIndex)) {
    console.error(
      'registry.json (repo root) is out of date. Run `pnpm registry:shadcn` and commit it.',
    )
    process.exit(1)
  }
  console.log(`registry.json (repo root) is up to date: ${registryItems.length} shadcn items.`)
} else {
  fs.rmSync(outputRoot, { recursive: true, force: true })
  for (const registryItem of registryItems) {
    writeJson(path.join(outputRoot, `${registryItem.name}.json`), registryItem)
  }
  writeJson(path.join(outputRoot, 'registry.json'), registryIndex)
  writeJson(rootIndexPath, registryIndex)
  console.log(
    `Built ${registryItems.length} shadcn registry items from ${freeComponents.length} free components.`,
  )
}
