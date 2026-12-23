import fs from 'node:fs'
import path from 'node:path'

import matter from 'gray-matter'

const contentRoot = path.join(process.cwd(), 'src', 'content')
const metadataPath = path.join(process.cwd(), 'src', 'data', 'git-metadata.json')
const registryRoot = path.join(process.cwd(), 'registry', 'components')
const collections = [
  'application',
  'marketing',
  'neobrutalism',
  'templates',
  'building-blocks',
]

export const collectionTitles = {
  application: 'Product UI',
  marketing: 'Marketing',
  neobrutalism: 'Neobrutalism',
  templates: 'Templates',
  'building-blocks': 'Building Blocks',
}

function readDirectory(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name)
    return entry.isDirectory()
      ? readDirectory(entryPath)
      : entry.name.endsWith('.mdx')
        ? [entryPath]
        : []
  })
}

function readMetadata() {
  return JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
}

function toIsoDate(value) {
  if (!value) {
    return null
  }
  return new Date(value).toISOString()
}

function sortByTitle(items) {
  return [...items].sort((a, b) => a.title.localeCompare(b.title))
}

let screenshotsByComponent

// First light and dark screenshot of a component, for cards. Screenshots are
// keyed by the registry entry name, which is not always the slug.
function getThumbnails(category, slug) {
  if (!screenshotsByComponent) {
    const manifestPath = path.join(process.cwd(), 'public', 'screenshots', 'manifest.json')
    const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { screenshots: [] }
    screenshotsByComponent = new Map()
    for (const screenshot of manifest.screenshots) {
      const entry = screenshotsByComponent.get(screenshot.componentId) ?? {}
      entry[screenshot.appearance] ??= screenshot.url
      screenshotsByComponent.set(screenshot.componentId, entry)
    }
  }
  const registryFilePath = path.join(registryRoot, category, slug, 'registry.json')
  const name = fs.existsSync(registryFilePath) ? JSON.parse(fs.readFileSync(registryFilePath, 'utf8')).name : slug
  return screenshotsByComponent.get(name) ?? null
}

export function getCollectionNames() {
  return collections
}

export function getCollection(category) {
  if (!collections.includes(category)) {
    return []
  }

  const metadata = readMetadata()
  const directory = path.join(contentRoot, 'collection', category)

  return sortByTitle(
    readDirectory(directory).map((filePath) => {
      const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
      const slug = data.slug ?? path.basename(filePath, '.mdx')
      const updated = metadata[`${category}/${slug}`]

      return {
        ...data,
        category,
        slug,
        thumbnails: getThumbnails(category, slug),
        components: data.components ?? [],
        terms: data.terms ?? [],
        content,
        updated: updated ? { ...updated, date: toIsoDate(updated.date) } : null,
      }
    }),
  )
}

export function getComponent(category, slug) {
  return getCollection(category).find((component) => component.slug === slug) ?? null
}

export function getBlogPosts() {
  const directory = path.join(contentRoot, 'blog')

  return readDirectory(directory)
    .map((filePath) => {
      const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
      return {
        ...data,
        slug: data.slug ?? path.basename(filePath, '.mdx'),
        pubDate: toIsoDate(data.pubDate),
        updatedDate: toIsoDate(data.updatedDate ?? data.pubDate),
        terms: data.terms ?? [],
        content,
      }
    })
    .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
}

export function getBlogPost(slug) {
  return getBlogPosts().find((post) => post.slug === slug) ?? null
}

export function docHref(slug) {
  return slug === 'introduction' ? '/docs' : `/docs/${slug}`
}

// Docs pages in reading order. The introduction is served at /docs.
export function getDocs() {
  const directory = path.join(contentRoot, 'docs')

  return readDirectory(directory)
    .map((filePath) => {
      const { data, content } = matter(fs.readFileSync(filePath, 'utf8'))
      const slug = path.basename(filePath, '.mdx')
      return { ...data, slug, href: docHref(slug), content }
    })
    .sort((a, b) => a.order - b.order)
}

export function getDoc(slug) {
  return getDocs().find((doc) => doc.slug === slug) ?? null
}

export function headingId(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// The ## and ### headings of a Markdown body, skipping fenced code.
export function getHeadings(content) {
  const headings = []
  let isInFence = false
  for (const line of content.split('\n')) {
    if (line.startsWith('```')) {
      isInFence = !isInFence
    }
    const match = isInFence ? null : line.match(/^(##|###) (.+)$/)
    if (match) {
      const label = match[2].replace(/`/g, '')
      headings.push({ id: headingId(label), label, depth: match[1].length })
    }
  }
  return headings
}

export function getTools() {
  const toolsPath = path.join(process.cwd(), 'src', 'data', 'tools.json')
  return JSON.parse(fs.readFileSync(toolsPath, 'utf8'))
}

export function getSearchItems() {
  const componentItems = collections.flatMap((category) =>
    getCollection(category).map((component) => ({
      title: component.title,
      description: component.description,
      href: `/components/${category}/${component.slug}`,
      type: 'Component',
      terms: component.terms,
    })),
  )
  const blogItems = getBlogPosts().map((post) => ({
    title: post.title,
    description: post.description,
    href: `/blog/${post.slug}`,
    type: 'Article',
    terms: post.terms,
  }))

  const docItems = getDocs().map((doc) => ({
    title: doc.title,
    description: doc.description,
    href: doc.href,
    type: 'Docs',
    terms: ['docs', 'documentation'],
  }))

  return [...componentItems, ...blogItems, ...docItems]
}

export function getExampleMarkup(category, slug, index, dark) {
  const filename = `${index}${dark ? '-dark' : ''}.html`
  const filePath = path.join(process.cwd(), 'public', 'examples', category, slug, filename)
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf8').trim()
  }

  const fallbackPath = path.join(process.cwd(), 'public', 'examples', category, slug, '1.html')
  return fs.existsSync(fallbackPath) ? fs.readFileSync(fallbackPath, 'utf8').trim() : ''
}

export function getRegistryTsxSource(category, slug, index, dark) {
  const registryFilePath = path.join(registryRoot, category, slug, 'registry.json')

  if (!fs.existsSync(registryFilePath)) {
    return null
  }

  const registryEntry = JSON.parse(fs.readFileSync(registryFilePath, 'utf8'))
  const expectedHtmlFilename = `${index}${dark ? '-dark' : ''}.html`
  const registryVariant =
    registryEntry.variants.find(({ source }) => source.html.endsWith(expectedHtmlFilename)) ??
    registryEntry.variants[index - 1] ??
    registryEntry.variants[0]

  if (!registryVariant) {
    return null
  }

  const tsxSourcePath = path.resolve(path.dirname(registryFilePath), registryVariant.source.tsx)
  return fs.readFileSync(tsxSourcePath, 'utf8').trim()
}

export function getRegistryEntry(category, slug) {
  const registryFilePath = path.join(registryRoot, category, slug, 'registry.json')
  return fs.existsSync(registryFilePath) ? JSON.parse(fs.readFileSync(registryFilePath, 'utf8')) : null
}

// Sidebar data: names and links only, so pages don't ship every MDX body.
export function getSidebarGroups() {
  return getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    components: getCollection(category).map(({ slug, title }) => ({ slug, title })),
  }))
}
