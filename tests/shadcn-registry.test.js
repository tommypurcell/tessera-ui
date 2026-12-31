import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { z } from 'zod'

const projectRoot = path.resolve(import.meta.dirname, '..')
const shadcnRoot = path.join(projectRoot, 'public', 'r')
const componentsRoot = path.join(projectRoot, 'registry', 'components')

// The parts of https://ui.shadcn.com/schema/registry-item.json this registry uses.
const SHADCN_ITEM_TYPES = [
  'registry:lib',
  'registry:block',
  'registry:component',
  'registry:ui',
  'registry:hook',
  'registry:theme',
  'registry:page',
  'registry:file',
  'registry:style',
  'registry:base',
  'registry:font',
  'registry:item',
]
const shadcnFileSchema = z
  .object({
    path: z.string().min(1),
    content: z.string().min(1).optional(),
    type: z.enum(SHADCN_ITEM_TYPES.filter((itemType) => itemType !== 'registry:font')),
    target: z.string().min(1).optional(),
  })
  .refine(
    ({ type, target }) => !['registry:file', 'registry:page'].includes(type) || target,
    'file and page entries need a target',
  )
const shadcnItemSchema = z.object({
  $schema: z.literal('https://ui.shadcn.com/schema/registry-item.json').optional(),
  name: z.string().regex(/^[a-z0-9-]+$/),
  type: z.enum(SHADCN_ITEM_TYPES),
  title: z.string().min(1),
  description: z.string().min(1),
  author: z.string().optional(),
  dependencies: z.array(z.string()),
  registryDependencies: z.array(z.string()),
  files: z.array(shadcnFileSchema).min(1),
  css: z.record(z.string(), z.unknown()).optional(),
  categories: z.array(z.string()),
  docs: z.string().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
})
const shadcnIndexSchema = z.object({
  $schema: z.literal('https://ui.shadcn.com/schema/registry.json'),
  name: z.literal('tessera'),
  homepage: z.literal('https://www.tessera-ui.com'),
  items: z.array(shadcnItemSchema).min(1),
})

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function readProComponentDirectories() {
  return fs.readdirSync(componentsRoot).flatMap((groupName) =>
    fs
      .readdirSync(path.join(componentsRoot, groupName))
      .filter((slug) => {
        const registryFilePath = path.join(componentsRoot, groupName, slug, 'registry.json')
        return fs.existsSync(registryFilePath) && readJson(registryFilePath).tier === 'pro'
      })
      .map((slug) => `registry/components/${groupName}/${slug}/`),
  )
}

// Checked before the build below rewrites it, so a stale committed file fails the test.
let isRootIndexUpToDate = true
try {
  execFileSync(process.execPath, ['scripts/build-shadcn-registry.mjs', '--check'], {
    cwd: projectRoot,
    stdio: 'ignore',
  })
} catch {
  isRootIndexUpToDate = false
}
execFileSync(process.execPath, ['scripts/build-shadcn-registry.mjs'], {
  cwd: projectRoot,
  stdio: 'ignore',
})
const shadcnIndex = readJson(path.join(shadcnRoot, 'registry.json'))

test('the index matches the shadcn registry schema, flat, without file content', () => {
  shadcnIndexSchema.parse(shadcnIndex)
  const itemNames = shadcnIndex.items.map(({ name }) => name)
  assert.equal(new Set(itemNames).size, itemNames.length, 'item names are unique')

  for (const { name: itemName, files } of shadcnIndex.items) {
    assert.ok(
      files.every((fileEntry) => !('content' in fileEntry)),
      `${itemName}: no content in the index`,
    )
    assert.ok(
      fs.existsSync(path.join(shadcnRoot, `${itemName}.json`)),
      `${itemName}.json sits beside registry.json`,
    )
  }
})

test('the committed root registry.json (GitHub registry) is the same index and up to date', () => {
  assert.ok(
    isRootIndexUpToDate,
    'registry.json (repo root) is stale: run `pnpm registry:shadcn` and commit it',
  )
  assert.deepEqual(readJson(path.join(projectRoot, 'registry.json')), shadcnIndex)
})

test('every item file matches the item schema and carries its source inline', () => {
  for (const { name: itemName } of shadcnIndex.items) {
    const shadcnItem = shadcnItemSchema.parse(readJson(path.join(shadcnRoot, `${itemName}.json`)))
    assert.equal(shadcnItem.name, itemName)
    for (const fileEntry of shadcnItem.files) {
      assert.ok(fileEntry.content, `${itemName}: ${fileEntry.path} has content`)
      assert.ok(
        fs.existsSync(path.join(projectRoot, fileEntry.path)),
        `${itemName}: ${fileEntry.path} exists in the repo`,
      )
    }
  }
})

test('known items have the expected shape', () => {
  const accordionsItem = readJson(path.join(shadcnRoot, 'accordions.json'))
  assert.equal(accordionsItem.type, 'registry:component')
  assert.equal(accordionsItem.files[0].target, '@components/tessera/accordions/AccordionBase.tsx')
  assert.match(accordionsItem.files[0].content, /export function AccordionBase\b/)

  const accordionsDarkItem = readJson(path.join(shadcnRoot, 'accordions-dark.json'))
  assert.match(accordionsDarkItem.files[0].content, /export function AccordionBaseDark\b/)

  // A slug shared by several groups: application keeps it, the others get their group prefix.
  assert.ok(fs.existsSync(path.join(shadcnRoot, 'buttons.json')))
  assert.equal(
    readJson(path.join(shadcnRoot, 'neobrutalism-buttons.json')).meta.group,
    'neobrutalism',
  )
  assert.equal(readJson(path.join(shadcnRoot, 'marketing-buttons.json')).meta.group, 'marketing')

  // Tailwind plugins are installed and enabled in the CSS.
  const inputsItem = readJson(path.join(shadcnRoot, 'inputs.json'))
  assert.deepEqual(inputsItem.dependencies, ['@tailwindcss/forms'])
  assert.deepEqual(inputsItem.css, { '@plugin "@tailwindcss/forms"': {} })

  // Local imports come along, into the same folder.
  const chatBubblesDarkItem = readJson(path.join(shadcnRoot, 'chat-bubbles-dark.json'))
  assert.deepEqual(
    chatBubblesDarkItem.files.map(({ target }) => target),
    [
      '@components/tessera/chat-bubbles/ChatBubblesVariant1Dark.tsx',
      '@components/tessera/chat-bubbles/ChatBubblesVariant1.tsx',
    ],
  )

  assert.equal(readJson(path.join(shadcnRoot, 'saas-landing-page.json')).type, 'registry:block')
})

test('no Pro component is published, even when its source is present locally', () => {
  const proComponentDirectories = readProComponentDirectories()
  assert.ok(proComponentDirectories.length > 0, 'the repo has Pro entries to check against')

  const publishedFiles = fs.readdirSync(shadcnRoot)
  assert.ok(!publishedFiles.includes('wobble-jelly-block.json'), 'wobble-jelly-block is Pro')

  for (const publishedFile of publishedFiles) {
    const { items, files } = readJson(path.join(shadcnRoot, publishedFile))
    const publishedPaths = (items ?? [{ files }]).flatMap((itemEntry) =>
      itemEntry.files.map(({ path: filePath }) => filePath),
    )
    for (const publishedPath of publishedPaths) {
      assert.ok(
        !proComponentDirectories.some((proDirectory) => publishedPath.startsWith(proDirectory)),
        `${publishedFile} publishes Pro source ${publishedPath}`,
      )
    }
  }
})
