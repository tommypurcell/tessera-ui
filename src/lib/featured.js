// Homepage "Explore the library" picks. Edit this list to change what shows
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

// Layout width for components that need more room than a card to look right
// (the card scales them down). Others are laid out at the card's width.
export const previewWidths = {
  'application/date-range-picker': 600,
  'application/metric-trend-grid': 680,
}

// Slugs kept out of the auto-filled collection tabs on the homepage.
export const hiddenFromHomepage = /(error|404|not-found|permission-denied|maintenance|auth|login|sign-?in|sign-?up|two-factor|otp|magic-link|password|skeleton|loading|empty)/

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
      ? { light: `${base}.html`, dark: first.dark ? `${base}-dark.html` : null, width: previewWidths[`${category}/${slug}`] ?? null }
      : null,
    components: components.map(({ title: variantTitle }) => ({ title: variantTitle })),
  }
}
