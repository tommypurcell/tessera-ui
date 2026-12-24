// Homepage "Browse the library" picks. Edit this list to change what shows
// first on the homepage. Each entry is "category/slug" (the component page URL
// without /components/) or "ios/slug" for a SwiftUI piece (shown as an iPhone
// playing its recording). Lead with our best work: the Pro components and the
// SwiftUI pieces, one phone per row of three. Pick components that look good
// as a small preview and have a dark variant: the cards render the live
// example, and a light-only page shows up as a white block in dark mode.
export const featuredComponents = [
  // Motion showpieces first: they play their demo loop while on screen.
  'application/agent-swarm',
  'application/agent-timeline',
  'application/pipeline-flow',
  // Pro + SwiftUI, one phone per row of three on desktop.
  'application/diff-morph',
  'ios/lock-screen',
  'application/ai-chat-thread',
  'application/data-grid',
  'ios/jelly-button',
  'application/pricing-calculator',
  'application/api-keys-manager',
  'application/webhook-deliveries',
  'ios/parallax-carousel',
  'application/billing-overview',
  'ios/glass-card',
  'application/security-settings',
  'application/agent-tasks-board',
  'application/onboarding-tour',
  'ios/thinking-orb',
  'application/agent-plan-editor',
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
// Tiles must still read as components, not thumbnails: the smallest type in
// these examples is 11px, so each tile's scale (0.92 * w / lw) stays at 0.86
// or more, which puts that type at 9px or larger at 1440 even on the back
// depth (scaled 0.97). That is why there are four components, not five.
// Listed in reading order (top row, then bottom row): the quick look's
// prev / next steps through them in this order.
export const heroField = [
  {
    path: 'application/agent-swarm',
    x: 15.1,
    y: 26.3,
    w: 411,
    depth: 1,
    lw: 440,
    h: 417,
    float: 6.2,
  },
  { ios: 'parallax-carousel', x: 38.9, y: 16.7, w: 112, depth: 2, float: 8.2 },
  { ios: 'koi', x: 61.1, y: 16.7, w: 112, depth: 2, float: 7.6 },
  {
    path: 'application/usage-forecast',
    x: 85.3,
    y: 26.3,
    w: 393,
    depth: 0,
    lw: 420,
    h: 417,
    float: 8.8,
  },
  {
    path: 'application/pipeline-flow',
    x: 15.1,
    y: 79,
    w: 411,
    depth: 0,
    lw: 440,
    h: 316,
    float: 7.8,
  },
  { ios: 'thinking-orb', x: 50, y: 86, w: 100, depth: 1, float: 6.9 },
  {
    path: 'application/agent-timeline',
    x: 84.4,
    y: 79,
    w: 374,
    depth: 1,
    lw: 400,
    h: 333,
    float: 6.6,
  },
]

// Phones: one swipeable strip under the copy. At 390 the first two tiles
// (218 + 112 with 12px gaps and 16px padding) leave the third peeking 20px.
export const heroStrip = [
  { path: 'application/agent-swarm', w: 218, lw: 440, h: 417, float: 7.2 },
  { ios: 'parallax-carousel', w: 112, float: 8.2 },
  { path: 'application/usage-forecast', w: 218, lw: 420, h: 417, float: 8.4 },
  { ios: 'koi', w: 112, float: 6.9 },
  { path: 'application/pipeline-flow', w: 218, lw: 440, h: 316, float: 6.6 },
  { ios: 'thinking-orb', w: 112, float: 7.4 },
]

// Tile height / width: content at 92% of the width plus a 4% inset.
export const tileRatio = (layoutWidth, contentHeight) => 0.92 * (contentHeight / layoutWidth) + 0.08

// Height / width of the iPhone frame (public/ios/frame/iphone.png, 667 x 1402).
export const phoneRatio = 1402 / 667

// Layout width for grid card previews. The card drops the example page's own
// padding and `max-w-*`, lays the component out at this width, and scales it
// to 88% of the card's width, so each width below is the one where the
// component's height / width is about 0.55, just under a 16/10 card's inner
// area (measured at 380-1200 px). Components not listed are laid out at the
// card's width (440 px minimum). Demo loops that add rows are measured at
// their tallest. Taller ones (roles-permissions-matrix,
// settings-command) crop as cards, so they are not featured.
export const previewWidths = {
  'application/date-range-picker': 600,
  'application/metric-trend-grid': 460,
  'application/event-countdown-hero': 560,
  'application/stacked-area-chart': 600,
  'application/candlestick-chart': 640,
  'application/ai-chat-thread': 900,
  'application/data-grid': 940,
  'application/pricing-calculator': 960,
  'application/api-keys-manager': 660,
  'application/webhook-deliveries': 940,
  'application/billing-overview': 720,
  'application/security-settings': 960,
  'application/agent-tasks-board': 540,
  'application/onboarding-tour': 860,
  'application/agent-plan-editor': 700,
  'application/agent-run': 960,
  'application/usage-forecast': 800,
  'application/agent-swarm': 760,
  'application/agent-timeline': 540,
  'application/pipeline-flow': 580,
  'application/diff-morph': 660,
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

// The newest showpieces: their cards carry a "New" tag instead of "Pro".
export const newComponents = [
  'application/agent-swarm',
  'application/agent-timeline',
  'application/pipeline-flow',
  'application/diff-morph',
]

// Small category label on the right of a card's footer. First match wins,
// tested against the slug and the search terms; otherwise the collection.
const cardLabels = [
  ['Agents', /\bagent/],
  ['AI', /\b(ai|llm|assistant)\b/],
  ['Billing', /billing|pricing|subscription|invoice|payment/],
  ['Developer', /developer|\bapi\b|webhook|\bcode\b|\bdiff\b/],
  ['Settings', /security|password|settings/],
  ['Onboarding', /onboarding|\btour\b/],
  ['Media', /image|video|media|before after/],
  ['Data', /chart|\bdata\b|table|grid|metric|kpi|analytics|histogram|pipeline|usage/],
  ['Inputs', /date|calendar|slider|toggle|input|select|form/],
  ['Marketing', /event|launch|hero|landing/],
]
const collectionLabels = {
  application: 'Product UI',
  marketing: 'Marketing',
  neobrutalism: 'Neobrutalism',
  templates: 'Template',
  'building-blocks': 'Block',
}
export function cardLabel({ category, slug, terms = [] }) {
  if (category === 'application') {
    const text = [slug.replaceAll('-', ' '), ...terms].join(' ').toLowerCase()
    const match = cardLabels.find(([, pattern]) => pattern.test(text))
    if (match) {
      return match[0]
    }
  }
  return collectionLabels[category] ?? category
}

// Only what a card needs, so client grids don't ship every page's MDX.
// `pro` marks the Pro tier (frontmatter `pro: true`, registry `tier: "pro"`).
// `tag` is the one tag the card shows ("new" wins over "pro"), `label` its
// category label.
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
    tag: newComponents.includes(`${category}/${slug}`) ? 'new' : pro === true ? 'pro' : null,
    label: cardLabel({ category, slug, terms }),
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
