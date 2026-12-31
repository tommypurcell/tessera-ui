// Rewrite installed component source to consume the theme's CSS variables.
//
// The registry ships components with literal Tailwind palette classes (e.g. `bg-indigo-600`) and
// their default JSX is hash-verified, so we never rewrite registry source. Instead, `theme apply`
// operates on the files already copied into the user's project: it swaps the brand/radius/font
// classes for arbitrary-value utilities backed by the canonical CSS variables, with the literal
// value kept as the fallback. That way a confirmed theme actually restyles installed components,
// and if a variable is unset the component still renders its original look.
//
//   bg-indigo-600  ->  bg-[var(--color-brand,#4f46e5)]
//   rounded-lg     ->  rounded-[var(--radius,0.5rem)]
//   font-sans      ->  font-[var(--font-sans,Inter,system-ui,sans-serif)]  (only if theme sets it)

import fs from 'node:fs'
import path from 'node:path'

import { PALETTE_HEX, PALETTE_SHADES, NEUTRAL_HUES } from './palette.mjs'
import { flattenTokens } from './tokens.mjs'

// Original Tailwind radius values. Every size maps to its own derived variable (see
// render-css.mjs), so a 12px brand radius scales `rounded-sm` .. `rounded-3xl` together.
// `rounded-full` (a pill/circle) and `rounded-none` are intentionally absent: they are shapes,
// not radius sizes, and must never follow the brand radius.
const RADIUS_SCALE_REM = {
  sm: '0.125rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.75rem',
  '2xl': '1rem',
  '3xl': '1.5rem',
}

// `rounded-t-lg`, `rounded-tl-xl`, `rounded-s-md`, ... as well as the all-corners `rounded-lg`.
const RADIUS_SIDES = 't|r|b|l|s|e|tl|tr|bl|br|ss|se|es|ee'

const COMPONENT_EXTENSIONS = ['.tsx', '.jsx', '.html', '.astro']

function collectComponentFiles(dir, found = []) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return found
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectComponentFiles(full, found)
    } else if (COMPONENT_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) {
      found.push(full)
    }
  }
  return found
}

// Utility prefixes that take a palette color. A bare arbitrary `var()` is ambiguous for the
// prefixes in AMBIGUOUS_COLOR_PREFIXES (`text-[var(--x)]` could be a font size, `border-[...]` a
// width, `ring-[...]` a width), so those get Tailwind's `color:` type hint.
const COLOR_PREFIXES = [
  'bg',
  'text',
  'border',
  'border-x',
  'border-y',
  'border-t',
  'border-r',
  'border-b',
  'border-l',
  'border-s',
  'border-e',
  'divide',
  'outline',
  'ring',
  'ring-offset',
  'inset-ring',
  'shadow',
  'inset-shadow',
  'fill',
  'stroke',
  'from',
  'via',
  'to',
  'decoration',
  'accent',
  'caret',
  'placeholder',
]
const AMBIGUOUS_COLOR_PREFIXES = new Set([
  'text',
  'border',
  'border-x',
  'border-y',
  'border-t',
  'border-r',
  'border-b',
  'border-l',
  'border-s',
  'border-e',
  'divide',
  'outline',
  'ring',
  'ring-offset',
  'inset-ring',
  'shadow',
  'inset-shadow',
  'stroke',
  'decoration',
])

// How much of the brand color a light tint keeps when mixed with white. Dark shades (500+) are
// the brand itself; tints (50-400) are the brand mixed toward white, higher % = closer to brand.
const TINT_BRAND_PERCENT = { 50: 8, 100: 15, 200: 28, 300: 45, 400: 70 }

// Build the arbitrary-value color for one palette shade. Spaces are underscores (Tailwind v4
// arbitrary-value syntax). The hex of the original shade is the var() fallback; for tints the
// fallback is the hue's 600 shade so the mix still approximates the original tint with no theme.
export function brandColorValue(hue, shade) {
  const shadeNumber = Number(shade)
  if (shadeNumber >= 500) {
    return `var(--color-brand,${PALETTE_HEX[hue][shade]})`
  }
  const fallbackBrand = PALETTE_HEX[hue]['600'] ?? PALETTE_HEX[hue]['500']
  return `color-mix(in_oklab,var(--color-brand,${fallbackBrand})_${TINT_BRAND_PERCENT[shade]}%,white)`
}

/**
 * Build the list of literal→var-backed class rewrites implied by a theme's tokens.
 * Each rewrite carries a `category` (color|radius|font) so callers can report accurately what
 * changed rather than claiming everything was rebranded.
 *
 * Color rewriting is deliberately conservative and opt-in: mapping every palette color to the
 * brand variable would recolor semantic colors (a green success badge, a red error) as the brand.
 * By default only radius and font are variabilized. Pass `options.colors` — a list of literal
 * color roots to treat as brand, e.g. ['indigo', 'rose-600'] — to also variabilize those, or
 * `options.allColors` to map every known palette shade (aggressive; use with review).
 */
export function buildRewrites(tokens, options = {}) {
  const flat = flattenTokens(tokens)
  const rewrites = []

  if (flat['colors.brand'] && (options.allColors || (options.colors && options.colors.length))) {
    const targets = options.allColors
      ? allChromaticTargets()
      : normalizeColorTargets(options.colors)
    if (targets.size) {
      const huePattern = [...targets.keys()].join('|')
      const prefixPattern = [...COLOR_PREFIXES].sort((a, b) => b.length - a.length).join('|')
      // Utility with any variant prefix in front (hover:, group-hover:, md:, ...), an optional
      // opacity suffix (/50 or /[0.3]), and no word character after the shade.
      rewrites.push({
        category: 'color',
        pattern: new RegExp(
          `(?<![\\w\\[-])(${prefixPattern})-(${huePattern})-(${PALETTE_SHADES.join('|')})(\\/(?:\\d{1,3}|\\[[^\\]\\s]+\\]))?(?![\\w-])`,
          'g',
        ),
        replacement: (match, prefix, hue, shade, opacity = '') => {
          if (!targets.get(hue).has(shade) || !PALETTE_HEX[hue]?.[shade]) {
            return match
          }
          const typeHint = AMBIGUOUS_COLOR_PREFIXES.has(prefix) ? 'color:' : ''
          return `${prefix}-[${typeHint}${brandColorValue(hue, shade)}]${opacity}`
        },
      })
    }
  }

  if (flat['radius.DEFAULT']) {
    for (const [size, rem] of Object.entries(RADIUS_SCALE_REM)) {
      rewrites.push({
        category: 'radius',
        pattern: new RegExp(`(?<![\\w-])rounded(-(?:${RADIUS_SIDES}))?-${size}(?![\\w-])`, 'g'),
        replacement: (_match, side = '') => `rounded${side}-[var(--radius-${size},${rem})]`,
      })
    }
    // Bare `rounded` is Tailwind's 0.25rem step, between sm and md: sm is the closest derived size.
    rewrites.push({
      category: 'radius',
      pattern: new RegExp(`(?<![\\w-])rounded(-(?:${RADIUS_SIDES}))?(?![\\w-])`, 'g'),
      replacement: (_match, side = '') => `rounded${side}-[var(--radius-sm,0.25rem)]`,
    })
  }

  if (flat['fontFamily.sans']) {
    rewrites.push({
      category: 'font',
      pattern: /\bfont-sans\b/g,
      replacement: `font-[var(--font-sans,${flat['fontFamily.sans'].replace(/\s+/g, '_')})]`,
    })
  }

  return rewrites
}

// hue -> Set of shades, covering every chromatic hue (neutrals excluded) for `--all-colors`.
function allChromaticTargets() {
  const targets = new Map()
  for (const hue of Object.keys(PALETTE_HEX)) {
    if (!NEUTRAL_HUES.includes(hue)) {
      targets.set(hue, new Set(PALETTE_SHADES))
    }
  }
  return targets
}

// Expand user color targets into hue -> Set of shades. A bare hue ("indigo") covers every shade
// 50-950; an explicit shade ("indigo-600") covers just that one.
function normalizeColorTargets(colors) {
  const targets = new Map()
  for (const raw of colors) {
    const [hue, shade] = String(raw)
      .trim()
      .toLowerCase()
      .split(/-(?=\d+$)/)
    if (!PALETTE_HEX[hue]) {
      continue
    }
    if (!targets.has(hue)) {
      targets.set(hue, new Set())
    }
    if (shade) {
      targets.get(hue).add(shade)
    } else {
      PALETTE_SHADES.forEach((each) => targets.get(hue).add(each))
    }
  }
  return targets
}

/**
 * Apply theme rewrites to the component files in `componentDirectory`.
 *
 * @param {object} [options]
 * @param {boolean} [options.dryRun]   compute changes without writing any files
 * @param {string[]} [options.colors]  literal color roots to treat as brand (e.g. ['indigo'])
 * @param {boolean} [options.allColors] variabilize every known palette color (aggressive)
 * @returns {{files: {path:string, changes:number}[], total:number, byCategory:{color:number,radius:number,font:number}, dryRun:boolean}}
 */
export function applyThemeToDirectory(cwd, componentDirectory, tokens, options = {}) {
  const rewrites = buildRewrites(tokens, options)
  const root = path.resolve(cwd, componentDirectory)
  if (!fs.existsSync(root)) {
    throw new Error(`component directory not found: ${componentDirectory}`)
  }
  const files = []
  const byCategory = { color: 0, radius: 0, font: 0 }
  let total = 0
  for (const file of collectComponentFiles(root)) {
    const original = fs.readFileSync(file, 'utf8')
    let updated = original
    let changes = 0
    for (const { pattern, replacement, category } of rewrites) {
      updated = updated.replace(pattern, (...args) => {
        changes += 1
        byCategory[category] += 1
        return typeof replacement === 'function' ? replacement(...args) : replacement
      })
    }
    if (changes > 0 && updated !== original) {
      if (!options.dryRun) {
        fs.writeFileSync(file, updated)
      }
      files.push({ path: path.relative(cwd, file), changes })
      total += changes
    }
  }
  return { files, total, byCategory, dryRun: Boolean(options.dryRun) }
}
