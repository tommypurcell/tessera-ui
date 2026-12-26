import fs from 'node:fs'
import path from 'node:path'

import matter from 'gray-matter'

import { getExampleSites } from '../data/example-sites.js'
import { getIosPieces, iosTypeLabels } from './ios-registry.js'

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
        // Pro comes from the registry tier (source of truth), or the older
        // frontmatter flag.
        pro: data.pro === true || getRegistryEntry(category, slug)?.tier === 'pro',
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

// Site search (the header dialog). Every item carries its group (`kind`:
// component, swiftui or page), a short type label shown on the right, and a
// small thumbnail where one exists. Shipped with every page, so keep it lean.
export function getSearchItems() {
  const componentItems = collections.flatMap((category) =>
    getCollection(category).map((component) => ({
      kind: 'component',
      title: component.title,
      description: component.description,
      href: `/components/${category}/${component.slug}`,
      type: collectionTitles[category] ?? 'Component',
      terms: component.terms,
      thumb: component.thumbnails?.light ?? component.thumbnails?.dark ?? null,
      thumbDark: component.thumbnails?.dark ?? null,
    })),
  )
  const iosItems = getIosPieces().map((piece) => ({
    kind: 'swiftui',
    title: piece.title,
    description: piece.description,
    href: `/ios/${piece.slug}`,
    type: iosTypeLabels[piece.type] ?? 'SwiftUI',
    terms: ['swiftui', 'ios', ...piece.tags],
    thumb: piece.preview.poster,
    thumbDark: null,
  }))
  const siteItems = getExampleSites().map((site) => ({
    kind: 'page',
    title: site.title,
    description: site.summary,
    href: site.route,
    type: 'Example website',
    terms: ['example', 'website', 'site', site.category],
    thumb: site.thumbnail?.light ?? null,
    thumbDark: site.thumbnail?.dark ?? null,
  }))
  const toolItems = getTools()
    .filter((tool) => tool.href)
    .map((tool) => ({
      kind: 'page',
      title: tool.title,
      description: tool.description,
      href: tool.href,
      type: 'Tool',
      terms: ['tool'],
      thumb: null,
      thumbDark: null,
    }))
  const blogItems = getBlogPosts().map((post) => ({
    kind: 'page',
    title: post.title,
    description: post.description,
    href: `/blog/${post.slug}`,
    type: 'Article',
    terms: post.terms,
    thumb: null,
    thumbDark: null,
  }))

  const docItems = getDocs().map((doc) => ({
    title: doc.title,
    description: doc.description,
    href: doc.href,
    type: 'Docs',
    terms: ['docs', 'documentation'],
  }))

  return [...componentItems, ...iosItems, ...siteItems, ...toolItems, ...blogItems, ...docItems]
}

// The public URL of the file getExampleMarkup reads (same fallback to 1.html).
export function getExampleSrc(category, slug, index, dark) {
  const filename = `${index}${dark ? '-dark' : ''}.html`
  const hasFile = fs.existsSync(path.join(process.cwd(), 'public', 'examples', category, slug, filename))
  return `/examples/${category}/${slug}/${hasFile ? filename : '1.html'}`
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
  // Pro TSX may not be in this checkout (it lives in the private repo).
  return fs.existsSync(tsxSourcePath) ? fs.readFileSync(tsxSourcePath, 'utf8').trim() : null
}

export function getRegistryEntry(category, slug) {
  const registryFilePath = path.join(registryRoot, category, slug, 'registry.json')
  return fs.existsSync(registryFilePath) ? JSON.parse(fs.readFileSync(registryFilePath, 'utf8')) : null
}

// The agent-map sections (registry/sections.json) with how many components each holds,
// counted from every registry.json's `section` field.
export function getSectionsWithCounts() {
  const { sections } = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'registry', 'sections.json'), 'utf8'))
  const componentCountBySection = new Map()
  for (const category of collections) {
    const categoryDirectory = path.join(registryRoot, category)
    if (!fs.existsSync(categoryDirectory)) {
      continue
    }
    for (const slug of fs.readdirSync(categoryDirectory)) {
      const registryEntry = getRegistryEntry(category, slug)
      if (registryEntry?.section) {
        componentCountBySection.set(registryEntry.section, (componentCountBySection.get(registryEntry.section) ?? 0) + 1)
      }
    }
  }
  return sections.map((section) => ({ ...section, componentCount: componentCountBySection.get(section.id) ?? 0 }))
}

// Sidebar data: names and links only, so pages don't ship every MDX body.
export function getSidebarGroups() {
  return getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    components: getCollection(category).map(({ slug, title, pro }) => ({ slug, title, pro })),
  }))
}

// Free and Pro counts for /pricing, read from registry tiers at build time.
export function getTierCounts() {
  const entries = collections.flatMap((category) => {
    const directory = path.join(registryRoot, category)
    if (!fs.existsSync(directory)) {
      return []
    }
    return fs
      .readdirSync(directory)
      .map((slug) => getRegistryEntry(category, slug))
      .filter(Boolean)
  })
  const pro = entries.filter((entry) => entry.tier === 'pro').length
  return { total: entries.length, pro, free: entries.length - pro }
}
