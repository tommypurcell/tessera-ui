// Homepage "Explore the library" picks. Edit this list to change what shows
// first on the homepage. Each entry is "category/slug" (the component page URL
// without /components/). Pick components that look good as a small preview:
// charts, pickers, pricing, toggles, stats, a real hero. Skip error pages,
// auth forms, lorem-heavy sections and anything that renders tiny.
export const featuredComponents = [
  'application/stacked-area-chart',
  'application/comparison-slider',
  'application/date-range-picker',
  'templates/saas-landing-page',
  'marketing/pricing',
  'application/metric-trend-grid',
  'application/slider-range-histogram',
  'application/billing-toggle',
  'application/candlestick-chart',
]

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
