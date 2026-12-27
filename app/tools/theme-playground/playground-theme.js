// The theme playground's settings, and how they turn into Tessera theme tokens.
//
// Settings are what the controls hold (a mode id, an accent id, a radius in px...).
// `buildThemeTokens` turns them into the same token document `tessera-ui theme` stores in
// tessera-ui.json, so `renderThemeCss` (shared with `theme eject`) writes the copyable CSS.
// Pure module: no React, no DOM, so `tests/cli.test.js` can import it too.

import { renderThemeCss } from '../../../scripts/theme/render-css.mjs'

export const PLAYGROUND_CSS_HEADER =
  "/* Tessera UI theme. Paste into your global stylesheet, after @import 'tailwindcss'. */"

// Surface colors per mode. `canvas` is preview-only (the app background behind cards); the
// theme system has no token for it, so it is never exported.
export const THEME_MODES = [
  {
    id: 'light',
    label: 'Light',
    surface: '#ffffff',
    surfaceForeground: '#0e0e10',
    muted: '#6b6b72',
    border: '#e4e4e7',
    canvas: '#f5f5f6',
    isDark: false,
  },
  {
    id: 'soft',
    label: 'Soft',
    surface: '#f3f3f1',
    surfaceForeground: '#1a1a18',
    muted: '#66655f',
    border: '#dcdbd5',
    canvas: '#e8e7e2',
    isDark: false,
  },
  {
    id: 'dark',
    label: 'Dark',
    surface: '#1c1c1f',
    surfaceForeground: '#ededef',
    muted: '#9b9ba3',
    border: '#2e2e33',
    canvas: '#131315',
    isDark: true,
  },
  {
    id: 'ink',
    label: 'Ink',
    surface: '#0d0d0f',
    surfaceForeground: '#e4e4e7',
    muted: '#86868f',
    border: '#1f1f24',
    canvas: '#000000',
    isDark: true,
  },
]

export const ACCENT_COLORS = [
  { id: 'indigo', label: 'Indigo', hex: '#4f46e5' },
  { id: 'blue', label: 'Blue', hex: '#2563eb' },
  { id: 'teal', label: 'Teal', hex: '#0d9488' },
  { id: 'green', label: 'Green', hex: '#16a34a' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'orange', label: 'Orange', hex: '#ea580c' },
  { id: 'rose', label: 'Rose', hex: '#e11d48' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
]

// `value` is what the theme exports; `previewValue` uses the fonts this site already loads
// (next/font variables), so the preview shows the real face without a second download.
export const FONT_CHOICES = [
  {
    id: 'inter',
    label: 'Inter',
    value: 'Inter, ui-sans-serif, system-ui, sans-serif',
    previewValue: 'var(--font-inter), ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'geist',
    label: 'Geist',
    value: 'Geist, ui-sans-serif, system-ui, sans-serif',
    previewValue: 'var(--font-geist), ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'system',
    label: 'System',
    value: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    previewValue: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  {
    id: 'serif',
    label: 'Serif',
    value: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
    previewValue: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
  },
]

export const MONO_FONT_VALUE = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

export const SHADOW_CHOICES = [
  { id: 'flat', label: 'Flat', value: 'none' },
  { id: 'soft', label: 'Soft', value: '0 1px 2px rgb(0 0 0 / 0.05), 0 1px 3px rgb(0 0 0 / 0.08)' },
  { id: 'lifted', label: 'Lifted', value: '0 12px 32px -12px rgb(0 0 0 / 0.28), 0 2px 6px rgb(0 0 0 / 0.06)' },
]

export const PREVIEW_LAYOUTS = [
  { id: 'fit', label: 'Fit' },
  { id: 'fill', label: 'Fill' },
]

export const RADIUS_RANGE = { minimum: 0, maximum: 20, step: 1 }
// Base spacing unit in px. Tailwind's default is 4px (0.25rem).
export const DENSITY_RANGE = { minimum: 3, maximum: 5, step: 0.25 }

export const DEFAULT_SETTINGS = {
  mode: 'light',
  accent: 'indigo',
  radius: 8,
  density: 4,
  font: 'inter',
  shadow: 'soft',
  layout: 'fit',
}

function findById(choiceList, choiceId) {
  return choiceList.find(({ id }) => id === choiceId) ?? choiceList[0]
}

export function findThemeMode(modeId) {
  return findById(THEME_MODES, modeId)
}

export function findAccentColor(accentId) {
  return findById(ACCENT_COLORS, accentId)
}

export function findFontChoice(fontId) {
  return findById(FONT_CHOICES, fontId)
}

export function findShadowChoice(shadowId) {
  return findById(SHADOW_CHOICES, shadowId)
}

// px -> rem with at most three decimals and no trailing zeros: 8 -> "0.5rem", 0 -> "0rem".
export function formatRem(pixelValue) {
  const remNumber = Math.round((pixelValue / 16) * 1000) / 1000
  return `${remNumber}rem`
}

function relativeLuminance(hexColor) {
  const channelValues = [1, 3, 5].map((channelOffset) => {
    const channelNumber = parseInt(hexColor.slice(channelOffset, channelOffset + 2), 16) / 255
    return channelNumber <= 0.03928 ? channelNumber / 12.92 : ((channelNumber + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channelValues[0] + 0.7152 * channelValues[1] + 0.0722 * channelValues[2]
}

function contrastRatio(firstHex, secondHex) {
  const [lighter, darker] = [relativeLuminance(firstHex), relativeLuminance(secondHex)].sort(
    (first, second) => second - first,
  )
  return (lighter + 0.05) / (darker + 0.05)
}

// Text on the accent: white unless near-black reads better (amber, for one).
export function pickBrandForeground(brandHex) {
  const nearBlack = '#111113'
  return contrastRatio(brandHex, '#ffffff') >= contrastRatio(brandHex, nearBlack) ? '#ffffff' : nearBlack
}

function clampNumber(rawValue, { minimum, maximum, step }, fallbackNumber) {
  const parsedNumber = Number(rawValue)
  if (rawValue === null || rawValue === '' || !Number.isFinite(parsedNumber)) {
    return fallbackNumber
  }
  const steppedNumber = Math.round(parsedNumber / step) * step
  return Math.min(maximum, Math.max(minimum, steppedNumber))
}

/** The token document (tessera-ui.json `theme.tokens` shape) for a set of settings. */
export function buildThemeTokens(settings) {
  const themeMode = findThemeMode(settings.mode)
  const accentColor = findAccentColor(settings.accent)
  return {
    colors: {
      brand: accentColor.hex,
      'brand-fg': pickBrandForeground(accentColor.hex),
      surface: themeMode.surface,
      'surface-fg': themeMode.surfaceForeground,
      muted: themeMode.muted,
      border: themeMode.border,
    },
    radius: {
      DEFAULT: formatRem(settings.radius),
      sm: formatRem(settings.radius / 2),
      lg: formatRem(settings.radius * 1.5),
    },
    fontFamily: { sans: findFontChoice(settings.font).value, mono: MONO_FONT_VALUE },
    shadow: { DEFAULT: findShadowChoice(settings.shadow).value },
    spacing: { DEFAULT: formatRem(settings.density) },
  }
}

export function renderPlaygroundCss(settings) {
  return renderThemeCss(buildThemeTokens(settings), { header: PLAYGROUND_CSS_HEADER })
}

// design.json is the file `tessera-ui theme import` reads.
export function renderDesignJson(settings) {
  return `${JSON.stringify(buildThemeTokens(settings), null, 2)}\n`
}

export function renderCliCommands(settings) {
  return `# Save this theme as design.json, then let the CLI store and write it.
cat > design.json <<'JSON'
${renderDesignJson(settings).trimEnd()}
JSON
npx tessera-ui@latest theme import design.json
npx tessera-ui@latest theme eject   # writes theme.css and imports it
npx tessera-ui@latest theme apply   # points installed components at the variables
`
}

/**
 * The CSS variables the preview element carries. Exported tokens are set under their real
 * names, so the preview reads them exactly like a themed component would; `--playground-*`
 * values are preview-only helpers.
 */
export function buildPreviewStyle(settings) {
  const themeTokens = buildThemeTokens(settings)
  const themeMode = findThemeMode(settings.mode)
  return {
    '--color-brand': themeTokens.colors.brand,
    '--color-brand-fg': themeTokens.colors['brand-fg'],
    '--color-surface': themeTokens.colors.surface,
    '--color-surface-fg': themeTokens.colors['surface-fg'],
    '--color-muted': themeTokens.colors.muted,
    '--color-border': themeTokens.colors.border,
    '--radius': themeTokens.radius.DEFAULT,
    '--radius-sm': themeTokens.radius.sm,
    '--radius-lg': themeTokens.radius.lg,
    '--font-sans': findFontChoice(settings.font).previewValue,
    '--font-mono': MONO_FONT_VALUE,
    '--shadow': themeTokens.shadow.DEFAULT,
    '--spacing': themeTokens.spacing.DEFAULT,
    '--playground-canvas': themeMode.canvas,
    colorScheme: themeMode.isDark ? 'dark' : 'light',
  }
}

const QUERY_KEYS = ['mode', 'accent', 'radius', 'density', 'font', 'shadow', 'layout']

/** Read settings from a URL query string; anything missing or invalid falls back to the default. */
export function readSettingsFromQuery(queryString) {
  const queryParameters = new URLSearchParams(queryString)
  const pickChoice = (choiceList, queryKey) => {
    const requestedId = queryParameters.get(queryKey)
    return choiceList.some(({ id }) => id === requestedId) ? requestedId : DEFAULT_SETTINGS[queryKey]
  }
  return {
    mode: pickChoice(THEME_MODES, 'mode'),
    accent: pickChoice(ACCENT_COLORS, 'accent'),
    radius: clampNumber(queryParameters.get('radius'), RADIUS_RANGE, DEFAULT_SETTINGS.radius),
    density: clampNumber(queryParameters.get('density'), DENSITY_RANGE, DEFAULT_SETTINGS.density),
    font: pickChoice(FONT_CHOICES, 'font'),
    shadow: pickChoice(SHADOW_CHOICES, 'shadow'),
    layout: pickChoice(PREVIEW_LAYOUTS, 'layout'),
  }
}

/** Only non-default settings go in the query, so the default theme has a clean URL. */
export function writeSettingsToQuery(settings) {
  const queryParameters = new URLSearchParams()
  for (const queryKey of QUERY_KEYS) {
    if (settings[queryKey] !== DEFAULT_SETTINGS[queryKey]) {
      queryParameters.set(queryKey, String(settings[queryKey]))
    }
  }
  const queryString = queryParameters.toString()
  return queryString ? `?${queryString}` : ''
}

/** Indexes of lines in `nextCode` that differ from the same line in `previousCode`. */
export function findChangedLineIndexes(previousCode, nextCode) {
  const previousLines = previousCode.split('\n')
  return nextCode
    .split('\n')
    .flatMap((lineText, lineIndex) => (lineText !== previousLines[lineIndex] ? [lineIndex] : []))
}
