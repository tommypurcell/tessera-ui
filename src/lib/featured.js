// Homepage "Browse the library" picks. Edit this list to change what shows
// first on the homepage. Each entry is "category/slug" (the component page URL
// without /components/) or "ios/slug" for a SwiftUI piece (shown as an iPhone
// playing its recording). Lead with our best work: the Pro components and the
// SwiftUI pieces, one phone per row of three. Pick components that look good
// as a small preview and have a dark variant: the cards render the live
// example, and a light-only page shows up as a white block in dark mode.
export const featuredComponents = [
  // Pro + SwiftUI, six rows of three on desktop.
  'application/ai-chat-thread',
  'ios/lock-screen',
  'application/data-grid',
  'application/pricing-calculator',
  'application/api-keys-manager',
  'ios/jelly-button',
  'ios/parallax-carousel',
  'application/webhook-deliveries',
  'application/billing-overview',
  'application/security-settings',
  'ios/glass-card',
  'application/agent-tasks-board',
  'application/onboarding-tour',
  'application/agent-plan-editor',
  'ios/thinking-orb',
  'ios/dock-magnify',
  'application/agent-run',
  'application/usage-forecast',
  // Earlier picks.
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
// stage, w the tile width in px at a 1440px viewport. A tile is either a
// component (`path`) or a SwiftUI piece (`ios`: its slug), which plays its
// recording inside the iPhone frame. Each component example is laid out at
// `lw` px; `h` is its content height at that width (card chrome removed),
// which sets the tile's aspect ratio. `float` is the tile's own bob period in
// seconds. Keep every tile fully inside the stage and clear of the copy in the
// middle. Keep the phones to three or fewer: each one is a video.
export const heroField = [
  {
    path: 'application/agent-run',
    x: 13.4,
    y: 25,
    w: 250,
    depth: 1,
    lw: 460,
    h: 512,
    float: 7.2,
  },
  { ios: 'glass-weather-carousel', x: 9.6, y: 70, w: 136, depth: 2, float: 8.2 },
  {
    path: 'application/context-window-meter',
    x: 25.4,
    y: 82.5,
    w: 272,
    depth: 0,
    lw: 480,
    h: 280,
    float: 6.6,
  },
  {
    path: 'application/usage-forecast',
    x: 37.6,
    y: 16,
    w: 266,
    depth: 0,
    lw: 520,
    h: 417,
    float: 8.8,
  },
  {
    path: 'application/provider-status-board',
    x: 62.4,
    y: 16,
    w: 266,
    depth: 0,
    lw: 520,
    h: 418,
    float: 6.2,
  },
  { ios: 'solar-system', x: 88, y: 28, w: 136, depth: 2, float: 7.6 },
  {
    path: 'application/model-picker',
    x: 86.4,
    y: 73,
    w: 226,
    depth: 1,
    lw: 400,
    h: 471,
    float: 7.8,
  },
  { ios: 'now-playing-expand', x: 73.6, y: 81, w: 116, depth: 1, float: 6.9 },
]

// Phones: one strip under the copy, drifting side to side.
export const heroStrip = [
  { path: 'application/usage-forecast', w: 236, lw: 520, h: 417, float: 7.2 },
  { ios: 'glass-weather-carousel', w: 112, float: 8.2 },
  { path: 'application/agent-run', w: 214, lw: 460, h: 512, float: 8.4 },
  { ios: 'solar-system', w: 112, float: 6.9 },
  { path: 'application/provider-status-board', w: 236, lw: 520, h: 418, float: 6.6 },
]

// Tile height / width: content at 92% of the width plus a 4% inset.
export const tileRatio = (layoutWidth, contentHeight) => 0.92 * (contentHeight / layoutWidth) + 0.08

// Height / width of the iPhone frame (public/ios/frame/iphone.png, 667 x 1402).
export const phoneRatio = 1402 / 667

// Layout width for components that need more room than a card to look right
// (the card scales them down). Others are laid out at the card's width.
// Pro components are app-sized: each width below is the one whose height
// fills a 16/10 card best (measured at 440-1080 px). Taller ones
// (roles-permissions-matrix, settings-command) crop as cards, so they are not
// featured.
export const previewWidths = {
  'application/date-range-picker': 600,
  'application/metric-trend-grid': 680,
  'application/ai-chat-thread': 800,
  'application/data-grid': 920,
  'application/pricing-calculator': 920,
  'application/api-keys-manager': 760,
  'application/webhook-deliveries': 920,
  'application/billing-overview': 740,
  'application/security-settings': 920,
  'application/agent-tasks-board': 680,
  'application/onboarding-tour': 840,
  'application/agent-plan-editor': 740,
  'application/agent-run': 900,
  'application/usage-forecast': 800,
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
// `pro` marks the Pro tier (frontmatter `pro: true`, registry `tier: "pro"`).
// `example` is the first variant's live HTML, used by cards that render live.
export function toCardData({
  slug,
  category,
  title,
  description,
  terms,
  components,
  thumbnails,
  pro,
}) {
  const first = components[0]
  const base = `/examples/${category}/${slug}/1`
  return {
    slug,
    category,
    title,
    description,
    terms,
    thumbnails,
    pro: pro === true,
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

// Only what an iPhone card or hero tile needs from an iOS registry entry.
export function toIosCardData({ slug, title, type, preview }) {
  return {
    kind: 'ios',
    slug,
    title,
    type,
    preview: { video: preview.video, poster: preview.poster, frame: preview.frame },
  }
}
