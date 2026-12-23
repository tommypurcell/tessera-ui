import {
  collectionTitles,
  getCollection,
  getCollectionNames,
  getComponent,
  getExampleMarkup,
  getRegistryEntry,
} from '../../../../../src/lib/content'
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
  const variants = component.components
    .map((variant, position) => {
      const html = getExampleMarkup(category, slug, position + 1, false)
      return `### ${variant.title}\n\n${variant.description ?? ''}\n\n\`\`\`html\n${html}\n\`\`\`\n`
    })
    .join('\n')

  const markdown = [
    `# ${component.title}`,
    component.description,
    `Collection: ${collectionTitles[category] ?? category} · Page: ${absoluteUrl(`/components/${category}/${slug}`)}`,
    `## Installation\n\n\`\`\`sh\nnpx tessera-ui@latest add ${category}-${slug}\n\`\`\``,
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
