// Named theme presets: ready-made token documents that move installed Tessera parts away from
// the default SaaS look (indigo accent, cool grey, geometric sans, crisp corners).
//
// A preset is an ordinary token document (the `theme.tokens` shape in tessera-ui.json), so it
// flows through the same `eject` and `apply` steps as a scanned or imported theme.
// Pure (no node: imports) so the website can share it.
//
// The scales are what do the work. Tessera parts are written with Tailwind palette classes
// (`text-gray-600`, `bg-indigo-600`), and their dark variants pick the dark end of those same
// scales (`bg-gray-950`, `text-indigo-400`). Redefining the gray scale in `@theme` therefore
// re-colours every part in light and dark without touching its source, and `theme apply
// --colors indigo` points the accent classes at the preset's `brand` scale.

// Warm greys (Refactoring UI, pp. 158-160): hue around 35-40, saturation raised at the light
// and dark ends so the temperature holds. 500 keeps 4.5:1 on white, 50 and 100 for secondary text.
const WARM_NEUTRAL_SCALE = {
  50: '#faf8f4',
  100: '#f4f0e9',
  200: '#e9e3d9',
  300: '#d8cfc2',
  400: '#aba091',
  500: '#756b5d',
  600: '#5d554a',
  700: '#463f36',
  800: '#2e2924',
  900: '#1f1b17',
  950: '#151210',
}

// A muted pine (blue-green, hue about 165). White text passes AA on 500 and up, so both the
// light parts (`bg-indigo-600`) and the dark parts (`bg-indigo-500`) keep readable buttons;
// 300-400 pass AA as link text on the dark greys.
const PINE_ACCENT_SCALE = {
  50: '#eff6f3',
  100: '#d9ebe4',
  200: '#b6d7cb',
  300: '#8bbcac',
  400: '#64a291',
  500: '#3c7f70',
  600: '#2f6a5d',
  700: '#28584e',
  800: '#234841',
  900: '#1e3c36',
  950: '#11241f',
}

// Shadows tinted with the warm ink instead of pure black, softer and wider than Tailwind's.
const WARM_SHADOW_INK = 'rgb(46 36 26'

const GOOGLE_FONTS_CSS_URL = 'https://fonts.googleapis.com/css2'

export const THEME_PRESETS = {
  warm: {
    label: 'Warm',
    description:
      'Warm and personal, for therapists, wellness and local services: a serif for headings, a humanist sans for body, cream neutrals, a muted pine accent, soft corners and gentle shadows.',
    // Classes that `theme apply --colors` should point at the brand scale.
    accentColorRoots: ['indigo'],
    tokens: {
      colors: {
        brand: PINE_ACCENT_SCALE[600],
        'brand-fg': '#fffdf9',
        surface: WARM_NEUTRAL_SCALE[50],
        'surface-fg': WARM_NEUTRAL_SCALE[900],
        muted: WARM_NEUTRAL_SCALE[600],
        border: WARM_NEUTRAL_SCALE[200],
      },
      palette: {
        gray: WARM_NEUTRAL_SCALE,
        slate: WARM_NEUTRAL_SCALE,
        brand: PINE_ACCENT_SCALE,
        // A barely warm white, so `bg-white` cards and sections sit softly on the cream page.
        white: '#fffdf9',
      },
      radius: {
        DEFAULT: '0.375rem',
        xs: '0.25rem',
        sm: '0.375rem',
        md: '0.625rem',
        lg: '0.875rem',
        xl: '1.125rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      fontFamily: {
        display: "Newsreader, ui-serif, Georgia, 'Times New Roman', serif",
        sans: "'Source Sans 3', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
      },
      fontImports: {
        display: `${GOOGLE_FONTS_CSS_URL}?family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&display=swap`,
        sans: `${GOOGLE_FONTS_CSS_URL}?family=Source+Sans+3:ital,wght@0,300..800;1,300..800&display=swap`,
      },
      shadow: {
        DEFAULT: `0 1px 3px ${WARM_SHADOW_INK} / 0.07), 0 1px 2px ${WARM_SHADOW_INK} / 0.05)`,
        xs: `0 1px 2px ${WARM_SHADOW_INK} / 0.05)`,
        sm: `0 1px 3px ${WARM_SHADOW_INK} / 0.07), 0 1px 2px ${WARM_SHADOW_INK} / 0.05)`,
        md: `0 6px 16px -4px ${WARM_SHADOW_INK} / 0.10), 0 2px 4px ${WARM_SHADOW_INK} / 0.05)`,
        lg: `0 16px 36px -12px ${WARM_SHADOW_INK} / 0.16), 0 4px 10px ${WARM_SHADOW_INK} / 0.05)`,
        xl: `0 28px 56px -18px ${WARM_SHADOW_INK} / 0.20), 0 8px 18px ${WARM_SHADOW_INK} / 0.05)`,
      },
    },
  },
}

export const THEME_PRESET_NAMES = Object.keys(THEME_PRESETS)

/** The preset with this name, or null. */
export function findThemePreset(presetName) {
  return Object.hasOwn(THEME_PRESETS, presetName) ? THEME_PRESETS[presetName] : null
}

/** A fresh copy of a preset's token document, safe to store and edit. */
export function buildPresetTokens(presetName) {
  const themePreset = findThemePreset(presetName)
  if (!themePreset) {
    return null
  }
  return JSON.parse(JSON.stringify(themePreset.tokens))
}
