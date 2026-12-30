import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const runFile = promisify(execFile)
const projectRoot = path.resolve(import.meta.dirname, '..')
const cliPath = path.join(projectRoot, 'bin', 'tessera-ui.js')
const registryRoot = path.join(projectRoot, 'public', 'registry')

async function cli(args, cwd) {
  return runFile(process.execPath, [cliPath, ...args], {
    cwd,
    env: { ...process.env, NO_COLOR: '1' },
  })
}

test('initializes a project and installs editable component source', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-local-'))
  await cli(['init'], cwd)
  await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )

  const destination = path.join(cwd, 'components', 'ui', 'buttons-1.tsx')
  assert.equal(fs.existsSync(destination), true)
  assert.match(fs.readFileSync(destination, 'utf8'), /export function ButtonsVariant1/)

  // Re-running add on an existing, unmodified file is a silent no-op (nothing to reconcile).
  const rerun = await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )
  assert.match(rerun.stdout, /already up to date/)
})

test('add on a conflicting file diffs and keeps the local copy by default (non-interactive)', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-local-'))
  await cli(['init'], cwd)
  await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )
  const destination = path.join(cwd, 'components', 'ui', 'buttons-1.tsx')
  fs.writeFileSync(destination, '// locally edited\n')

  // Non-interactive (no TTY) + --yes: defaults to keeping the local copy, does not throw.
  const result = await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )
  assert.match(result.stdout, /already exists and differs/)
  assert.match(result.stdout, /Kept .*buttons-1\.tsx unchanged/)
  assert.equal(fs.readFileSync(destination, 'utf8'), '// locally edited\n')

  // --overwrite still means "always overwrite, skip the diff/prompt entirely".
  await cli(
    [
      'add',
      'application-buttons',
      '--variant',
      'buttons-1',
      '--yes',
      '--overwrite',
      '--registry',
      registryRoot,
    ],
    cwd,
  )
  assert.match(fs.readFileSync(destination, 'utf8'), /export function ButtonsVariant1/)
})

test('downloads and verifies a component from a hosted registry', async (context) => {
  const server = http.createServer((request, response) => {
    const relativePath = decodeURIComponent(request.url.replace(/^\/registry\//, ''))
    const filePath = path.resolve(registryRoot, relativePath)
    if (!filePath.startsWith(`${registryRoot}${path.sep}`) || !fs.existsSync(filePath)) {
      response.writeHead(404).end('Not found')
      return
    }
    response.setHeader(
      'content-type',
      filePath.endsWith('.json') ? 'application/json' : 'text/plain',
    )
    response.end(fs.readFileSync(filePath))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  context.after(() => server.close())

  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-remote-'))
  const address = server.address()
  const registryUrl = `http://127.0.0.1:${address.port}/registry`
  const result = await cli(
    [
      'add',
      'application-buttons',
      '--variant',
      'buttons-2',
      '--yes',
      '--registry-url',
      registryUrl,
    ],
    cwd,
  )

  assert.match(result.stdout, /The component source is yours to edit/)
  assert.match(
    result.stdout,
    /Preview: https:\/\/www\.tessera-ui\.com\/screenshots\/components\/application-buttons\/buttons-2\.jpg/,
  )
  assert.equal(fs.existsSync(path.join(cwd, 'components', 'ui', 'buttons-2.tsx')), true)
})

test('supports machine-readable discovery and version output', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-discovery-'))
  const search = await cli(['search', 'button', '--json', '--registry', registryRoot], cwd)
  const results = JSON.parse(search.stdout)
  assert.equal(
    results.some((component) => component.id === 'application-buttons'),
    true,
  )
  assert.match(
    results.find((component) => component.id === 'application-buttons').screenshotUrl,
    /\/screenshots\/components\/application-buttons\/buttons-1\.jpg$/,
  )

  const info = await cli(['info', 'application-buttons', '--json', '--registry', registryRoot], cwd)
  const component = JSON.parse(info.stdout)
  assert.equal(
    component.variants.every((variant) => variant.screenshotUrl.startsWith('https://')),
    true,
  )
  assert.equal(
    component.variants.every((variant) => variant.props.length > 0),
    true,
  )
  assert.equal(
    component.variants.every((variant) =>
      variant.props.every(
        (prop) =>
          typeof prop.name === 'string' &&
          typeof prop.type === 'string' &&
          typeof prop.required === 'boolean' &&
          typeof prop.default === 'string' &&
          typeof prop.description === 'string' &&
          typeof prop.example === 'string',
      ),
    ),
    true,
  )
  assert.equal(
    component.inputs.props.some((prop) => prop.name === 'state'),
    true,
  )

  const preview = await cli(
    [
      'preview',
      'application-buttons',
      '--variant',
      'buttons-2',
      '--json',
      '--registry',
      registryRoot,
    ],
    cwd,
  )
  assert.deepEqual(JSON.parse(preview.stdout), {
    component: 'application-buttons',
    variant: 'buttons-2',
    screenshotUrl:
      'https://www.tessera-ui.com/screenshots/components/application-buttons/buttons-2.jpg',
  })

  const plan = await cli(
    ['plan', 'application-buttons', '--variant', 'buttons-1', '--json', '--registry', registryRoot],
    cwd,
  )
  assert.match(JSON.parse(plan.stdout).screenshotUrl, /application-buttons\/buttons-1\.jpg$/)

  const version = await cli(['--version'], cwd)
  assert.match(version.stdout, /^\d+\.\d+\.\d+\n$/)
})

test('preview --save fetches the screenshot and reports a local path', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-preview-save-'))
  const saved = await cli(
    [
      'preview',
      'application-buttons',
      '--variant',
      'buttons-1',
      '--save',
      '--json',
      '--registry',
      registryRoot,
    ],
    cwd,
  )
  const result = JSON.parse(saved.stdout)
  assert.equal(result.component, 'application-buttons')
  assert.equal(result.variant, 'buttons-1')
  assert.equal(typeof result.localPath, 'string')
  assert.equal(fs.existsSync(result.localPath), true)
  assert.ok(fs.statSync(result.localPath).size > 1000)

  const nonJson = await cli(
    [
      'preview',
      'application-buttons',
      '--variant',
      'buttons-1',
      '--save',
      'mine.jpg',
      '--registry',
      registryRoot,
    ],
    cwd,
  )
  assert.match(nonJson.stdout, /Saved to .*mine\.jpg/)
  assert.equal(fs.existsSync(path.join(cwd, 'mine.jpg')), true)
})

test('theme scan infers tokens from a tailwind config at high confidence', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-config-'))
  fs.writeFileSync(
    path.join(cwd, 'tailwind.config.ts'),
    `export default { theme: { extend: {
      colors: { brand: { DEFAULT: '#0d9488' } },
      borderRadius: { DEFAULT: '0.75rem' },
      fontFamily: { sans: ['Inter', 'system-ui'] },
    } } }\n`,
  )
  const result = await cli(['theme', 'scan', '--cwd', cwd, '--json'], cwd)
  const proposed = JSON.parse(result.stdout)
  assert.equal(proposed.tokens.colors.brand, '#0d9488')
  assert.equal(proposed.tokens.radius.DEFAULT, '0.75rem')
  assert.equal(proposed.tokens.fontFamily.sans, 'Inter')
  assert.equal(proposed._review.confidence['colors.brand'], 0.95)
  assert.equal(fs.existsSync(path.join(cwd, 'tessera-theme.proposed.json')), true)
})

test('theme scan infers a brand color from class usage and raises questions', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-usage-'))
  fs.mkdirSync(path.join(cwd, 'src'))
  fs.writeFileSync(
    path.join(cwd, 'src', 'App.tsx'),
    `export default () => (<button className="bg-indigo-600 rounded-lg">x</button>)\n`.repeat(3),
  )
  const scan = await cli(['theme', 'scan', '--cwd', cwd, '--json'], cwd)
  const proposed = JSON.parse(scan.stdout)
  assert.equal(proposed.tokens.colors.brand, '#4f46e5')
  assert.equal(proposed._review.confidence['colors.brand'], 0.45)
  assert.equal(
    proposed._review.questions.some((question) => /sans font/i.test(question)),
    true,
  )
})

test('theme confirm promotes the proposal into config and eject renders @theme css', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-confirm-'))
  fs.writeFileSync(
    path.join(cwd, 'tessera-theme.proposed.json'),
    JSON.stringify({
      tokens: { colors: { brand: '#4f46e5' }, radius: { DEFAULT: '0.5rem' } },
      _review: { questions: [] },
    }),
  )
  await cli(['init', '--cwd', cwd], cwd)
  await cli(['theme', 'confirm', '--cwd', cwd], cwd)

  const config = JSON.parse(fs.readFileSync(path.join(cwd, 'tessera-ui.json'), 'utf8'))
  assert.equal(config.schemaVersion, 2)
  assert.equal(config.theme.source, 'scan')
  assert.equal(config.theme.tokens.colors.brand, '#4f46e5')
  assert.equal(fs.existsSync(path.join(cwd, 'tessera-theme.proposed.json')), false)

  await cli(['theme', 'eject', '--cwd', cwd], cwd)
  const css = fs.readFileSync(path.join(cwd, 'theme.css'), 'utf8')
  assert.match(css, /@theme\s*\{[\s\S]*--color-brand: #4f46e5;/)
  assert.match(css, /--radius: 0\.5rem;/)
})

test('add proposes a theme on the first install without confirming it, then refreshes and links once confirmed', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-onadd-'))
  fs.writeFileSync(
    path.join(cwd, 'tailwind.config.ts'),
    `export default { theme: { extend: {
      colors: { brand: { DEFAULT: '#0d9488' } },
      borderRadius: { DEFAULT: '0.75rem' },
      fontFamily: { sans: ['Inter', 'system-ui'] },
    } } }\n`,
  )
  fs.mkdirSync(path.join(cwd, 'app'))
  fs.writeFileSync(path.join(cwd, 'app', 'globals.css'), '@import "tailwindcss";\n')
  await cli(['init', '--cwd', cwd], cwd)

  const first = await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )
  assert.match(first.stdout, /No theme configured yet/)
  assert.match(first.stdout, /tessera-ui theme confirm/)
  assert.doesNotMatch(first.stdout, /Confirmed theme/)
  // The proposal is NOT auto-confirmed.
  assert.equal(fs.existsSync(path.join(cwd, 'tessera-theme.proposed.json')), true)
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(cwd, 'tessera-ui.json'), 'utf8')).theme,
    undefined,
  )
  assert.equal(fs.existsSync(path.join(cwd, 'theme.css')), false)

  await cli(['theme', 'confirm', '--cwd', cwd], cwd)
  const config = JSON.parse(fs.readFileSync(path.join(cwd, 'tessera-ui.json'), 'utf8'))
  assert.equal(config.theme.tokens.colors.brand, '#0d9488')

  // Next install: theme exists, so add refreshes theme.css AND links it into the stylesheet.
  const second = await cli(
    ['add', 'application-buttons', '--variant', 'buttons-2', '--yes', '--registry', registryRoot],
    cwd,
  )
  assert.doesNotMatch(second.stdout, /No theme configured yet/)
  assert.match(second.stdout, /Refreshed theme\.css/)
  assert.match(second.stdout, /Linked it into app\/globals\.css/)
  assert.match(
    fs.readFileSync(path.join(cwd, 'app', 'globals.css'), 'utf8'),
    /@import '\.\.\/theme\.css';/,
  )
})

test('add --no-link refreshes theme.css but leaves the stylesheet alone', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-nolink-'))
  fs.mkdirSync(path.join(cwd, 'app'))
  fs.writeFileSync(path.join(cwd, 'app', 'globals.css'), '@import "tailwindcss";\n')
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: { source: 'scan', tokens: { colors: { brand: '#f87171' } } },
    }),
  )
  await cli(
    [
      'add',
      'application-buttons',
      '--variant',
      'buttons-1',
      '--yes',
      '--no-link',
      '--registry',
      registryRoot,
    ],
    cwd,
  )
  assert.equal(fs.existsSync(path.join(cwd, 'theme.css')), true)
  assert.doesNotMatch(fs.readFileSync(path.join(cwd, 'app', 'globals.css'), 'utf8'), /theme\.css/)
})

test('the first-add scan ignores the component directory and rounded-full', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-scanorder-'))
  // The project itself only uses pills and one rounded-md; its brand is not discoverable.
  fs.mkdirSync(path.join(cwd, 'src', 'app'), { recursive: true })
  fs.writeFileSync(
    path.join(cwd, 'src', 'app', 'page.tsx'),
    `export default () => <div className="rounded-full rounded-full rounded-full"><i className="rounded-md" /></div>\n`,
  )
  await cli(['init', '--cwd', cwd], cwd)
  // An already-installed component full of rose and pills must not teach the scanner anything.
  fs.mkdirSync(path.join(cwd, 'src', 'components', 'ui'), { recursive: true })
  fs.writeFileSync(
    path.join(cwd, 'src', 'components', 'ui', 'card.tsx'),
    `export const Card = () => <div className="bg-rose-600 bg-rose-600 rounded-full" />\n`,
  )
  await cli(['theme', 'scan', '--cwd', cwd], cwd)
  const noExclusion = JSON.parse(
    fs.readFileSync(path.join(cwd, 'tessera-theme.proposed.json'), 'utf8'),
  )
  assert.equal(
    noExclusion.tokens.colors.brand,
    '#e11d48',
    'sanity: without exclusion rose leaks in',
  )
  fs.rmSync(path.join(cwd, 'tessera-theme.proposed.json'))

  const result = await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )
  const proposed = JSON.parse(
    fs.readFileSync(path.join(cwd, 'tessera-theme.proposed.json'), 'utf8'),
  )
  assert.equal(proposed.tokens.colors?.brand, undefined, 'component directory is not counted')
  assert.equal(proposed.tokens.radius?.DEFAULT, '0.375rem', 'rounded-full is not the radius')
  assert.match(result.stdout, /tessera-ui theme confirm/)
})

test('add on an empty project leaves an unconfirmed proposal instead of failing', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-empty-'))
  await cli(['init', '--cwd', cwd], cwd)

  const result = await cli(
    ['add', 'application-buttons', '--variant', 'buttons-1', '--yes', '--registry', registryRoot],
    cwd,
  )
  assert.match(result.stdout, /No tokens detected yet/)
  assert.equal(fs.existsSync(path.join(cwd, 'components', 'ui', 'buttons-1.tsx')), true)
  assert.equal(fs.existsSync(path.join(cwd, 'tessera-theme.proposed.json')), true)
})

test('theme treats a design.md as authoritative and skips the review file', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-design-'))
  fs.writeFileSync(
    path.join(cwd, 'design.md'),
    '# Brand\n\n| Token | Value |\n| - | - |\n| Brand color | #db2777 |\n| Radius | 1rem |\n',
  )
  await cli(['init', '--cwd', cwd], cwd)
  await cli(['theme', 'scan', '--cwd', cwd], cwd)

  const config = JSON.parse(fs.readFileSync(path.join(cwd, 'tessera-ui.json'), 'utf8'))
  assert.equal(config.theme.source, 'design.md')
  assert.equal(config.theme.tokens.colors.brand, '#db2777')
  assert.equal(config.theme.tokens.radius.DEFAULT, '1rem')
  assert.equal(fs.existsSync(path.join(cwd, 'tessera-theme.proposed.json')), false)
})

test('theme eject auto-imports theme.css into the global stylesheet, idempotently', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-link-'))
  fs.mkdirSync(path.join(cwd, 'app'))
  fs.writeFileSync(
    path.join(cwd, 'app', 'globals.css'),
    '@import "tailwindcss";\n\nbody { margin: 0; }\n',
  )
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: { source: 'scan', tokens: { colors: { brand: '#f87171' } } },
    }),
  )

  await cli(['theme', 'eject', '--cwd', cwd], cwd)
  const globals = fs.readFileSync(path.join(cwd, 'app', 'globals.css'), 'utf8')
  assert.match(globals, /@import '\.\.\/theme\.css';/)
  // Import goes right after the Tailwind import.
  assert.match(globals, /@import "tailwindcss";\n@import '\.\.\/theme\.css';/)

  // Idempotent: a second eject must not add a duplicate import.
  await cli(['theme', 'eject', '--cwd', cwd], cwd)
  const after = fs.readFileSync(path.join(cwd, 'app', 'globals.css'), 'utf8')
  assert.equal(after.match(/theme\.css/g).length, 1)
})

test('theme eject --no-link leaves the stylesheet untouched', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-nolink-'))
  fs.writeFileSync(path.join(cwd, 'globals.css'), '@import "tailwindcss";\n')
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: { source: 'scan', tokens: { colors: { brand: '#f87171' } } },
    }),
  )
  await cli(['theme', 'eject', '--cwd', cwd, '--no-link'], cwd)
  assert.doesNotMatch(fs.readFileSync(path.join(cwd, 'globals.css'), 'utf8'), /theme\.css/)
})

test('theme apply rewrites installed components to read CSS variables', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-apply-'))
  const componentDir = path.join(cwd, 'components', 'ui')
  fs.mkdirSync(componentDir, { recursive: true })
  fs.writeFileSync(
    path.join(componentDir, 'cta.tsx'),
    `export const Cta = () => <button className="rounded-lg bg-indigo-600 font-sans">Go</button>\n`,
  )
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: {
        source: 'scan',
        tokens: {
          colors: { brand: '#0d9488' },
          radius: { DEFAULT: '0.75rem' },
          fontFamily: { sans: 'Inter, system-ui, sans-serif' },
        },
      },
    }),
  )

  // Default apply variabilizes radius and font, but NOT color (color is opt-in).
  await cli(['theme', 'apply', '--cwd', cwd], cwd)
  let updated = fs.readFileSync(path.join(componentDir, 'cta.tsx'), 'utf8')
  assert.match(updated, /rounded-\[var\(--radius-lg,0\.5rem\)\]/)
  // Tailwind arbitrary values require underscores in place of spaces.
  assert.match(updated, /font-\[var\(--font-sans,Inter,_system-ui,_sans-serif\)\]/)
  assert.match(updated, /\bbg-indigo-600\b/, 'color is not touched without --colors')

  // Opt-in color branding rewrites the requested color.
  await cli(['theme', 'apply', '--cwd', cwd, '--colors', 'indigo'], cwd)
  updated = fs.readFileSync(path.join(componentDir, 'cta.tsx'), 'utf8')
  assert.match(updated, /bg-\[var\(--color-brand,#4f39f6\)\]/)
  assert.doesNotMatch(updated, /\bbg-indigo-600\b/)
})

test('theme apply --dry-run reports changes without writing', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-dryrun-'))
  const componentDir = path.join(cwd, 'components', 'ui')
  fs.mkdirSync(componentDir, { recursive: true })
  const file = path.join(componentDir, 'cta.tsx')
  const before = `export const Cta = () => <button className="rounded-lg bg-rose-600">Go</button>\n`
  fs.writeFileSync(file, before)
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: {
        source: 'scan',
        tokens: { colors: { brand: '#0d9488' }, radius: { DEFAULT: '0.75rem' } },
      },
    }),
  )
  const result = await cli(['theme', 'apply', '--cwd', cwd, '--dry-run'], cwd)
  assert.match(result.stdout, /no files written/i)
  assert.equal(fs.readFileSync(file, 'utf8'), before, 'dry-run must not modify the file')
})

test('theme apply --json reports category counts and does not overstate color changes', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-cat-'))
  const componentDir = path.join(cwd, 'components', 'ui')
  fs.mkdirSync(componentDir, { recursive: true })
  fs.writeFileSync(
    path.join(componentDir, 'cta.tsx'),
    `export const Cta = () => <button className="rounded-lg bg-rose-600">Go</button>\n`,
  )
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: {
        source: 'scan',
        tokens: { colors: { brand: '#0d9488' }, radius: { DEFAULT: '0.75rem' } },
      },
    }),
  )
  const result = await cli(['theme', 'apply', '--cwd', cwd, '--json'], cwd)
  const report = JSON.parse(result.stdout)
  assert.equal(report.byCategory.radius, 1)
  assert.equal(report.byCategory.color, 0, 'color not rewritten by default')
})

test('theme scan does not invent values on an empty project', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-empty-'))
  const scan = await cli(['theme', 'scan', '--cwd', cwd, '--json'], cwd)
  const proposed = JSON.parse(scan.stdout)
  assert.deepEqual(proposed.tokens, {})
  assert.equal(
    proposed._review.questions.some((question) => /brand.*color/i.test(question)),
    true,
  )
})

// The agent map (scripts/agent-context.mjs), built by `pnpm registry:build`.
test('every component has a section and the agent map covers all of them', () => {
  const { sections } = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'registry', 'sections.json'), 'utf8'),
  )
  const sectionIds = new Set(sections.map(({ id }) => id))
  const { components } = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'public', 'registry.json'), 'utf8'),
  )
  const layerZero = fs.readFileSync(path.join(projectRoot, 'public', 'llms.txt'), 'utf8')

  for (const { id } of sections) {
    assert.ok(layerZero.includes(`/context/${id}.md`), `llms.txt links section ${id}`)
    assert.ok(
      fs.existsSync(path.join(projectRoot, 'public', 'context', `${id}.md`)),
      `Layer 1 file for ${id}`,
    )
  }
  for (const { id, section } of components) {
    assert.ok(sectionIds.has(section), `${id} has a known section`)
    const layerTwoPath = path.join(projectRoot, 'public', 'context', section, `${id}.md`)
    assert.ok(fs.existsSync(layerTwoPath), `Layer 2 contract for ${id}`)
    const sectionMap = fs.readFileSync(
      path.join(projectRoot, 'public', 'context', `${section}.md`),
      'utf8',
    )
    assert.ok(sectionMap.includes(`\`${id}\``), `${section}.md lists ${id}`)
  }
})

test('list and search narrow to one section', async () => {
  const { stdout: listOutput } = await cli(
    ['list', '--section', 'templates', '--json', '--registry', registryRoot],
    projectRoot,
  )
  const listedComponents = JSON.parse(listOutput)
  assert.ok(listedComponents.length > 0)
  assert.ok(listedComponents.every(({ section }) => section === 'templates'))

  const { stdout: searchOutput } = await cli(
    ['search', 'chart', '--section', 'charts', '--json', '--registry', registryRoot],
    projectRoot,
  )
  const searchResults = JSON.parse(searchOutput)
  assert.ok(searchResults.length > 0)
  assert.ok(searchResults.every(({ section }) => section === 'charts'))
})

test('a theme playground design.json imports and ejects to the CSS the playground shows', async () => {
  const { buildThemeTokens, renderDesignJson } =
    await import('../app/tools/theme-playground/playground-theme.js')
  const { renderThemeCss } = await import('../scripts/theme/render-css.mjs')
  const settings = {
    mode: 'dark',
    accent: 'amber',
    radius: 12,
    density: 3.5,
    font: 'geist',
    shadow: 'lifted',
    layout: 'fit',
  }
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-playground-'))
  fs.writeFileSync(path.join(cwd, 'design.json'), renderDesignJson(settings))
  await cli(['init', '--cwd', cwd], cwd)
  await cli(['theme', 'import', 'design.json', '--cwd', cwd], cwd)
  await cli(['theme', 'eject', '--cwd', cwd, '--no-link'], cwd)

  const themeCss = fs.readFileSync(path.join(cwd, 'theme.css'), 'utf8')
  assert.equal(themeCss, renderThemeCss(buildThemeTokens(settings)))
  assert.match(themeCss, /--color-brand: #f59e0b;/)
  assert.match(themeCss, /--color-brand-fg: #111113;/)
  assert.match(themeCss, /--radius: 0\.75rem;/)
  assert.match(themeCss, /--spacing: 0\.219rem;/)
})

async function writeApplyFixture(prefix, classNames, tokens) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  const componentDir = path.join(cwd, 'components', 'ui')
  fs.mkdirSync(componentDir, { recursive: true })
  const file = path.join(componentDir, 'sample.tsx')
  fs.writeFileSync(file, `export const Sample = () => <div className="${classNames}" />\n`)
  fs.writeFileSync(
    path.join(cwd, 'tessera-ui.json'),
    JSON.stringify({
      schemaVersion: 2,
      componentDirectory: 'components/ui',
      theme: { source: 'scan', tokens },
    }),
  )
  return { cwd, file }
}

test('theme apply keeps rounded-full and rounded-none and maps each size to its own variable', async () => {
  const { cwd, file } = await writeApplyFixture(
    'tessera-ui-theme-radius-',
    'rounded-full rounded-none rounded-sm rounded-md rounded-lg rounded-xl rounded-2xl rounded-3xl rounded-t-lg rounded',
    { colors: { brand: '#3f5f4f' }, radius: { DEFAULT: '12px' } },
  )
  await cli(['theme', 'apply', '--cwd', cwd], cwd)
  const updated = fs.readFileSync(file, 'utf8')
  assert.match(updated, /\brounded-full\b/)
  assert.match(updated, /\brounded-none\b/)
  assert.doesNotMatch(updated, /9999px/)
  for (const [size, rem] of [
    ['sm', '0.125rem'],
    ['md', '0.375rem'],
    ['lg', '0.5rem'],
    ['xl', '0.75rem'],
    ['2xl', '1rem'],
    ['3xl', '1.5rem'],
  ]) {
    assert.ok(updated.includes(`rounded-[var(--radius-${size},${rem})]`), `rounded-${size} mapped`)
  }
  assert.ok(updated.includes('rounded-t-[var(--radius-lg,0.5rem)]'))
  assert.ok(updated.includes('rounded-[var(--radius-sm,0.25rem)]'), 'bare rounded')
})

test('theme eject emits every color token and a radius scale derived from the brand radius', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-theme-render-'))
  fs.writeFileSync(
    path.join(cwd, 'design.json'),
    JSON.stringify({
      colors: { brand: '#3f5f4f', surface: '#faf8f5', ink: '#1c1b19', accent: '#c8743c' },
      radius: { DEFAULT: '12px' },
    }),
  )
  await cli(['init', '--cwd', cwd], cwd)
  await cli(['theme', 'import', 'design.json', '--cwd', cwd], cwd)
  await cli(['theme', 'eject', '--cwd', cwd], cwd)
  const css = fs.readFileSync(path.join(cwd, 'theme.css'), 'utf8')
  assert.match(css, /--color-ink: #1c1b19;/)
  assert.match(css, /--color-accent: #c8743c;/)
  assert.match(css, /--color-brand: #3f5f4f;/)
  assert.match(css, /--radius: 12px;/)
  for (const size of ['sm', 'md', 'lg', 'xl', '2xl', '3xl']) {
    assert.match(css, new RegExp(`--radius-${size}: calc\\(var\\(--radius\\) \\* [\\d.]+\\);`))
  }
  assert.doesNotMatch(css, /--radius-full/)
})

test('theme apply --colors covers every shade, variant prefix, ring/gradient and opacity', async () => {
  const classNames = [
    'hover:bg-indigo-700',
    'bg-teal-500',
    'bg-yellow-400',
    'ring-blue-100',
    'focus-visible:ring-offset-blue-50',
    'group-hover:text-teal-700',
    'from-indigo-50 via-indigo-300 to-indigo-950',
    'border-t-teal-200',
    'bg-teal-600/50',
    'shadow-blue-500/30',
    'bg-rose-600',
  ].join(' ')
  const { cwd, file } = await writeApplyFixture('tessera-ui-theme-colors-', classNames, {
    colors: { brand: '#3f5f4f' },
  })
  await cli(['theme', 'apply', '--cwd', cwd, '--colors', 'teal,blue,indigo,yellow'], cwd)
  const updated = fs.readFileSync(file, 'utf8')
  assert.doesNotMatch(
    updated,
    /(?<![\w[-])(?:bg|ring|text|from|via|to|border-t|shadow|ring-offset)-(?:teal|blue|indigo|yellow)-\d/,
  )
  // Dark shades read the brand variable, with the original hex as the fallback.
  assert.match(updated, /hover:bg-\[var\(--color-brand,#432dd7\)\]/)
  assert.match(updated, /\bbg-\[var\(--color-brand,#00bba7\)\]/)
  assert.match(
    updated,
    /\bbg-\[color-mix\(in_oklab,var\(--color-brand,#[0-9a-f]{6}\)_70%,white\)\]/,
  )
  // Tints mix the brand toward white (arbitrary-value syntax: underscores for spaces).
  assert.match(
    updated,
    /\bring-\[color:color-mix\(in_oklab,var\(--color-brand,#[0-9a-f]{6}\)_15%,white\)\]/,
  )
  assert.match(
    updated,
    /\bfrom-\[color-mix\(in_oklab,var\(--color-brand,#[0-9a-f]{6}\)_8%,white\)\]/,
  )
  assert.match(
    updated,
    /\bvia-\[color-mix\(in_oklab,var\(--color-brand,#[0-9a-f]{6}\)_45%,white\)\]/,
  )
  assert.match(updated, /\bto-\[var\(--color-brand,#1e1a4d\)\]/)
  assert.match(updated, /ring-offset-\[color:color-mix\(in_oklab/)
  assert.match(updated, /group-hover:text-\[color:var\(--color-brand,#00786f\)\]/)
  assert.match(updated, /border-t-\[color:color-mix\(in_oklab/)
  // Opacity suffix survives; shadow gets the color type hint.
  assert.match(updated, /bg-\[var\(--color-brand,#009689\)\]\/50/)
  assert.match(updated, /shadow-\[color:var\(--color-brand,#2b7fff\)\]\/30/)
  // A hue that was not requested is left alone.
  assert.match(updated, /\bbg-rose-600\b/)
  assert.doesNotMatch(updated, /\s\s/)

  // Re-running is a no-op (idempotent).
  const before = updated
  await cli(['theme', 'apply', '--cwd', cwd, '--colors', 'teal,blue,indigo,yellow'], cwd)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('init defaults to src/components/ui when the project uses a src directory', async () => {
  const withSource = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-init-src-'))
  fs.mkdirSync(path.join(withSource, 'src', 'app'), { recursive: true })
  await cli(['init'], withSource)
  const config = JSON.parse(fs.readFileSync(path.join(withSource, 'tessera-ui.json'), 'utf8'))
  assert.equal(config.componentDirectory, 'src/components/ui')
  assert.equal(config.aliases.components, '@/components')

  const withoutSource = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-init-nosrc-'))
  fs.mkdirSync(path.join(withoutSource, 'app'))
  await cli(['init'], withoutSource)
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(withoutSource, 'tessera-ui.json'), 'utf8'))
      .componentDirectory,
    'components/ui',
  )

  const explicit = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-init-explicit-'))
  fs.mkdirSync(path.join(explicit, 'src', 'components'), { recursive: true })
  await cli(['init', '--directory', 'ui'], explicit)
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(explicit, 'tessera-ui.json'), 'utf8')).componentDirectory,
    'ui',
  )
})

test('add and plan default to the first variant and say which one they picked', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-default-variant-'))
  await cli(['init'], cwd)
  const plan = await cli(['plan', 'application-buttons', '--registry', registryRoot], cwd)
  assert.match(plan.stdout, /No --variant given: using 'buttons-1'/)
  assert.match(plan.stdout, /Install plan for application-buttons\/buttons-1/)

  const added = await cli(['add', 'application-buttons', '--yes', '--registry', registryRoot], cwd)
  assert.match(added.stdout, /using 'buttons-1'/)
  assert.equal(fs.existsSync(path.join(cwd, 'components', 'ui', 'buttons-1.tsx')), true)

  // --json stays parseable: the note goes to stderr and the plan flags the default.
  const json = await cli(['plan', 'application-buttons', '--json', '--registry', registryRoot], cwd)
  const parsed = JSON.parse(json.stdout)
  assert.equal(parsed.variant, 'buttons-1')
  assert.equal(parsed.variantDefaulted, true)
  assert.match(json.stderr, /No --variant given/)
})

test('search expands synonyms and ranks id/title/category matches above prose mentions', async () => {
  const navbar = JSON.parse(
    (await cli(['search', 'navbar', '--json', '--registry', registryRoot], projectRoot)).stdout,
  )
  assert.equal(navbar[0].id, 'marketing-headers')

  const reviews = JSON.parse(
    (await cli(['search', 'reviews', '--json', '--registry', registryRoot], projectRoot)).stdout,
  )
  assert.deepEqual(
    reviews
      .slice(0, 2)
      .map((component) => component.id)
      .sort(),
    ['application-rating-distribution', 'application-rating-summary-header'],
  )
  assert.ok(reviews.every((component) => !/blog|switch/i.test(component.id)))
  assert.ok(reviews.every((component) => !('strong' in component)))

  const hero = JSON.parse(
    (await cli(['search', 'hero', '--json', '--registry', registryRoot], projectRoot)).stdout,
  )
  assert.ok(hero.some((component) => component.id === 'marketing-banners'))

  const drawer = JSON.parse(
    (await cli(['search', 'drawer', '--json', '--registry', registryRoot], projectRoot)).stdout,
  )
  assert.ok(drawer.some((component) => component.id === 'application-order-cart-drawer'))
})
