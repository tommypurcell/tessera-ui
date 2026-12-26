import {
  collectionTitles,
  getCollection,
  getCollectionNames,
  getComponent,
  getExampleMarkup,
  getRegistryEntry,
} from '../../../../../src/lib/content'
import { PRO_REPOSITORY_URL, proSourceLocked } from '../../../../../src/lib/pricing'
import { absoluteUrl } from '../../../../../src/lib/site'

export const dynamic = 'force-static'

export function generateStaticParams() {
  return getCollectionNames().flatMap((category) =>
    getCollection(category).map((component) => ({ category: String(category), slug: String(component.slug) })),
  )
}

function list(title, items) {
  return items?.length ? `## ${title}\n\n${items.map((item) => `- ${item}`).join('\n')}\n` : ''
}

// The component page as Markdown, for pasting into a coding agent.
export async function GET(_request, { params }) {
  const { category, slug } = await params
  const component = getComponent(category, slug)
  const entry = getRegistryEntry(category, slug)
  // A Pro piece on sale: the variants are described, but its code is not here.
  const isProLocked = proSourceLocked && (entry?.tier === 'pro' || component.pro === true)
  const variants = component.components
    .map((variant, position) => {
      const heading = `### ${variant.title}\n\n${variant.description ?? ''}\n`
      if (isProLocked) {
        return heading
      }
      const html = getExampleMarkup(category, slug, position + 1, false)
      return `${heading}\n\`\`\`html\n${html}\n\`\`\`\n`
    })
    .join('\n')
  const installation = isProLocked
    ? `## Installation\n\nPro component. Get Tessera Pro at ${absoluteUrl('/pricing')}; buyers find the source in ${PRO_REPOSITORY_URL} under \`registry/components/${category}/${slug}\`.`
    : `## Installation\n\n\`\`\`sh\nnpx tessera-ui@latest add ${category}-${slug}\n\`\`\``

  const markdown = [
    `# ${component.title}`,
    component.description,
    `Collection: ${collectionTitles[category] ?? category} · Page: ${absoluteUrl(`/components/${category}/${slug}`)}`,
    installation,
    list('When to use', entry?.useWhen),
    list('When not to use', entry?.avoidWhen),
    list('Accessibility', entry?.accessibility),
    entry?.responsiveBehavior && `## Responsive behavior\n\n${entry.responsiveBehavior}`,
    `## Variants\n\n${variants}`,
  ]
    .filter(Boolean)
    .map((block) => block.trim())
    .join('\n\n')

  return new Response(markdown, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
