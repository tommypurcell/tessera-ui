import fs from 'node:fs'
import path from 'node:path'

// Data for the crafted hero directions (/hero-d, /hero-e). Everything here is
// read from the registry at build time, so every number on those pages is real.

const registryRoot = path.join(process.cwd(), 'registry', 'components')
const categoryOrder = ['application', 'marketing', 'building-blocks', 'templates', 'neobrutalism']

let cache
function readRegistry() {
  if (cache) {
    return cache
  }
  const entries = []
  for (const category of categoryOrder) {
    const directory = path.join(registryRoot, category)
    if (!fs.existsSync(directory)) {
      continue
    }
    for (const slug of fs.readdirSync(directory).sort()) {
      const file = path.join(directory, slug, 'registry.json')
      if (!fs.existsSync(file)) {
        continue
      }
      const entry = JSON.parse(fs.readFileSync(file, 'utf8'))
      entries.push({ ...entry, group: category, slug, path: `${category}/${slug}` })
    }
  }
  cache = entries
  return entries
}

// Same scoring as `tessera-ui search` (bin/tessera-ui.js scoreComponent):
// id/title hits 8, use-when hits 4, summary/category/intent hits 1.
function score(entry, query) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const title = `${entry.name} ${entry.title}`.toLowerCase()
  const intent = (entry.useWhen ?? []).join(' ').toLowerCase()
  const haystack = [entry.description, entry.category, intent].join(' ').toLowerCase()
  return tokens.reduce(
    (total, token) =>
      total +
      (title.includes(token) ? 8 : 0) +
      (intent.includes(token) ? 4 : 0) +
      (haystack.includes(token) ? 1 : 0),
    0,
  )
}

export function search(query, limit = 8) {
  return readRegistry()
    .map((entry) => ({ entry, score: score(entry, query) }))
    .filter(({ score: value }) => value > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
    .map(({ entry }) => entry)
}

export function registryFacts() {
  const entries = readRegistry()
  const variants = entries.flatMap((entry) => entry.variants ?? [])
  return {
    components: entries.length,
    withRules: entries.filter((entry) => entry.useWhen?.length && entry.avoidWhen?.length).length,
    withA11y: entries.filter((entry) => entry.accessibility?.length).length,
    variants: variants.length,
    darkVariants: variants.filter((variant) => variant.appearance === 'dark').length,
    categories: new Set(entries.map((entry) => entry.group)).size,
  }
}

// One cell per component, in category order: [group index, title, path].
export function registryCells() {
  return readRegistry().map((entry) => [categoryOrder.indexOf(entry.group), entry.title, entry.path])
}

export const cellGroups = ['Product UI', 'Marketing', 'Building blocks', 'Templates', 'Neobrutalism']

// The rules for one component, straight from its registry.json.
export function rulesFor(componentPath) {
  const entry = readRegistry().find((item) => item.path === componentPath)
  if (!entry) {
    return null
  }
  return {
    id: entry.name,
    title: entry.title,
    useWhen: entry.useWhen ?? [],
    avoidWhen: entry.avoidWhen ?? [],
    accessibility: entry.accessibility ?? [],
    variants: (entry.variants ?? []).length,
  }
}

// E: each scene is a real search; `matches` are cell indexes of every
// component the search returns (score > 0), `pick` the one installed.
export function searchScene(query, pickPath) {
  const entries = readRegistry()
  const indexOf = new Map(entries.map((entry, index) => [entry.path, index]))
  const all = entries
    .map((entry) => ({ entry, score: score(entry, query) }))
    .filter(({ score: value }) => value > 0)
    .sort((a, b) => b.score - a.score)
  const top = all.slice(0, 3).map(({ entry }) => entry)
  return {
    query,
    total: all.length,
    matches: all.map(({ entry }) => indexOf.get(entry.path)),
    top: top.map((entry) => ({ id: entry.name, title: entry.title, index: indexOf.get(entry.path) })),
    pick: indexOf.get(pickPath),
    rules: rulesFor(pickPath),
  }
}
