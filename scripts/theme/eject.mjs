// Render confirmed tokens into a Tailwind v4 `theme.css`.
//
// Components read canonical CSS variables (see tokens.mjs). `eject` writes both a `@theme`
// block (so Tailwind generates utilities) and a `:root` block (so raw var() references and
// non-Tailwind CSS resolve). Only tokens that map to a canonical variable are emitted.

import fs from 'node:fs'
import path from 'node:path'

// The renderer lives in render-css.mjs (no node: imports) so the website can share it.
export { renderThemeCss } from './render-css.mjs'

// Candidate global stylesheets, in the order projects most commonly keep their Tailwind entry.
const GLOBAL_STYLESHEET_CANDIDATES = [
  'app/globals.css',
  'src/app/globals.css',
  'styles/globals.css',
  'src/styles/globals.css',
  'src/styles/index.css',
  'src/index.css',
  'src/app.css',
  'src/App.css',
  'app.css',
  'globals.css',
  'index.css',
]

/** Find the project's global stylesheet, preferring one that already loads Tailwind. */
export function findGlobalStylesheet(cwd) {
  const existing = GLOBAL_STYLESHEET_CANDIDATES.map((rel) => path.join(cwd, rel)).filter((file) =>
    fs.existsSync(file),
  )
  if (!existing.length) {
    return null
  }
  // Prefer a stylesheet that references Tailwind (@import "tailwindcss" or @tailwind).
  const withTailwind = existing.find((file) =>
    /@import\s+["']tailwindcss|@tailwind\b/.test(fs.readFileSync(file, 'utf8')),
  )
  return withTailwind ?? existing[0]
}

/**
 * Ensure the global stylesheet imports the generated theme.css.
 * Idempotent: does nothing if an import of the same file is already present.
 * @returns {{status:'added'|'present'|'not-found', stylesheet?:string, importLine?:string}}
 */
export function linkThemeCss(cwd, themeCssPath) {
  const stylesheet = findGlobalStylesheet(cwd)
  if (!stylesheet) {
    // No stylesheet to anchor a relative path to; suggest a plain same-dir import.
    return { status: 'not-found', importLine: `@import './${path.basename(themeCssPath)}';` }
  }
  let relImport = path
    .relative(path.dirname(stylesheet), path.resolve(cwd, themeCssPath))
    .split(path.sep)
    .join('/')
  // Same-directory imports need an explicit `./`; `../` paths already have their prefix.
  if (!relImport.startsWith('.')) {
    relImport = `./${relImport}`
  }
  const importLine = `@import '${relImport}';`
  const source = fs.readFileSync(stylesheet, 'utf8')
  // Already importing theme.css (any relative path ending in the same basename)?
  const basename = path.basename(themeCssPath)
  const alreadyImported = new RegExp(
    `@import\\s+["'][^"']*${basename.replace(/\./g, '\\.')}["']`,
  ).test(source)
  if (alreadyImported) {
    return { status: 'present', stylesheet: path.relative(cwd, stylesheet), importLine }
  }
  // Insert after the Tailwind import if present, else at the very top.
  const tailwindImport = source.match(/^.*@import\s+["']tailwindcss["'].*$/m)
  let updated
  if (tailwindImport) {
    updated = source.replace(tailwindImport[0], `${tailwindImport[0]}\n${importLine}`)
  } else {
    updated = `${importLine}\n${source}`
  }
  fs.writeFileSync(stylesheet, updated)
  return { status: 'added', stylesheet: path.relative(cwd, stylesheet), importLine }
}

/**
 * Put `@import url(...)` lines for the theme's font stylesheets at the very top of the global
 * stylesheet. CSS ignores an @import that follows other rules, and theme.css is imported after
 * Tailwind, so the font imports cannot live inside theme.css. Idempotent per URL, and removes
 * imports listed in `previousFontImportUrls` (the theme being replaced) that are no longer used.
 * @returns {{status:'added'|'present'|'not-found'|'none', stylesheet?:string, importLines:string[]}}
 */
export function linkFontImports(cwd, fontImportUrls, previousFontImportUrls = []) {
  const importLines = fontImportUrls.map((fontImportUrl) => `@import url('${fontImportUrl}');`)
  const stylesheet = findGlobalStylesheet(cwd)
  if (!stylesheet) {
    return { status: importLines.length ? 'not-found' : 'none', importLines }
  }
  // Drop font imports an earlier theme added that this theme no longer uses.
  const staleFontImportUrls = previousFontImportUrls.filter(
    (previousUrl) => !fontImportUrls.includes(previousUrl),
  )
  let source = fs.readFileSync(stylesheet, 'utf8')
  if (staleFontImportUrls.length) {
    source = source
      .split('\n')
      .filter((lineText) => !staleFontImportUrls.some((staleUrl) => lineText.includes(staleUrl)))
      .join('\n')
    fs.writeFileSync(stylesheet, source)
  }
  if (!importLines.length) {
    return { status: 'none', importLines }
  }
  const missingImportLines = importLines.filter(
    (importLine, importIndex) => !source.includes(fontImportUrls[importIndex]),
  )
  const stylesheetPath = path.relative(cwd, stylesheet)
  if (!missingImportLines.length) {
    return { status: 'present', stylesheet: stylesheetPath, importLines }
  }
  fs.writeFileSync(stylesheet, `${missingImportLines.join('\n')}\n${source}`)
  return { status: 'added', stylesheet: stylesheetPath, importLines: missingImportLines }
}

/**
 * Variables that theme.css sets but the global stylesheet also declares itself (for example a
 * hand-written `@theme { --font-sans: …; --color-gray-50: … }`). Those declarations come after
 * the theme.css import, so they silently win; the caller warns about them.
 * @returns {{stylesheet:string|null, variableNames:string[]}}
 */
export function findStylesheetOverrides(cwd, themeCss) {
  const stylesheet = findGlobalStylesheet(cwd)
  if (!stylesheet) {
    return { stylesheet: null, variableNames: [] }
  }
  const themeVariableNames = new Set(
    [...themeCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gim)].map(([, variableName]) => variableName),
  )
  const stylesheetSource = fs.readFileSync(stylesheet, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const declaredVariableNames = new Set(
    [...stylesheetSource.matchAll(/(?:^|[;{\s])(--[a-z0-9-]+)\s*:/gim)].map(
      ([, variableName]) => variableName,
    ),
  )
  return {
    stylesheet: path.relative(cwd, stylesheet),
    variableNames: [...themeVariableNames].filter((variableName) =>
      declaredVariableNames.has(variableName),
    ),
  }
}
