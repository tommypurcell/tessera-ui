import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import matter from 'gray-matter'

import { componentRegistrySchema } from '../src/lib/registry-schema.js'

const projectRoot = process.cwd()
const registryRoot = path.join(projectRoot, 'registry', 'components')
const outputRoot = path.join(projectRoot, 'public', 'registry')
const selectedCategories = process.argv.slice(2)
const publicSiteUrl = 'https://www.tessera-ui.com'

const universalProps = [
  {
    name: 'className',
    type: 'string',
    required: false,
    default: 'undefined',
    description: 'Adds classes to the outer container.',
    example: '"my-component"',
  },
  {
    name: 'children',
    type: 'ReactNode',
    required: false,
    default: 'original component content',
    description: 'Replaces the default content while preserving the outer container.',
    example: '<CustomContent />',
  },
  {
    name: 'renderContent',
    type: '(defaultContent: ReactNode) => ReactNode',
    required: false,
    default: 'undefined',
    description: 'Transforms or wraps the original content without copying its internal markup.',
    example: '(content) => <section>{content}</section>',
  },
  {
    name: 'before',
    type: 'ReactNode',
    required: false,
    default: 'undefined',
    description: 'Renders immediately before the main content.',
    example: '<Announcement />',
  },
  {
    name: 'after',
    type: 'ReactNode',
    required: false,
    default: 'undefined',
    description: 'Renders immediately after the main content.',
    example: '<FooterNote />',
  },
  {
    name: 'state',
    type: "'default' | 'loading' | 'empty' | 'error'",
    required: false,
    default: "'default'",
    description: 'Selects an explicit application state.',
    example: '"loading"',
  },
  {
    name: 'loadingContent',
    type: 'ReactNode',
    required: false,
    default: 'accessible loading message',
    description: 'Overrides the content shown in the loading state.',
    example: '<Spinner />',
  },
  {
    name: 'emptyContent',
    type: 'ReactNode',
    required: false,
    default: 'empty-state message',
    description: 'Overrides the content shown in the empty state.',
    example: '<EmptyState />',
  },
  {
    name: 'errorContent',
    type: 'ReactNode',
    required: false,
    default: 'accessible error message',
    description: 'Overrides the content shown in the error state.',
    example: '<ErrorState />',
  },
]

const knownSemanticProps = [
  ['messages', 'ChatMessage[]', 'default conversation', 'Conversation messages to render.', 'messages'],
  ['items', 'NavigationItem[]', 'none', 'Navigation items to render.', 'items'],
  ['signals', 'Signal[]', 'default signals', 'Signals displayed by the marquee.', 'signals'],
  ['message', 'string', 'default message', 'Primary transcript message.', 'message'],
  [
    'supportingMessage',
    'string',
    'default supporting message',
    'Secondary transcript message.',
    'supportingMessage',
  ],
  ['brand', 'ReactNode', '"Workspace"', 'Brand content displayed above navigation.', '"Acme"'],
  [
    'searchLabel',
    'string',
    '"Search navigation"',
    'Accessible label for the navigation search field.',
    '"Search projects"',
  ],
  [
    'searchPlaceholder',
    'string',
    '"Search"',
    'Placeholder shown in the navigation search field.',
    '"Find a project"',
  ],
  [
    'navigationLabel',
    'string',
    '"Primary navigation"',
    'Accessible label for the navigation region.',
    '"Workspace navigation"',
  ],
  ['label', 'string', 'none', 'Primary label text for the stat.', '"Active users"', 'application-stat-tile'],
  ['value', 'string | number', 'none', 'The value to display.', '"8,412"', 'application-stat-tile'],
  ['label', 'string', 'none', 'Label text shown above the field.', '"Email address"', 'application-form-row'],
  [
    'delta',
    "{ value: string; direction: 'up' | 'down' | 'flat' }",
    'undefined',
    'Optional trend indicator shown alongside the value.',
    '{ value: "12.4%", direction: "up" }',
    'application-stat-tile',
  ],
  ['icon', 'ReactNode', 'undefined', 'Optional icon rendered above the value.', '<TrendIcon />'],
  ['title', 'string', 'none', 'Heading text for the toolbar or section.', '"Team members"', 'application-toolbar'],
  [
    'description',
    'string',
    'undefined',
    'Supporting text shown under the title.',
    '"Manage workspace access."',
    'application-toolbar',
  ],
  [
    'actions',
    "{ text: string; onClick?: () => void; variant?: 'primary' | 'secondary'; disabled?: boolean }[]",
    '[]',
    'Action buttons rendered on the toolbar.',
    '[{ "text": "Invite member", "variant": "primary" }]',
    'application-toolbar',
  ],
  [
    'htmlFor',
    'string',
    'auto-generated id',
    'Associates the label with a specific control id.',
    '"email"',
    'application-form-row',
  ],
  [
    'helpText',
    'string',
    'undefined',
    'Supporting text shown under the control.',
    '"As it appears on your ID."',
    'application-form-row',
  ],
  [
    'error',
    'string',
    'undefined',
    'Error message shown under the control; also sets aria-invalid.',
    '"Enter a valid email address."',
    'application-form-row',
  ],
  [
    'required',
    'boolean',
    'false',
    'Shows a required-field indicator next to the label.',
    'true',
    'application-form-row',
  ],
  [
    'value',
    'File[]',
    'undefined',
    'Selected files. Pass this to run the uploader as a controlled component.',
    '[]',
    'application-file-uploaders',
  ],
  [
    'onChange',
    '(files: File[]) => void',
    'undefined',
    'Called with the full updated file list whenever files are picked or dropped.',
    '(files) => setFiles(files)',
    'application-file-uploaders',
  ],
  [
    'multiple',
    'boolean',
    'true',
    'Allows more than one file to be selected at a time.',
    'false',
    'application-file-uploaders',
  ],
]

// Keyed by `name` (applies everywhere that name isn't scoped) or `name:componentName` (applies
// only to that component) — compound keys let the same prop name be required on one component
// and optional on another, e.g. `value` is required on stat-tile but optional on file-uploaders.
const requiredSemanticProps = new Set(['label', 'title', 'value:application-stat-tile'])

function getSelectedCategories() {
  if (selectedCategories.length === 0) {
    return null
  }

  return new Set(selectedCategories)
}

function findRegistryFiles(directoryPath) {
  return fs.readdirSync(directoryPath, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directoryPath, entry.name)
    return entry.isDirectory()
      ? findRegistryFiles(entryPath)
      : entry.name === 'registry.json'
        ? [entryPath]
        : []
  })
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function publicUrl(relativePath) {
  return `/${relativePath.split(path.sep).join('/')}`
}

function screenshotUrl(componentName, variantId) {
  return `${publicSiteUrl}/screenshots/components/${componentName}/${variantId}.jpg`
}

function inferVariantProps(registryDirectory, componentName, variant) {
  const source = fs.readFileSync(path.resolve(registryDirectory, variant.source.tsx), 'utf8')

  if (source.includes("export type TesseraComponentState = 'default'")) {
    return universalProps
  }

  const props = []

  if (source.includes('className')) {
    props.push(universalProps[0])
  }
  if (/\bchildren\??\s*[=:]/.test(source)) {
    props.push({
      ...universalProps[1],
      description: 'Supplies or replaces the component content supported by this variant.',
    })
  }

  for (const [name, type, defaultValue, description, example, onlyForComponent] of knownSemanticProps) {
    // Some names (label, value, ...) mean different things on different components — scope the
    // entry to a specific component so unrelated components don't inherit the wrong type/docs.
    if (onlyForComponent && onlyForComponent !== componentName) {
      continue
    }
    if (new RegExp(`\\b${name}\\??\\s*[:},]`).test(source)) {
      const isMarkedOptional = new RegExp(`\\b${name}\\?\\s*:`).test(source)
      const isRequiredByDefault =
        name === 'items' ||
        requiredSemanticProps.has(name) ||
        requiredSemanticProps.has(`${name}:${componentName}`)
      props.push({
        name,
        type,
        required: isRequiredByDefault && !isMarkedOptional,
        default: defaultValue,
        description,
        example,
      })
    }
  }

  if (source.includes('HTMLAttributes<')) {
    props.push({
      name: 'htmlAttributes',
      type: 'HTMLAttributes<HTMLElement>',
      required: false,
      default: 'undefined',
      description: 'Standard attributes and event handlers accepted by the rendered root element.',
      example: '{ "aria-label": "Example" }',
    })
  }

  return props
}

function buildSourceArtifact(registryDirectory, componentName, variant) {
  const files = []

  for (const [format, sourcePath] of Object.entries(variant.source)) {
    const absoluteSourcePath = path.resolve(registryDirectory, sourcePath)
    const content = fs.readFileSync(absoluteSourcePath, 'utf8')
    const filename = `${variant.id}.${format}`
    const relativePath = path.join('registry', 'files', componentName, filename)
    const outputPath = path.join(projectRoot, 'public', relativePath)

    fs.mkdirSync(path.dirname(outputPath), { recursive: true })
    fs.writeFileSync(outputPath, content)
    files.push({
      format,
      path: relativePath.replace(/^registry\//, ''),
      url: publicUrl(relativePath),
      sha256: sha256(content),
    })
  }

  return files
}

function toManifest(registryEntry, registryDirectory) {
  const variantFiles = registryEntry.variants.map((variant) => {
    const props = inferVariantProps(registryDirectory, registryEntry.name, variant)
    const supportsApplicationStates = props.some((prop) => prop.name === 'state')

    return {
      id: variant.id,
      title: variant.title,
      summary: variant.description,
      appearance: variant.appearance,
      states: supportsApplicationStates
        ? [...new Set([...variant.states, 'loading', 'empty', 'error'])]
        : variant.states,
      accessibility: variant.accessibility,
      props,
      screenshotUrl: screenshotUrl(registryEntry.name, variant.id),
      files: buildSourceArtifact(registryDirectory, registryEntry.name, variant),
    }
  })
  const files = variantFiles.flatMap((variant) =>
    variant.files.map((file) => ({ ...file, variant: variant.id })),
  )
  const states = [...new Set(variantFiles.flatMap((variant) => variant.states))]
  const collectionProps = new Map()

  for (const variant of variantFiles) {
    for (const prop of variant.props) {
      const existing = collectionProps.get(prop.name)

      if (existing) {
        existing.variants.push(variant.id)
      } else {
        collectionProps.set(prop.name, { ...prop, variants: [variant.id] })
      }
    }
  }

  return {
    $schema: '/registry/schema/component-v1.json',
    id: registryEntry.name,
    version: '1.0.0',
    title: registryEntry.title,
    summary: registryEntry.description,
    category: registryEntry.category,
    intent: {
      useFor: registryEntry.useWhen,
      doNotUseFor: registryEntry.avoidWhen,
    },
    requirements: {
      frameworks: registryEntry.frameworks,
      styling: registryEntry.styling,
      clientComponent: registryEntry.frameworks.includes('react'),
    },
    inputs: {
      props: [...collectionProps.values()],
      note: 'Each prop lists the variants that support it. Omitting optional props preserves the original component UI.',
    },
    behavior: {
      states,
      responsive: registryEntry.responsiveBehavior,
    },
    accessibility: {
      requirements: registryEntry.accessibility,
    },
    dependencies: {
      npm: registryEntry.dependencies,
      components: registryEntry.compatibleWith,
      conflicts: [],
    },
    variants: variantFiles,
    files,
    installation: {
      command: `npx tessera-ui add ${registryEntry.name}`,
      requiresVariantSelection: variantFiles.length > 1,
      steps: ['Select a source variant.', 'Copy source files into the configured component directory.', 'Install declared dependencies.', 'Run component validation.'],
    },
    validation: {
      command: `npx tessera-ui validate ${registryEntry.name}`,
      checks: ['source-files', 'destination-conflicts', 'dependencies', 'project-configuration'],
    },
    examples: variantFiles.map((variant) => ({
      name: variant.id,
      title: variant.title,
      sourceFiles: variant.files,
    })),
    provenance: registryEntry.source ?? {
      license: 'Project source',
      notice: 'Original component source is retained in this repository.',
    },
  }
}

function componentSchema() {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: '/registry/schema/component-v1.json',
    title: 'Tessera UI Component Manifest',
    type: 'object',
    required: [
      'id',
      'version',
      'summary',
      'intent',
      'requirements',
      'inputs',
      'dependencies',
      'variants',
      'files',
      'installation',
      'validation',
    ],
    properties: {
      id: { type: 'string', pattern: '^[a-z0-9-]+$' },
      version: { type: 'string' },
      summary: { type: 'string' },
      intent: { type: 'object', required: ['useFor', 'doNotUseFor'] },
      requirements: { type: 'object', required: ['frameworks', 'styling'] },
      inputs: {
        type: 'object',
        required: ['props', 'note'],
        properties: {
          props: {
            type: 'array',
            items: {
              type: 'object',
              required: [
                'name',
                'type',
                'required',
                'default',
                'description',
                'example',
                'variants',
              ],
            },
          },
          note: { type: 'string' },
        },
      },
      dependencies: { type: 'object', required: ['npm', 'components', 'conflicts'] },
      variants: {
        type: 'array',
        minItems: 1,
        items: { type: 'object', required: ['id', 'props', 'files'] },
      },
      files: { type: 'array', minItems: 1 },
      installation: { type: 'object', required: ['command', 'steps'] },
      validation: { type: 'object', required: ['command', 'checks'] },
    },
  }
}

const collectionTitles = {
  application: 'Product UI',
  marketing: 'Marketing',
  'building-blocks': 'Building Blocks',
  templates: 'Templates',
  neobrutalism: 'Neobrutalism',
}

const commandLines = [
  '- Registry index: `/registry.json`',
  '- Component manifest: `/registry/components/{component-id}.json`',
  '- Source files: URLs listed in each manifest `files` field',
  '- Search locally: `npx tessera-ui search "your intent"`',
  '- Inspect: `npx tessera-ui info {component-id}`',
  '- Install: `npx tessera-ui add {component-id} --variant {variant-id} --yes`',
  '- Validate: `npx tessera-ui validate {component-id}`',
]

const policyLines = [
  '## Decision policy',
  '',
  '1. Search by user intent, page type, responsive need, and accessibility requirement.',
  '2. Read the selected manifest before installation: especially `intent`, `dependencies`, `behavior`, and `accessibility`.',
  '3. Select an explicit variant when a component has multiple options.',
  '4. Run the install plan before writing files; do not overwrite a destination file automatically.',
  '5. Run validation after installation and resolve every reported requirement.',
  '',
  '## Current source model',
  '',
  'HTML source remains canonical for the original catalog. TSX files are supplied where available; a manifest explicitly reports source formats and dependencies so an agent never needs to guess.',
]

function firstSentence(text) {
  const match = text.match(/^.*?[.!?](?=\s|$)/)
  return match ? match[0] : text
}

function bulletGroup(label, items) {
  return items?.length ? [`- ${label}:`, ...items.map((item) => `  - ${item}`)] : []
}

// Docs pages (src/content/docs), in reading order, with their Markdown URLs.
function readDocs() {
  const docsRoot = path.join(projectRoot, 'src', 'content', 'docs')
  if (!fs.existsSync(docsRoot)) {
    return []
  }
  return fs
    .readdirSync(docsRoot)
    .filter((name) => name.endsWith('.mdx'))
    .map((name) => {
      const { data, content } = matter(fs.readFileSync(path.join(docsRoot, name), 'utf8'))
      const slug = path.basename(name, '.mdx')
      return { ...data, content, markdownPath: slug === 'introduction' ? '/docs/markdown.md' : `/docs/${slug}/markdown.md` }
    })
    .sort((a, b) => a.order - b.order)
}

// Components grouped by site collection, in the site's order.
function groupByCollection(manifests, pages) {
  return Object.entries(collectionTitles)
    .map(([category, title]) => ({
      title,
      items: manifests
        .filter((manifest) => pages.get(manifest.id)?.category === category)
        .sort((a, b) => a.title.localeCompare(b.title)),
    }))
    .filter(({ items }) => items.length > 0)
}

function buildInstructionFiles(manifests, pages) {
  const index = manifests.map(
    ({ id, title, summary, category, intent, installation, variants }) => ({
      id,
      title,
      summary,
      category,
      useFor: intent.useFor,
      installCommand: installation.command,
      screenshotUrl: variants[0]?.screenshotUrl,
    }),
  )
  const agentInstructions = [
    '# Tessera UI',
    '',
    'Use the machine-readable registry instead of scraping the website.',
    '',
    ...commandLines,
    '',
    `The registry currently contains ${manifests.length} component collections.`,
    '',
    ...policyLines,
  ].join('\n')

  const docs = readDocs()
  const groups = groupByCollection(manifests, pages)
  const componentLink = (manifest) => {
    const page = pages.get(manifest.id)
    return `- [${manifest.title}](${publicSiteUrl}/components/${page.category}/${page.slug}/markdown.md): ${firstSentence(manifest.summary)}`
  }

  // llms.txt: a short index an agent can read in one request. See llmstxt.org.
  const shortInstructions = [
    '# Tessera UI',
    '',
    `> Tessera UI is a copy-and-own registry of ${manifests.length} Tailwind CSS components for product interfaces and marketing sites. Each component ships as HTML, most also as React TSX with typed props, and each records when to use it, when not to, and its accessibility requirements. The \`tessera-ui\` CLI searches the registry by intent and copies a component's source into your project. Free and open source under the MIT license.`,
    '',
    'Prefer the CLI and the JSON registry over scraping pages. Component links below point to the Markdown version of each page.',
    '',
    '## Docs',
    '',
    ...docs.map((doc) => `- [${doc.title}](${publicSiteUrl}${doc.markdownPath}): ${doc.description}`),
    '',
    '## Agent resources',
    '',
    `- [SKILL.md](${publicSiteUrl}/SKILL.md): The agent skill with the safe workflow for finding, installing and validating components.`,
    `- [llms-full.txt](${publicSiteUrl}/llms-full.txt): The docs and every component's use cases, limits and install command in one file.`,
    `- [Registry index](${publicSiteUrl}/registry.json): Every component id, summary, install command and screenshot URL as JSON.`,
    `- [Manifest schema](${publicSiteUrl}/registry/schema/component-v1.json): The JSON schema each component manifest follows.`,
    `- Component manifest: \`${publicSiteUrl}/registry/components/{component-id}.json\``,
    '',
    '## Commands',
    '',
    ...commandLines.slice(3),
    '',
    ...groups.flatMap(({ title, items }) => [`## ${title}`, '', ...items.map(componentLink), '']),
  ]
    .join('\n')
    .trimEnd()

  // llms-full.txt: the docs in full, then every component's rules.
  const componentSection = (manifest) => {
    const page = pages.get(manifest.id)
    const details = [
      `- Page: ${publicSiteUrl}/components/${page.category}/${page.slug}`,
      `- Install: \`${manifest.installation.command}\``,
      `- Variants: ${manifest.variants.map((variant) => `\`${variant.id}\` (${variant.title})`).join(', ')}`,
      manifest.dependencies.npm.length > 0 && `- npm dependencies: ${manifest.dependencies.npm.join(', ')}`,
      ...bulletGroup('Use for', manifest.intent.useFor),
      ...bulletGroup('Do not use for', manifest.intent.doNotUseFor),
      ...bulletGroup('Accessibility', manifest.accessibility.requirements),
      manifest.behavior.responsive && `- Responsive: ${manifest.behavior.responsive}`,
    ].filter(Boolean)
    return [`### ${manifest.title} (\`${manifest.id}\`)`, '', manifest.summary, '', ...details].join('\n')
  }
  const fullInstructions = [
    '# Tessera UI',
    '',
    `> The complete Tessera UI reference for coding agents: the docs, then all ${manifests.length} components with their use cases, limits and install commands.`,
    '',
    ...policyLines,
    '',
    ...docs.flatMap((doc) => [`# ${doc.title}`, '', doc.description, '', doc.content.trim(), '']),
    '# Components',
    '',
    ...groups.flatMap(({ title, items }) => [`## ${title}`, '', ...items.flatMap((manifest) => [componentSection(manifest), '']) ]),
  ]
    .join('\n')
    .trimEnd()

  const indexManifest = {
    schemaVersion: 1,
    componentCount: manifests.length,
    components: index,
  }
  writeJson(path.join(outputRoot, 'registry.json'), indexManifest)
  writeJson(path.join(projectRoot, 'public', 'registry.json'), indexManifest)
  writeJson(path.join(projectRoot, 'public', '.well-known', 'tessera-ui.json'), {
    schemaVersion: 1,
    registry: '/registry.json',
    componentManifest: '/registry/components/{component-id}.json',
    componentSchema: '/registry/schema/component-v1.json',
    instructions: '/agent-instructions.md',
  })
  fs.writeFileSync(path.join(projectRoot, 'public', 'llms.txt'), `${shortInstructions}\n`)
  fs.writeFileSync(path.join(projectRoot, 'public', 'llms-full.txt'), `${fullInstructions}\n`)
  fs.writeFileSync(path.join(projectRoot, 'public', 'agent-instructions.md'), `${agentInstructions}\n`)
}

const categoryFilter = getSelectedCategories()
const registryFiles = findRegistryFiles(registryRoot).filter((registryFilePath) => {
  if (!categoryFilter) {
    return true
  }

  const relativeSegments = path.relative(registryRoot, registryFilePath).split(path.sep)
  return categoryFilter.has(relativeSegments[0])
})

// Validate every input before replacing the last complete generated registry.
for (const registryFilePath of registryFiles) {
  const registryDirectory = path.dirname(registryFilePath)
  const parsedRegistry = componentRegistrySchema.parse(JSON.parse(fs.readFileSync(registryFilePath, 'utf8')))
  for (const variant of parsedRegistry.variants) {
    for (const sourcePath of Object.values(variant.source)) {
      const absoluteSourcePath = path.resolve(registryDirectory, sourcePath)
      if (!fs.existsSync(absoluteSourcePath)) {
        throw new Error(`Missing source file for ${parsedRegistry.name}: ${sourcePath}`)
      }
    }
  }
}

if (!categoryFilter) {
  fs.rmSync(outputRoot, { recursive: true, force: true })
}

// Site page for each component: registry/components/{category}/{slug}.
const pages = new Map()

const manifests = registryFiles.map((registryFilePath) => {
  const registryDirectory = path.dirname(registryFilePath)
  const parsedRegistry = componentRegistrySchema.parse(
    JSON.parse(fs.readFileSync(registryFilePath, 'utf8')),
  )
  const manifest = toManifest(parsedRegistry, registryDirectory)
  const [category, slug] = path.relative(registryRoot, registryDirectory).split(path.sep)
  pages.set(manifest.id, { category, slug })
  writeJson(path.join(outputRoot, 'components', `${manifest.id}.json`), manifest)
  writeJson(path.join(outputRoot, `${manifest.id}.json`), manifest)
  return manifest
})

writeJson(path.join(outputRoot, 'schema', 'component-v1.json'), componentSchema())

if (!categoryFilter) {
  buildInstructionFiles(manifests, pages)
}

console.log(`Built ${manifests.length} agent registry manifests.`)
