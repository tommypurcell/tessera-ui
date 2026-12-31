// Shared token vocabulary for the Tessera UI theme system.
//
// Tokens are grouped by kind. The scanner, the design.md importer, and the CLI all speak
// this shape so they can be merged and compared without special-casing each source.

/**
 * The canonical CSS variables that themeable components read. `eject` renders these into
 * a `@theme` block; components reference them with fallbacks so untouched source still
 * renders today's defaults, e.g. `bg-[var(--color-brand,#4f46e5)]`.
 */
export const cssVariableMap = {
  'colors.brand': '--color-brand',
  'colors.brand-fg': '--color-brand-fg',
  'colors.surface': '--color-surface',
  'colors.surface-fg': '--color-surface-fg',
  'colors.muted': '--color-muted',
  'colors.border': '--color-border',
  'radius.DEFAULT': '--radius',
  'radius.xs': '--radius-xs',
  'radius.sm': '--radius-sm',
  'radius.md': '--radius-md',
  'radius.lg': '--radius-lg',
  'radius.xl': '--radius-xl',
  'radius.2xl': '--radius-2xl',
  'radius.3xl': '--radius-3xl',
  'fontFamily.sans': '--font-sans',
  // Headings: theme.css also sets h1-h3 to this family, so parts pick it up unedited.
  'fontFamily.display': '--font-display',
  'fontFamily.mono': '--font-mono',
  'shadow.DEFAULT': '--shadow',
  'shadow.xs': '--shadow-xs',
  'shadow.sm': '--shadow-sm',
  'shadow.md': '--shadow-md',
  'shadow.lg': '--shadow-lg',
  'shadow.xl': '--shadow-xl',
  // Tailwind v4's base spacing unit: every p-*, m-*, gap-* is a multiple of it (density).
  'spacing.DEFAULT': '--spacing',
}

// `palette` redefines whole Tailwind color scales: `palette.gray` = {50: '#…', …, 950: '#…'}
// becomes `--color-gray-50` … `--color-gray-950`, so every `text-gray-*`/`bg-gray-*` class in
// installed parts follows the theme. A plain string (`palette.white`) becomes `--color-white`.
// `fontImports` holds stylesheet URLs (Google Fonts CSS) that load the fonts the theme names;
// `theme eject` adds them to the global stylesheet so a named font never silently falls back.
export const tokenGroups = [
  'colors',
  'palette',
  'radius',
  'fontFamily',
  'fontImports',
  'shadow',
  'spacing',
]

/** An empty token document. */
export function emptyTokens() {
  return {
    colors: {},
    palette: {},
    radius: {},
    fontFamily: {},
    fontImports: {},
    shadow: {},
    spacing: {},
  }
}

const PALETTE_NAME = /^[a-z][a-z0-9-]*$/

/**
 * The `--color-*` declarations a token document's `palette` group implies, in order:
 * [['--color-gray-50', '#faf8f4'], …, ['--color-white', '#fffdf9']].
 */
export function listPaletteVariables(tokens) {
  const paletteVariables = []
  for (const [paletteName, paletteValue] of Object.entries(tokens.palette ?? {})) {
    if (!PALETTE_NAME.test(paletteName)) {
      continue
    }
    if (typeof paletteValue === 'string') {
      paletteVariables.push([`--color-${paletteName}`, paletteValue])
      continue
    }
    for (const [shadeKey, shadeValue] of Object.entries(paletteValue ?? {})) {
      if (/^\d{2,3}$/.test(shadeKey)) {
        paletteVariables.push([`--color-${paletteName}-${shadeKey}`, shadeValue])
      }
    }
  }
  return paletteVariables
}

/**
 * Merge token documents left-to-right; later sources win per individual token (not per
 * group), so a Tailwind config brand color survives even if a lower-priority source only
 * contributes a radius.
 */
export function mergeTokens(...documents) {
  const merged = emptyTokens()
  for (const document of documents) {
    if (!document) {
      continue
    }
    for (const group of tokenGroups) {
      Object.assign(merged[group], document[group] ?? {})
    }
  }
  return merged
}

/** Drop empty groups so serialized output stays tidy. */
export function pruneTokens(tokens) {
  const pruned = {}
  for (const group of tokenGroups) {
    if (tokens[group] && Object.keys(tokens[group]).length > 0) {
      pruned[group] = tokens[group]
    }
  }
  return pruned
}

/** Flatten `{colors:{brand:"#..."}}` into `{"colors.brand":"#..."}` for evidence keying. */
export function flattenTokens(tokens) {
  const flat = {}
  for (const group of tokenGroups) {
    for (const [name, value] of Object.entries(tokens[group] ?? {})) {
      if (value && typeof value === 'object') {
        // A palette scale: `palette.gray.50`.
        for (const [shadeKey, shadeValue] of Object.entries(value)) {
          flat[`${group}.${name}.${shadeKey}`] = shadeValue
        }
      } else {
        flat[`${group}.${name}`] = value
      }
    }
  }
  return flat
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const LENGTH = /^-?[\d.]+(?:px|rem|em|%|vh|vw)$/i

/** Accept only values that look like the kind of token their group expects. */
export function isPlausibleTokenValue(group, value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return false
  }
  const trimmed = value.trim()
  switch (group) {
    case 'palette':
    case 'colors':
      return (
        HEX.test(trimmed) ||
        /^(rgb|rgba|hsl|hsla|oklch|color)\(/i.test(trimmed) ||
        /^var\(--/.test(trimmed)
      )
    case 'radius':
    case 'spacing':
      return LENGTH.test(trimmed) || trimmed === '0' || /^var\(--/.test(trimmed)
    case 'fontFamily':
      return /[a-z]/i.test(trimmed)
    case 'fontImports':
      return /^https:\/\/[^\s"'()]+$/.test(trimmed)
    case 'shadow':
      return /\d/.test(trimmed) || trimmed === 'none'
    default:
      return false
  }
}
