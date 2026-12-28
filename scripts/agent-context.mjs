// The agent map, in three layers (the ICM method): an agent reads only as deep as it needs.
//
//   /llms.txt                          Layer 0: what Tessera is, the sections, how to install.
//   /context/<section>.md              Layer 1: one line per component in that section.
//   /context/<section>/<component>.md  Layer 2: the full contract for one component.
//
// Built by scripts/build-agent-registry.mjs from registry/sections.json and the component
// manifests, so every fact still lives in one registry.json. Never edit the output by hand.
import fs from 'node:fs'
import path from 'node:path'

const TIER_LABELS = { free: 'Free (MIT)', pro: 'Pro' }

export function readSections(projectRoot) {
  const sectionsPath = path.join(projectRoot, 'registry', 'sections.json')
  return JSON.parse(fs.readFileSync(sectionsPath, 'utf8')).sections
}

const layerOnePath = (sectionId) => `/context/${sectionId}.md`
const layerTwoPath = (sectionId, componentId) => `/context/${sectionId}/${componentId}.md`

// The first sentence keeps Layer 1 lines short; the full text is in Layer 2.
function firstSentence(text) {
  const sentenceMatch = text.match(/^.+?[.!?](?=\s|$)/)
  return sentenceMatch ? sentenceMatch[0] : text
}

function bulletList(lines) {
  return lines.map((line) => `- ${line}`).join('\n')
}

// The docs pages (src/content/docs/*.mdx), in reading order, as Markdown links.
function buildDocsLines(siteUrl) {
  const docsDirectory = path.join(process.cwd(), 'src', 'content', 'docs')
  if (!fs.existsSync(docsDirectory)) {
    return []
  }
  const docs = fs
    .readdirSync(docsDirectory)
    .filter((filename) => filename.endsWith('.mdx'))
    .map((filename) => {
      const fileText = fs.readFileSync(path.join(docsDirectory, filename), 'utf8')
      const frontmatterText = fileText.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
      const readField = (fieldName) => frontmatterText.match(new RegExp(`^${fieldName}:\\s*(.+)$`, 'm'))?.[1].trim()
      return {
        slug: filename.replace(/\.mdx$/, ''),
        title: readField('title'),
        description: readField('description'),
        order: Number(readField('order') ?? 99),
      }
    })
    .sort((first, second) => first.order - second.order)
  return [
    '## Docs',
    '',
    // The introduction is the /docs index page, so its Markdown sits at /docs/markdown.md.
    ...docs.map(({ slug, title, description }) => `- [${title}](${siteUrl}/docs/${slug === 'introduction' ? '' : `${slug}/`}markdown.md): ${description}`),
    `- [Agent map](${siteUrl}/docs/agents): how these files are organised.`,
    '',
  ]
}

function buildLayerZero({ sections, manifestsBySection, componentCount, iosPieceCount, siteUrl }) {
  const sectionRows = sections.map(({ id, title, goHereWhen }) => {
    const sectionCount = manifestsBySection.get(id).length
    return `| [${title}](${siteUrl}${layerOnePath(id)}) | ${goHereWhen} | ${sectionCount} |`
  })
  sectionRows.push(
    `| [SwiftUI (iOS)](${siteUrl}/llms-ios.txt) | You are building an iPhone app in SwiftUI: animations, components and screens with Swift source. | ${iosPieceCount} |`,
  )

  return [
    '# Tessera UI',
    '',
    `> ${componentCount} copy-and-own Tailwind components (HTML and React/TSX) and ${iosPieceCount} SwiftUI pieces. Install one with \`npx tessera-ui add <component-id>\`; the source lands in the project to edit.`,
    '',
    '## How to find a component',
    '',
    'Read only as deep as you need:',
    '',
    '1. This file: pick the section that matches the job.',
    '2. The section map (`/context/<section>.md`): one line per component with when to use it.',
    '3. The component contract (`/context/<section>/<component-id>.md`): install command, variants, use and avoid when, props, dependencies.',
    '',
    'Or search by intent: `npx tessera-ui search "what you need"`.',
    '',
    '## Sections',
    '',
    '| Section | Go here when | Components |',
    '|---|---|---|',
    ...sectionRows,
    '',
    'Style sets: component ids starting `neobrutalism-` share a neobrutalist look; ids starting `building-blocks-` are small atoms to build with.',
    '',
    ...buildDocsLines(siteUrl),
    '## Install',
    '',
    '- First time in a project: `npx tessera-ui@latest init`',
    '- Inspect: `npx tessera-ui info <component-id>`',
    '- Install: `npx tessera-ui add <component-id> --variant <variant-id> --yes`',
    '- Validate: `npx tessera-ui validate <component-id>`',
    `- Full agent guide: ${siteUrl}/SKILL.md`,
    '',
    '## Tiers',
    '',
    `Free components are MIT. Pro components are part of Tessera Pro (${siteUrl}/pricing). Every line in a section map says which.`,
    '',
    '## Machine-readable',
    '',
    `- Registry index: ${siteUrl}/registry.json (every component with its section and tier)`,
    `- Component manifest: ${siteUrl}/registry/components/<component-id>.json`,
    `- Sections: the table above; the same list is in each manifest's \`section\` field.`,
  ].join('\n')
}

function buildLayerOne({ id, title, goHereWhen }, sectionManifests, siteUrl) {
  const componentLines = sectionManifests.map(({ id: componentId, title: componentTitle, summary, tier, intent }) => {
    const useWhen = intent.useFor[0] ? ` Use when: ${intent.useFor[0]}` : ''
    return `[\`${componentId}\`](${siteUrl}${layerTwoPath(id, componentId)}): ${componentTitle} (${TIER_LABELS[tier]}). ${firstSentence(summary)}${useWhen}`
  })

  return [
    `# ${title}`,
    '',
    `Go here when: ${goHereWhen}`,
    '',
    `${sectionManifests.length} components. Open one's contract before installing it. Back to all sections: ${siteUrl}/llms.txt`,
    '',
    bulletList(componentLines),
  ].join('\n')
}

function describeProp({ name, type, required, default: defaultValue, description }) {
  const requirement = required ? 'required' : `optional, default ${defaultValue}`
  return `\`${name}\` (${type}, ${requirement}): ${description}`
}

function buildLayerTwo(manifest, section, sectionOfComponent, siteUrl) {
  const { id, title, summary, tier, page, requirements, intent, variants, inputs, dependencies, behavior, accessibility, access, files } = manifest
  // A Pro manifest with its source withheld (Pro on sale): say how to get it instead.
  const isSourceWithheld = tier === 'pro' && files.length === 0
  const firstVariantId = variants[0].id
  const variantFlag = variants.length > 1 ? ` --variant ${firstVariantId}` : ''
  const relatedLines = dependencies.components
    .filter((relatedId) => sectionOfComponent.has(relatedId))
    .map((relatedId) => `[\`${relatedId}\`](${siteUrl}${layerTwoPath(sectionOfComponent.get(relatedId), relatedId)})`)

  const lines = [
    `# ${title} (\`${id}\`)`,
    '',
    `Section: [${section.title}](${siteUrl}${layerOnePath(section.id)}) · Tier: ${TIER_LABELS[tier]} · Frameworks: ${requirements.frameworks.join(', ')}${page ? ` · Page: ${siteUrl}${page}` : ''}`,
    '',
    summary,
    '',
    '## Install',
    '',
    ...(isSourceWithheld ? [access.note] : ['```sh', `npx tessera-ui add ${id}${variantFlag} --yes`, '```']),
    '',
    '## Use when',
    '',
    bulletList(intent.useFor),
    '',
    '## Avoid when',
    '',
    bulletList(intent.doNotUseFor),
    '',
    '## Variants',
    '',
    bulletList(
      variants.map(({ id: variantId, title: variantTitle, appearance, summary: variantSummary }) => {
        const hasAppearanceInTitle = variantTitle.toLowerCase().includes(appearance)
        return `\`${variantId}\`: ${variantTitle}${hasAppearanceInTitle ? '' : ` (${appearance})`}. ${variantSummary}`
      }),
    ),
  ]

  if (inputs.props.length > 0) {
    lines.push('', '## Props (React)', '', bulletList(inputs.props.map(describeProp)))
  }
  lines.push(
    '',
    '## Dependencies',
    '',
    dependencies.npm.length > 0 ? `npm: ${dependencies.npm.join(', ')}` : 'No npm packages.',
  )
  if (relatedLines.length > 0) {
    lines.push('', '## Works well with', '', bulletList(relatedLines))
  }
  lines.push(
    '',
    '## Responsive',
    '',
    behavior.responsive,
    '',
    '## Accessibility',
    '',
    bulletList(accessibility.requirements),
    '',
    `Manifest with every source file: ${siteUrl}/registry/components/${id}.json`,
  )
  return lines.join('\n')
}

// Writes /context/** under publicRoot and returns the Layer 0 text for llms.txt.
export function buildAgentContext({ manifests, sections, iosPieceCount, siteUrl, publicRoot }) {
  const manifestsBySection = new Map(sections.map(({ id }) => [id, []]))
  for (const manifest of manifests) {
    manifestsBySection.get(manifest.section).push(manifest)
  }
  for (const sectionManifests of manifestsBySection.values()) {
    sectionManifests.sort((first, second) => first.title.localeCompare(second.title))
  }
  const sectionOfComponent = new Map(manifests.map(({ id, section }) => [id, section]))

  const contextRoot = path.join(publicRoot, 'context')
  fs.rmSync(contextRoot, { recursive: true, force: true })
  for (const section of sections) {
    const sectionManifests = manifestsBySection.get(section.id)
    fs.mkdirSync(path.join(contextRoot, section.id), { recursive: true })
    fs.writeFileSync(path.join(contextRoot, `${section.id}.md`), `${buildLayerOne(section, sectionManifests, siteUrl)}\n`)
    for (const manifest of sectionManifests) {
      fs.writeFileSync(
        path.join(contextRoot, section.id, `${manifest.id}.md`),
        `${buildLayerTwo(manifest, section, sectionOfComponent, siteUrl)}\n`,
      )
    }
  }

  return buildLayerZero({ sections, manifestsBySection, componentCount: manifests.length, iosPieceCount, siteUrl })
}
