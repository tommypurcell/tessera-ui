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

// --- SwiftUI pieces and Tessera Pro tokens ---------------------------------------------------

const proToken = 'tessera_pro_dGVzdA.c2lnbmF0dXJl'
const swiftSource = 'import SwiftUI\n\n@main\nstruct LiquidTabBarApp: App {\n  var body: some Scene { WindowGroup { LiquidTabBar() } }\n}\n\nstruct LiquidTabBar: View {\n  var body: some View { Text("bar") }\n}\n'
const proTsxSource = 'export function ProCardVariant1() {\n  return <div>Pro</div>\n}\n'

// A registry as it is once Pro is on sale: manifests are public, Pro source is not in it.
function lockedRegistry() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-locked-registry-'))
  const piece = (slug, title, tier) => ({
    schemaVersion: 1,
    platform: 'ios',
    name: `ios-${slug}`,
    slug,
    title,
    description: `${title} for tests.`,
    type: 'component',
    tier,
    useWhen: ['A tab bar with a floating bead.'],
    avoidWhen: ['Dense forms.'],
    requirements: { minIOS: '17.0', frameworks: ['SwiftUI'], packages: [], assets: ['Image set "dance"'] },
    files: [{ path: `swift/${title.replaceAll(' ', '')}App.swift`, role: 'app', language: 'swift', lines: 10 }],
    integration: { kind: 'demo-app', extract: ['LiquidTabBar'], note: 'One file.' },
    install: { paste: ['Copy LiquidTabBarApp.swift into your Xcode target.', 'Use LiquidTabBar in your view.'] },
  })
  const pieces = [piece('liquid-tab-bar', 'Liquid Tab Bar', 'pro'), piece('glitch-text', 'Glitch Text', 'free')]
  fs.mkdirSync(path.join(root, 'ios', 'glitch-text'), { recursive: true })
  fs.mkdirSync(path.join(root, 'components'), { recursive: true })
  for (const entry of pieces) {
    fs.writeFileSync(path.join(root, 'ios', `${entry.slug}.json`), JSON.stringify(entry))
  }
  fs.writeFileSync(path.join(root, 'ios', 'glitch-text', 'GlitchTextApp.swift'), 'import SwiftUI\nstruct GlitchText: View { var body: some View { Text("g") } }\n')
  fs.writeFileSync(
    path.join(root, 'ios.json'),
    JSON.stringify({
      pieces: pieces.map(({ slug, title, type, tier, description, useWhen, requirements }) => ({
        slug, title, type, tier, description, useWhen, minIOS: requirements.minIOS,
      })),
    }),
  )
  fs.writeFileSync(path.join(root, 'registry.json'), JSON.stringify({ components: [] }))
  fs.writeFileSync(
    path.join(root, 'components', 'application-pro-card.json'),
    JSON.stringify({
      id: 'application-pro-card',
      title: 'Pro Card',
      page: '/components/application/pro-card',
      access: { tier: 'pro', note: 'Pro.' },
      dependencies: { npm: [], components: [], conflicts: [] },
      files: [],
      variants: [
        {
          id: 'pro-card-1',
          files: [],
          proSource: [
            {
              format: 'tsx',
              filename: 'pro-card-1.tsx',
              repositoryPath: 'registry/components/application/pro-card/tsx/ProCardVariant1.tsx',
            },
          ],
        },
      ],
    }),
  )
  return root
}

// Stands in for the Pro server: one valid token, two Pro files.
async function proServer() {
  const requests = []
  const files = {
    'registry/ios/liquid-tab-bar/swift/LiquidTabBarApp.swift': swiftSource,
    'registry/components/application/pro-card/tsx/ProCardVariant1.tsx': proTsxSource,
  }
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost')
    requests.push(url.pathname + url.search)
    if (request.headers.authorization !== `Bearer ${proToken}`) {
      response.writeHead(401, { 'content-type': 'application/json' })
      return response.end(JSON.stringify({ error: 'That Pro token is not valid.' }))
    }
    if (url.pathname === '/api/pro/verify') {
      response.writeHead(200, { 'content-type': 'application/json' })
      return response.end(JSON.stringify({ pro: true, plan: 'lifetime' }))
    }
    const content = files[url.searchParams.get('path')]
    response.writeHead(content ? 200 : 404)
    response.end(content ?? '{"error":"No Pro file"}')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { url: `http://127.0.0.1:${server.address().port}`, requests, close: () => server.close() }
}

function xcodeProject({ deploymentTarget = '17.0', hasEntryPoint = true, synchronized = true } = {}) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-xcode-'))
  fs.mkdirSync(path.join(cwd, 'Demo.xcodeproj'))
  fs.mkdirSync(path.join(cwd, 'Demo'))
  fs.writeFileSync(
    path.join(cwd, 'Demo.xcodeproj', 'project.pbxproj'),
    `IPHONEOS_DEPLOYMENT_TARGET = ${deploymentTarget};\n${synchronized ? 'PBXFileSystemSynchronizedRootGroup' : ''}\n`,
  )
  fs.writeFileSync(
    path.join(cwd, 'Demo', 'DemoApp.swift'),
    `import SwiftUI\n${hasEntryPoint ? '@main\n' : ''}struct DemoApp: App { var body: some Scene { WindowGroup { Text("hi") } } }\n`,
  )
  return cwd
}

function cliWith(environment) {
  return (args, cwd) =>
    runFile(process.execPath, [cliPath, ...args], {
      cwd,
      // No preview registry by default, so a Pro piece without a token meets the paywall.
      env: { ...process.env, NO_COLOR: '1', TESSERA_PRO_TOKEN: '', TESSERA_UI_PREVIEW_URL: 'http://127.0.0.1:9/none', ...environment },
    })
}

test('inside an Xcode project a free SwiftUI piece installs with no flag and no login', async () => {
  const registry = lockedRegistry()
  const cwd = xcodeProject()
  const configDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-'))
  const run = cliWith({ TESSERA_UI_CONFIG_DIR: configDirectory })

  const { stdout } = await run(['add', 'glitch-text', '--yes', '--registry', registry], cwd)
  assert.equal(fs.existsSync(path.join(cwd, 'Demo', 'Tessera', 'GlitchText', 'GlitchTextApp.swift')), true)
  assert.match(stdout, /already in your target/)
  assert.match(stdout, /Add to your asset catalog: Image set "dance"/)

  const list = await run(['list', '--registry', registry], cwd)
  assert.match(list.stdout, /liquid-tab-bar\tLiquid Tab Bar\tpro · iOS 17\.0\+/)
})

test('a Pro SwiftUI piece stops at the paywall without a token and writes nothing', async () => {
  const registry = lockedRegistry()
  const cwd = xcodeProject()
  const configDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-'))
  const run = cliWith({ TESSERA_UI_CONFIG_DIR: configDirectory })

  await assert.rejects(run(['add', '--swift', 'liquid-tab-bar', '--yes', '--registry', registry], cwd), (error) => {
    assert.match(error.stderr, /Liquid Tab Bar is a Tessera Pro piece/)
    assert.match(error.stderr, /tessera-ui\.com\/pricing/)
    assert.match(error.stderr, /tessera-ui login/)
    return true
  })
  assert.equal(fs.existsSync(path.join(cwd, 'Demo', 'Tessera')), false)
})

test('login saves a working token, then Pro SwiftUI and Pro web pieces install', async () => {
  const registry = lockedRegistry()
  const server = await proServer()
  const configDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-'))
  const run = cliWith({ TESSERA_UI_CONFIG_DIR: configDirectory, TESSERA_PRO_API: server.url })
  try {
    const cwd = xcodeProject({ deploymentTarget: '16.0', synchronized: false })

    await assert.rejects(run(['login', 'tessera_pro_wrong.token'], cwd), (error) => {
      assert.match(error.stderr, /That Pro token is not valid/)
      return true
    })
    assert.equal(fs.existsSync(path.join(configDirectory, 'credentials.json')), false)
    assert.match((await run(['whoami'], cwd)).stdout, /^Free\./)

    assert.match((await run(['login', proToken], cwd)).stdout, /Tessera Pro unlocked \(lifetime\)/)
    const credentialsPath = path.join(configDirectory, 'credentials.json')
    assert.equal(JSON.parse(fs.readFileSync(credentialsPath, 'utf8')).proToken, proToken)
    assert.equal(fs.statSync(credentialsPath).mode & 0o077, 0)
    assert.match((await run(['whoami'], cwd)).stdout, /Tessera Pro \(lifetime\)/)

    const swift = await run(['add', '--swift', 'liquid-tab-bar', '--yes', '--registry', registry], cwd)
    const installed = fs.readFileSync(path.join(cwd, 'Demo', 'Tessera', 'LiquidTabBar', 'LiquidTabBarApp.swift'), 'utf8')
    // The project already has an @main, so the piece's is commented out and the view survives.
    assert.doesNotMatch(installed, /^@main/m)
    assert.match(installed, /^\/\/ @main {2}\(commented out by tessera-ui/m)
    assert.match(installed, /struct LiquidTabBar: View/)
    assert.match(swift.stdout, /This project targets iOS 16; Liquid Tab Bar needs iOS 17\.0 or later/)
    assert.match(swift.stdout, /Drag Demo\/Tessera\/LiquidTabBar into the Xcode sidebar/)

    const webProject = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-web-'))
    fs.writeFileSync(path.join(webProject, 'package.json'), '{}')
    await run(['add', 'application-pro-card', '--yes', '--skip-deps', '--registry', registry], webProject)
    assert.equal(fs.readFileSync(path.join(webProject, 'components', 'ui', 'pro-card-1.tsx'), 'utf8'), proTsxSource)

    assert.match((await run(['logout'], cwd)).stdout, /Removed the saved Pro token/)
    await assert.rejects(run(['add', 'application-pro-card', '--yes', '--registry', registry], webProject), (error) => {
      assert.match(error.stderr, /Pro Card is a Tessera Pro piece/)
      return true
    })
  } finally {
    server.close()
  }
})

test('a piece keeps its @main in a project without one, and --dry-run writes nothing', async () => {
  const registry = lockedRegistry()
  const server = await proServer()
  const run = cliWith({ TESSERA_PRO_TOKEN: proToken, TESSERA_PRO_API: server.url })
  try {
    const cwd = xcodeProject({ hasEntryPoint: false })
    const plan = await run(['plan', '--swift', 'liquid-tab-bar', '--registry', registry], cwd)
    assert.match(plan.stdout, /Dry run complete/)
    assert.equal(fs.existsSync(path.join(cwd, 'Demo', 'Tessera')), false)
    assert.equal(server.requests.length, 0)

    await run(['add', '--swift', 'ios-liquid-tab-bar', '--yes', '--registry', registry], cwd)
    assert.match(fs.readFileSync(path.join(cwd, 'Demo', 'Tessera', 'LiquidTabBar', 'LiquidTabBarApp.swift'), 'utf8'), /^@main/m)

    await assert.rejects(run(['add', '--swift', 'no-such-piece', '--registry', registry], cwd), (error) => {
      assert.match(error.stderr, /unknown SwiftUI piece 'no-such-piece'/)
      return true
    })
  } finally {
    server.close()
  }
})

test('a second SwiftUI piece shares identical helpers, renames a taken filename and names clashes', async () => {
  const registry = lockedRegistry()
  const cwd = xcodeProject()
  const run = cliWith({ TESSERA_UI_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-')) })
  const helper = 'import SwiftUI\nenum Reel { static let slow = 1.0 }\n'
  const freePiece = (slug, title, viewSource, helperSource) => {
    const manifest = JSON.parse(fs.readFileSync(path.join(registry, 'ios', 'glitch-text.json'), 'utf8'))
    Object.assign(manifest, { slug, title, name: `ios-${slug}` })
    manifest.requirements.assets = []
    manifest.files = [
      { path: `swift/${title}.swift`, role: 'component', language: 'swift', lines: 2 },
      { path: 'swift/Reel.swift', role: 'demo', language: 'swift', lines: 2 },
    ]
    fs.writeFileSync(path.join(registry, 'ios', `${slug}.json`), JSON.stringify(manifest))
    fs.mkdirSync(path.join(registry, 'ios', slug), { recursive: true })
    fs.writeFileSync(path.join(registry, 'ios', slug, `${title}.swift`), viewSource)
    fs.writeFileSync(path.join(registry, 'ios', slug, 'Reel.swift'), helperSource)
  }
  freePiece('first', 'First', 'import SwiftUI\nstruct First: View { var body: some View { Text("1") } }\n', helper)
  freePiece('second', 'Second', 'import SwiftUI\nstruct Second: View { var body: some View { Text("2") } }\n', helper)
  freePiece('third', 'Third', 'import SwiftUI\nstruct Third: View { var body: some View { Text("3") } }\n', `${helper}// newer\n`)

  await run(['add', 'first', '--yes', '--registry', registry], cwd)
  const second = await run(['add', 'second', '--yes', '--registry', registry], cwd)
  assert.match(second.stdout, /Skipped Reel\.swift: the same file is already at Demo\/Tessera\/First\/Reel\.swift/)
  assert.doesNotMatch(second.stdout, /Warning/)
  assert.equal(fs.existsSync(path.join(cwd, 'Demo', 'Tessera', 'Second', 'Reel.swift')), false)

  const third = await run(['add', 'third', '--yes', '--registry', registry], cwd)
  assert.equal(fs.existsSync(path.join(cwd, 'Demo', 'Tessera', 'Third', 'ThirdReel.swift')), true)
  assert.match(third.stdout, /Warning: 1 name in this piece already exists? in your project/)
  assert.match(third.stdout, /Reel {2}\(also in Demo\/Tessera\/First\/Reel\.swift\)/)
  assert.doesNotMatch(third.stdout, /@main was commented out/)
})

test('login --github reads Pro source with the buyer own gh login, and says so when GitHub refuses', async () => {
  const registry = lockedRegistry()
  const cwd = xcodeProject()
  // A stand-in `gh`: answers for the Pro repo and one file, refuses everything else.
  const binDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-gh-'))
  fs.writeFileSync(
    path.join(binDirectory, 'gh'),
    `#!/bin/sh
case "$*" in
  *"repos/owner/pro-repo --jq"*) echo owner/pro-repo ;;
  *"repos/owner/pro-repo/contents/registry/ios/liquid-tab-bar/swift/LiquidTabBarApp.swift"*) printf 'import SwiftUI\\nstruct LiquidTabBar: View { var body: some View { Text("bar") } }\\n' ;;
  *) echo "HTTP 404" >&2; exit 1 ;;
esac
`,
    { mode: 0o755 },
  )
  const environment = {
    TESSERA_UI_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-')),
    PATH: `${binDirectory}${path.delimiter}${process.env.PATH}`,
  }
  const run = cliWith({ ...environment, TESSERA_PRO_REPO: 'owner/pro-repo' })

  assert.match((await run(['login', '--github'], cwd)).stdout, /unlocked through your GitHub access/)
  assert.match((await run(['whoami'], cwd)).stdout, /through your GitHub access to owner\/pro-repo/)
  await run(['add', '--swift', 'liquid-tab-bar', '--yes', '--registry', registry], cwd)
  assert.match(
    fs.readFileSync(path.join(cwd, 'Demo', 'Tessera', 'LiquidTabBar', 'LiquidTabBarApp.swift'), 'utf8'),
    /struct LiquidTabBar: View/,
  )

  const refused = cliWith({ ...environment, TESSERA_UI_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-')), TESSERA_PRO_REPO: 'owner/another-repo' })
  await assert.rejects(refused(['login', '--github'], cwd), (error) => {
    assert.match(error.stderr, /GitHub would not let this account read owner\/another-repo/)
    assert.match(error.stderr, /Accept the invitation/)
    return true
  })
})

test('add takes a short name, installs the light version by default and the dark one with --dark', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-short-'))
  await cli(['init'], cwd)
  const light = await cli(['add', 'flashcard-flip', '--yes', '--skip-deps', '--registry', registryRoot], cwd)
  assert.match(light.stdout, /Install plan for application-flashcard-flip\/flashcard-flip-1\n/)
  assert.match(light.stdout, /Other versions \(--variant <id>\): .*flashcard-flip-1-dark/)
  assert.equal(fs.existsSync(path.join(cwd, 'components', 'ui', 'flashcard-flip-1.tsx')), true)

  await cli(['add', 'flashcard-flip', '--dark', '--yes', '--skip-deps', '--registry', registryRoot], cwd)
  assert.equal(fs.existsSync(path.join(cwd, 'components', 'ui', 'flashcard-flip-1-dark.tsx')), true)

  await assert.rejects(cli(['add', 'buttons', '--yes', '--registry', registryRoot], cwd), (error) => {
    assert.match(error.stderr, /'buttons' matches several components: application-buttons, marketing-buttons, neobrutalism-buttons/)
    return true
  })
  await assert.rejects(cli(['add', 'no-such-component', '--yes', '--registry', registryRoot], cwd), (error) => {
    assert.match(error.stderr, /unknown component 'no-such-component'/)
    return true
  })
})

test('while Pro is in preview a Pro piece installs from the site with no token', async () => {
  const registry = lockedRegistry()
  // The site during preview: the same manifest with its source, and the Swift file.
  const previewComponent = JSON.parse(fs.readFileSync(path.join(registry, 'components', 'application-pro-card.json'), 'utf8'))
  const previewFile = { format: 'tsx', path: 'files/application-pro-card/pro-card-1.tsx', variant: 'pro-card-1' }
  previewComponent.files = [previewFile]
  previewComponent.variants[0].files = [previewFile]
  const site = http.createServer((request, response) => {
    const body = {
      '/registry/components/application-pro-card.json': JSON.stringify(previewComponent),
      '/registry/files/application-pro-card/pro-card-1.tsx': proTsxSource,
      '/registry/ios/liquid-tab-bar/LiquidTabBarApp.swift': swiftSource,
    }[request.url]
    response.writeHead(body ? 200 : 404).end(body ?? 'not found')
  })
  await new Promise((resolve) => site.listen(0, '127.0.0.1', resolve))
  const run = cliWith({
    TESSERA_UI_CONFIG_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-config-')),
    TESSERA_UI_PREVIEW_URL: `http://127.0.0.1:${site.address().port}/registry`,
  })
  try {
    const webProject = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ui-web-'))
    fs.writeFileSync(path.join(webProject, 'package.json'), '{}')
    const web = await run(['add', 'application-pro-card', '--yes', '--skip-deps', '--registry', registry], webProject)
    assert.match(web.stdout, /Pro Card is a Pro piece, free while Tessera Pro is in preview/)
    assert.equal(fs.readFileSync(path.join(webProject, 'components', 'ui', 'pro-card-1.tsx'), 'utf8'), proTsxSource)

    const cwd = xcodeProject({ hasEntryPoint: false })
    await run(['add', '--swift', 'liquid-tab-bar', '--yes', '--registry', registry], cwd)
    assert.equal(fs.readFileSync(path.join(cwd, 'Demo', 'Tessera', 'LiquidTabBar', 'LiquidTabBarApp.swift'), 'utf8'), swiftSource)
  } finally {
    site.close()
  }
})
