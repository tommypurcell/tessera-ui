// Homepage "Browse the library" picks. Edit this list to change what shows
// first on the homepage. Each entry is "category/slug" (the component page URL
// without /components/). Pick components that look good as a small preview:
// charts, pickers, pricing, toggles, stats, a hero. Prefer components with a
// dark variant: the cards render the live example, and a light-only page
// shows up as a white block in dark mode. Skip error pages,
// auth forms, lorem-heavy sections and anything that renders tiny.
export const featuredComponents = [
  'application/stacked-area-chart',
  'application/comparison-slider',
  'application/date-range-picker',
  'application/event-countdown-hero',
  'application/plan-billing-card',
  'application/metric-trend-grid',
  'application/slider-range-histogram',
  'application/billing-toggle',
  'application/candlestick-chart',
]

// Homepage hero field: live tiles floating around the headline on three
// depths (0 back, 1 mid, 2 front). x/y are tile centres in % of a 1440 x 836
// stage, w the tile width in px at a 1440px viewport. Each example is laid
// out at `lw` px; `h` is its content height at that width (card chrome
// removed), which sets the tile's aspect ratio. `float` is the tile's own bob
// period in seconds. Keep every tile fully inside the stage and clear of the
// copy in the middle. Every path must also be in featuredComponents or render
// well small.
export const heroField = [
  {
    path: 'application/billing-toggle',
    x: 15,
    y: 67,
    w: 290,
    depth: 2,
    lw: 254,
    h: 228,
    float: 7.2,
  },
  {
    path: 'application/stacked-area-chart',
    x: 85.4,
    y: 30,
    w: 300,
    depth: 2,
    lw: 300,
    h: 240,
    float: 8.4,
  },
  {
    path: 'application/plan-billing-card',
    x: 13.8,
    y: 23,
    w: 270,
    depth: 1,
    lw: 300,
    h: 184,
    float: 6.6,
  },
  {
    path: 'application/slider-range-histogram',
    x: 85.8,
    y: 72,
    w: 272,
    depth: 1,
    lw: 300,
    h: 175,
    float: 7.8,
  },
  {
    path: 'application/candlestick-chart',
    x: 37.4,
    y: 15,
    w: 284,
    depth: 0,
    lw: 300,
    h: 206,
    float: 8.8,
  },
  {
    path: 'application/metric-trend-grid',
    x: 61.6,
    y: 14.6,
    w: 340,
    depth: 0,
    lw: 520,
    h: 230,
    float: 6.2,
  },
]

// Phones: one strip of three tiles under the copy, drifting side to side.
export const heroStrip = [
  { path: 'application/billing-toggle', w: 240, lw: 254, h: 228, float: 7.2 },
  { path: 'application/stacked-area-chart', w: 240, lw: 300, h: 240, float: 8.4 },
  { path: 'application/plan-billing-card', w: 240, lw: 300, h: 184, float: 6.6 },
]

// Tile height / width: content at 92% of the width plus a 4% inset.
export const tileRatio = (layoutWidth, contentHeight) => 0.92 * (contentHeight / layoutWidth) + 0.08

// Layout width for components that need more room than a card to look right
// (the card scales them down). Others are laid out at the card's width.
export const previewWidths = {
  'application/date-range-picker': 600,
  'application/metric-trend-grid': 680,
}

// Slugs kept out of the auto-filled collection tabs on the homepage.
export const hiddenFromHomepage =
  /(error|404|not-found|permission-denied|maintenance|auth|login|sign-?in|sign-?up|two-factor|otp|magic-link|password|skeleton|loading|empty)/

// Browse order for library grids: featured picks first, then everything else
// as given, with error pages, auth forms and similar plain screens last.
export function orderForBrowsing(items) {
  const rank = (item) => {
    const featuredIndex = featuredComponents.indexOf(`${item.category}/${item.slug}`)
    if (featuredIndex !== -1) {
      return featuredIndex
    }
    return hiddenFromHomepage.test(item.slug) ? 2000 : 1000
  }
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
    .map(({ item }) => item)
}

// Only what a card needs, so client grids don't ship every page's MDX.
// `example` is the first variant's live HTML, used by cards that render live.
export function toCardData({ slug, category, title, description, terms, components, thumbnails }) {
  const first = components[0]
  const base = `/examples/${category}/${slug}/1`
  return {
    slug,
    category,
    title,
    description,
    terms,
    thumbnails,
    example: first
      ? {
          light: `${base}.html`,
          dark: first.dark ? `${base}-dark.html` : null,
          width: previewWidths[`${category}/${slug}`] ?? null,
        }
      : null,
    components: components.map(({ title: variantTitle }) => ({ title: variantTitle })),
  }
}
