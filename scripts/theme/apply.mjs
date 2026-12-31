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
//   font-sans      ->  font-[family-name:var(--font-sans,Inter,system-ui,sans-serif)]  (only if theme sets it)

import fs from 'node:fs'
import path from 'node:path'

import { flattenTokens } from './tokens.mjs'

// Tailwind v4's default accent scales (tailwindcss/theme.css). When a theme defines a `brand`
// scale, `bg-indigo-400` becomes `bg-[var(--color-brand-400,<indigo-400>)]`, shade for shade,
// so dark variants (which use the lighter shades) keep their designed contrast.
const TAILWIND_ACCENT_SHADES = {
  'emerald-50': 'oklch(97.9% 0.021 166.113)',
  'emerald-100': 'oklch(95% 0.052 163.051)',
  'emerald-200': 'oklch(90.5% 0.093 164.15)',
  'emerald-300': 'oklch(84.5% 0.143 164.978)',
  'emerald-400': 'oklch(76.5% 0.177 163.223)',
  'emerald-500': 'oklch(69.6% 0.17 162.48)',
  'emerald-600': 'oklch(59.6% 0.145 163.225)',
  'emerald-700': 'oklch(50.8% 0.118 165.612)',
  'emerald-800': 'oklch(43.2% 0.095 166.913)',
  'emerald-900': 'oklch(37.8% 0.077 168.94)',
  'emerald-950': 'oklch(26.2% 0.051 172.552)',
  'teal-50': 'oklch(98.4% 0.014 180.72)',
  'teal-100': 'oklch(95.3% 0.051 180.801)',
  'teal-200': 'oklch(91% 0.096 180.426)',
  'teal-300': 'oklch(85.5% 0.138 181.071)',
  'teal-400': 'oklch(77.7% 0.152 181.912)',
  'teal-500': 'oklch(70.4% 0.14 182.503)',
  'teal-600': 'oklch(60% 0.118 184.704)',
  'teal-700': 'oklch(51.1% 0.096 186.391)',
  'teal-800': 'oklch(43.7% 0.078 188.216)',
  'teal-900': 'oklch(38.6% 0.063 188.416)',
  'teal-950': 'oklch(27.7% 0.046 192.524)',
  'cyan-50': 'oklch(98.4% 0.019 200.873)',
  'cyan-100': 'oklch(95.6% 0.045 203.388)',
  'cyan-200': 'oklch(91.7% 0.08 205.041)',
  'cyan-300': 'oklch(86.5% 0.127 207.078)',
  'cyan-400': 'oklch(78.9% 0.154 211.53)',
  'cyan-500': 'oklch(71.5% 0.143 215.221)',
  'cyan-600': 'oklch(60.9% 0.126 221.723)',
  'cyan-700': 'oklch(52% 0.105 223.128)',
  'cyan-800': 'oklch(45% 0.085 224.283)',
  'cyan-900': 'oklch(39.8% 0.07 227.392)',
  'cyan-950': 'oklch(30.2% 0.056 229.695)',
  'sky-50': 'oklch(97.7% 0.013 236.62)',
  'sky-100': 'oklch(95.1% 0.026 236.824)',
  'sky-200': 'oklch(90.1% 0.058 230.902)',
  'sky-300': 'oklch(82.8% 0.111 230.318)',
  'sky-400': 'oklch(74.6% 0.16 232.661)',
  'sky-500': 'oklch(68.5% 0.169 237.323)',
  'sky-600': 'oklch(58.8% 0.158 241.966)',
  'sky-700': 'oklch(50% 0.134 242.749)',
  'sky-800': 'oklch(44.3% 0.11 240.79)',
  'sky-900': 'oklch(39.1% 0.09 240.876)',
  'sky-950': 'oklch(29.3% 0.066 243.157)',
  'blue-50': 'oklch(97% 0.014 254.604)',
  'blue-100': 'oklch(93.2% 0.032 255.585)',
  'blue-200': 'oklch(88.2% 0.059 254.128)',
  'blue-300': 'oklch(80.9% 0.105 251.813)',
  'blue-400': 'oklch(70.7% 0.165 254.624)',
  'blue-500': 'oklch(62.3% 0.214 259.815)',
  'blue-600': 'oklch(54.6% 0.245 262.881)',
  'blue-700': 'oklch(48.8% 0.243 264.376)',
  'blue-800': 'oklch(42.4% 0.199 265.638)',
  'blue-900': 'oklch(37.9% 0.146 265.522)',
  'blue-950': 'oklch(28.2% 0.091 267.935)',
  'indigo-50': 'oklch(96.2% 0.018 272.314)',
  'indigo-100': 'oklch(93% 0.034 272.788)',
  'indigo-200': 'oklch(87% 0.065 274.039)',
  'indigo-300': 'oklch(78.5% 0.115 274.713)',
  'indigo-400': 'oklch(67.3% 0.182 276.935)',
  'indigo-500': 'oklch(58.5% 0.233 277.117)',
  'indigo-600': 'oklch(51.1% 0.262 276.966)',
  'indigo-700': 'oklch(45.7% 0.24 277.023)',
  'indigo-800': 'oklch(39.8% 0.195 277.366)',
  'indigo-900': 'oklch(35.9% 0.144 278.697)',
  'indigo-950': 'oklch(25.7% 0.09 281.288)',
  'violet-50': 'oklch(96.9% 0.016 293.756)',
  'violet-100': 'oklch(94.3% 0.029 294.588)',
  'violet-200': 'oklch(89.4% 0.057 293.283)',
  'violet-300': 'oklch(81.1% 0.111 293.571)',
  'violet-400': 'oklch(70.2% 0.183 293.541)',
  'violet-500': 'oklch(60.6% 0.25 292.717)',
  'violet-600': 'oklch(54.1% 0.281 293.009)',
  'violet-700': 'oklch(49.1% 0.27 292.581)',
  'violet-800': 'oklch(43.2% 0.232 292.759)',
  'violet-900': 'oklch(38% 0.189 293.745)',
  'violet-950': 'oklch(28.3% 0.141 291.089)',
  'purple-50': 'oklch(97.7% 0.014 308.299)',
  'purple-100': 'oklch(94.6% 0.033 307.174)',
  'purple-200': 'oklch(90.2% 0.063 306.703)',
  'purple-300': 'oklch(82.7% 0.119 306.383)',
  'purple-400': 'oklch(71.4% 0.203 305.504)',
  'purple-500': 'oklch(62.7% 0.265 303.9)',
  'purple-600': 'oklch(55.8% 0.288 302.321)',
  'purple-700': 'oklch(49.6% 0.265 301.924)',
  'purple-800': 'oklch(43.8% 0.218 303.724)',
  'purple-900': 'oklch(38.1% 0.176 304.987)',
  'purple-950': 'oklch(29.1% 0.149 302.717)',
  'pink-50': 'oklch(97.1% 0.014 343.198)',
  'pink-100': 'oklch(94.8% 0.028 342.258)',
  'pink-200': 'oklch(89.9% 0.061 343.231)',
  'pink-300': 'oklch(82.3% 0.12 346.018)',
  'pink-400': 'oklch(71.8% 0.202 349.761)',
  'pink-500': 'oklch(65.6% 0.241 354.308)',
  'pink-600': 'oklch(59.2% 0.249 0.584)',
  'pink-700': 'oklch(52.5% 0.223 3.958)',
  'pink-800': 'oklch(45.9% 0.187 3.815)',
  'pink-900': 'oklch(40.8% 0.153 2.432)',
  'pink-950': 'oklch(28.4% 0.109 3.907)',
  'rose-50': 'oklch(96.9% 0.015 12.422)',
  'rose-100': 'oklch(94.1% 0.03 12.58)',
  'rose-200': 'oklch(89.2% 0.058 10.001)',
  'rose-300': 'oklch(81% 0.117 11.638)',
  'rose-400': 'oklch(71.2% 0.194 13.428)',
  'rose-500': 'oklch(64.5% 0.246 16.439)',
  'rose-600': 'oklch(58.6% 0.253 17.585)',
  'rose-700': 'oklch(51.4% 0.222 16.935)',
  'rose-800': 'oklch(45.5% 0.188 13.697)',
  'rose-900': 'oklch(41% 0.159 10.272)',
  'rose-950': 'oklch(27.1% 0.105 12.094)',
}

const RADIUS_SCALE_KEYS = ['xs', 'md', 'xl', '2xl', '3xl']

// Tailwind palette shades we map back to a hex, so a class like `bg-indigo-600` can carry a
// sensible literal fallback alongside the brand variable.
const PALETTE_HEX = {
  'indigo-600': '#4f46e5',
  'indigo-500': '#6366f1',
  'blue-600': '#2563eb',
  'blue-500': '#3b82f6',
  'violet-600': '#7c3aed',
  'sky-600': '#0284c7',
  'emerald-600': '#059669',
  'teal-600': '#0d9488',
  'rose-600': '#e11d48',
  'pink-600': '#db2777',
  'purple-600': '#9333ea',
}

const RADIUS_REM = {
  sm: '0.125rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.75rem',
  '2xl': '1rem',
  '3xl': '1.5rem',
  full: '9999px',
}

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

const COLOR_PREFIXES = [
  'bg',
  'text',
  'border',
  'ring',
  'fill',
  'stroke',
  'from',
  'to',
  'via',
  'outline',
  'decoration',
  'shadow',
  'divide',
  'accent',
  'caret',
  'placeholder',
]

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

  const hasBrandScale = Boolean(tokens.palette?.brand && typeof tokens.palette.brand === 'object')
  const wantsColors = options.allColors || (options.colors && options.colors.length)

  if (hasBrandScale && wantsColors) {
    // Shade-for-shade: indigo-600 -> brand-600, indigo-400 -> brand-400, and so on.
    const wantedShadeKeys = options.allColors
      ? Object.keys(TAILWIND_ACCENT_SHADES)
      : normalizeAccentTargets(options.colors)
    for (const shadeKey of wantedShadeKeys) {
      const shadeNumber = shadeKey.split('-').pop()
      if (!tokens.palette.brand[shadeNumber]) {
        continue
      }
      const fallbackValue = TAILWIND_ACCENT_SHADES[shadeKey].replace(/\s+/g, '_')
      for (const prefix of COLOR_PREFIXES) {
        rewrites.push({
          category: 'color',
          pattern: new RegExp(`\\b${prefix}-${shadeKey}(/\\d{1,3})?\\b`, 'g'),
          replacement: (_match, opacity = '') =>
            `${prefix}-[var(--color-brand-${shadeNumber},${fallbackValue})]${opacity}`,
        })
      }
    }
  } else if (flat['colors.brand'] && wantsColors) {
    const brand = flat['colors.brand']
    const wanted = options.allColors
      ? Object.keys(PALETTE_HEX)
      : normalizeColorTargets(options.colors)
    // Also cover opacity modifiers like `bg-rose-600/10`.
    for (const shadeKey of wanted) {
      const hex = PALETTE_HEX[shadeKey] ?? brand
      for (const prefix of COLOR_PREFIXES) {
        rewrites.push({
          category: 'color',
          pattern: new RegExp(`\\b${prefix}-${shadeKey}(/\\d{1,3})?\\b`, 'g'),
          replacement: (_match, opacity = '') => `${prefix}-[var(--color-brand,${hex})]${opacity}`,
        })
      }
    }
  }

  // A theme that sets the radius scale (radius.md, radius.xl, ...) reaches Tailwind's own
  // rounded-* utilities through @theme, keeping each size distinct. Collapsing every size into
  // one --radius would flatten that hierarchy, so only single-radius themes are rewritten.
  const hasRadiusScale = RADIUS_SCALE_KEYS.some((radiusKey) => flat[`radius.${radiusKey}`])
  if (flat['radius.DEFAULT'] && !hasRadiusScale) {
    for (const [key, rem] of Object.entries(RADIUS_REM)) {
      rewrites.push({
        category: 'radius',
        pattern: new RegExp(`\\brounded-${key}\\b`, 'g'),
        replacement: `rounded-[var(--radius,${rem})]`,
      })
    }
    rewrites.push({
      category: 'radius',
      pattern: /\brounded\b(?!-)/g,
      replacement: `rounded-[var(--radius,0.25rem)]`,
    })
  }

  if (flat['fontFamily.sans']) {
    rewrites.push({
      category: 'font',
      // The lookbehind keeps a rerun from matching the `--font-sans` inside an earlier rewrite.
      pattern: /(?<![\w-])font-sans\b/g,
      // `family-name:` is required: Tailwind v4 reads a bare `font-[var(...)]` as font-weight.
      replacement: `font-[family-name:var(--font-sans,${flat['fontFamily.sans'].replace(/\s+/g, '_')})]`,
    })
  }

  return rewrites
}

// Expand a user color target like "indigo" into all known shades of that hue, or pass through
// an explicit "indigo-600".
function normalizeColorTargets(colors) {
  const targets = []
  for (const raw of colors) {
    const color = String(raw).trim()
    if (PALETTE_HEX[color]) {
      targets.push(color)
    } else {
      // A bare hue name: include every shade we know for it.
      const shades = Object.keys(PALETTE_HEX).filter((key) => key.startsWith(`${color}-`))
      targets.push(...shades)
    }
  }
  return targets
}

// Like normalizeColorTargets, over the full Tailwind accent scales: "indigo" means every shade
// from 50 to 950, "indigo-600" means just that one.
function normalizeAccentTargets(colors) {
  const targets = []
  for (const rawColor of colors) {
    const colorName = String(rawColor).trim()
    if (TAILWIND_ACCENT_SHADES[colorName]) {
      targets.push(colorName)
    } else {
      targets.push(
        ...Object.keys(TAILWIND_ACCENT_SHADES).filter((shadeKey) => shadeKey.startsWith(`${colorName}-`)),
      )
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
