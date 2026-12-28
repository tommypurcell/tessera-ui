// Homepage "Browse the library" picks. Edit this list to change what shows
// first on the homepage. Each entry is "category/slug" (the component page URL
// without /components/) or "ios/slug" for a SwiftUI piece (shown as an iPhone
// playing its recording). Lead with our best work: the Pro components and the
// SwiftUI pieces, one phone per row of three. Pick components that look good
// as a small preview and have a dark variant: the cards render the live
// example, and a light-only page shows up as a white block in dark mode.
export const featuredComponents = [
  // The first six are the rated showpieces (ratings pass 2026-12-25): one
  // violet phone, then the five web pieces that scored 5. The home tab shows
  // exactly these two rows; the rest feed the quick look and other tabs.
  'ios/now-playing-expand',
  'application/halftone-scene',
  'application/particle-word-swap',
  'application/usage-forecast',
  'application/onboarding-tour',
  'application/dock',
  // Then the rest, strongest first.
  'application/team-invite-roster',
  'application/pipeline-flow',
  'application/agent-timeline',
  'application/comparison-slider',
  'ios/share-fan',
  'application/window-range-chart',
  'application/diff-morph',
  'ios/lock-screen',
  'application/candlestick-chart',
  'application/agent-swarm',
  'ios/parallax-carousel',
  'application/context-window-meter',
  'ios/koi',
  'application/model-picker',
  'application/agent-run',
  'ios/thinking-orb',
  'application/undo-toast',
  'application/response-feedback',
  'application/tool-call-row',
  'application/provider-status-board',
  'application/data-grid',
  'application/pricing-calculator',
  'application/ai-chat-thread',
  'application/billing-overview',
  'application/api-keys-manager',
  'application/webhook-deliveries',
  'application/security-settings',
  'application/agent-tasks-board',
  'application/agent-plan-editor',
  'ios/dock-magnify',
  'application/stacked-area-chart',
  'application/date-range-picker',
  'application/event-countdown-hero',
  'application/plan-billing-card',
  'application/metric-trend-grid',
  'application/slider-range-histogram',
  'application/billing-toggle',
]


// Homepage hero field: live tiles floating around the headline on three
// depths (0 back, 1 mid, 2 front). x/y are tile centres in % of a 1440 x 836
// stage, w the tile width in px at a 1440px viewport. A tile is either a
// component (`path`) or a SwiftUI piece (`ios`: its slug), which plays its
// recording inside the iPhone frame. Each component example is laid out at
// `lw` px; `h` is its content height at that width (card chrome removed),
// which sets the tile's aspect ratio. `float` is the tile's own bob period in
// seconds. Keep every tile fully inside the stage; tiles may start behind the
// copy. Phones play the small card recordings, so five is fine.
// Tiles must still read as components, not thumbnails: the smallest type in
// these examples is 11px, so each tile's scale (0.92 * w / lw) stays at 0.86
// or more, which puts that type at 9px or larger at 1440 even on the back
// depth (scaled 0.97). Tiles drift behind the headline, so the middle of the
// stage holds one more component (Diff Morph).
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
  {
    path: 'application/diff-morph',
    x: 50,
    y: 50,
    w: 348,
    depth: 1,
    lw: 372,
    h: 280,
    float: 7.1,
  },
  { ios: 'share-fan', x: 33, y: 54, w: 96, depth: 2, float: 7.4 },
  { ios: 'now-playing-expand', x: 67, y: 54, w: 96, depth: 2, float: 8.4 },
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

// Tile height / width: content at 92% of the width plus a 4% inset.
export const tileRatio = (layoutWidth, contentHeight) => 0.92 * (contentHeight / layoutWidth) + 0.08

// Height / width of the iPhone frame (public/ios/frame/iphone.webp, 667 x 1402).
export const phoneRatio = 1402 / 667

// The hero strip: one drifting row under the copy. Every tile is the same
// height, the height of a 150px-wide phone, so the row reads as one even
// band; each component tile's width follows from its ratio. Components are
// laid out narrow (`lw`, with `h` their measured height at that width) so
// their text stays readable when scaled down.
const STRIP_PHONE_WIDTH = 150
const STRIP_TILE_HEIGHT = STRIP_PHONE_WIDTH * phoneRatio
const stripComponentTile = ({ lw, h, ...rest }) => ({ ...rest, lw, h, w: Math.round(STRIP_TILE_HEIGHT / tileRatio(lw, h)) })

export const heroStrip = [
  stripComponentTile({ path: 'application/agent-swarm', lw: 388, h: 437, float: 7.2 }),
  { ios: 'parallax-carousel', w: STRIP_PHONE_WIDTH, float: 8.2 },
  stripComponentTile({ path: 'application/halftone-scene', lw: 360, h: 401, float: 7.0 }),
  { ios: 'glitter-foil-sticker', w: STRIP_PHONE_WIDTH, float: 7.8 },
  stripComponentTile({ path: 'application/usage-forecast', lw: 360, h: 417, float: 8.4 }),
  { ios: 'koi', w: STRIP_PHONE_WIDTH, float: 6.9 },
  stripComponentTile({ path: 'application/live-vitals-monitor', lw: 360, h: 375, float: 7.4 }),
  { ios: 'swipe-dial-duration', w: STRIP_PHONE_WIDTH, float: 7.1 },
  stripComponentTile({ path: 'application/water-style-shader', lw: 360, h: 440, float: 8.0 }),
  { ios: 'thinking-orb', w: STRIP_PHONE_WIDTH, float: 7.4 },
  stripComponentTile({ path: 'application/card-tunnel-gallery', lw: 360, h: 411, float: 6.8 }),
  { ios: 'voice-mood-capsule', w: STRIP_PHONE_WIDTH, float: 7.6 },
  stripComponentTile({ path: 'application/pipeline-flow', lw: 360, h: 364, float: 6.6 }),
  { ios: 'now-playing-expand', w: STRIP_PHONE_WIDTH, float: 8.1 },
]

// Layout width for grid card previews. Cards show the component at its real
// size on the preview well: laid out at this width, scale 1 when the well
// has room (330 px fits a 3-up desktop card with 48 px padding), otherwise
// laid out up to 1/0.85 of the room and scaled, never below 0.85. Taller
// pieces are cropped at the bottom with a fade, not shrunk. Components not
// listed are laid out at 330 px. Wide pieces (tables, multi-column boards)
// get 388, the widest that still renders at 0.85 on a desktop card.
export const previewWidths = {
  'application/agent-timeline': 330,
  'application/window-range-chart': 330,
  'application/diff-morph': 372,
  'application/context-window-meter': 330,
  'application/pipeline-flow': 330,
  'application/model-picker': 330,
  'application/usage-forecast': 330,
  'application/team-invite-roster': 560,
  'application/agent-run': 330,
  'application/undo-toast': 330,
  'application/response-feedback': 330,
  'application/tool-call-row': 420,
  'application/provider-status-board': 388,
  'application/agent-swarm': 388,
  'application/data-grid': 388,
  'application/pricing-calculator': 388,
  'application/ai-chat-thread': 388,
  'application/billing-overview': 388,
  'application/api-keys-manager': 388,
  'application/webhook-deliveries': 388,
  'application/security-settings': 388,
  'application/agent-tasks-board': 760,
  'application/onboarding-tour': 388,
  'application/agent-plan-editor': 388,
  'application/stacked-area-chart': 388,
  'application/date-range-picker': 388,
  'application/event-countdown-hero': 388,
  'application/candlestick-chart': 388,
  'application/metric-trend-grid': 480,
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
  'application/dock',
  'application/halftone-scene',
  'application/particle-word-swap',
  'application/agent-swarm',
  'application/agent-timeline',
  'application/pipeline-flow',
  'application/diff-morph',
]

// Small category label on the right of a card's footer, from one scheme:
// Agents, AI, Billing, Data, Team, Settings, Developer, Marketing, Templates,
// Blocks, SwiftUI. Featured picks are mapped by hand; anything else is matched
// on its slug and search terms, then falls back to its collection.
const featuredLabels = {
  'application/dock': 'Navigation',
  'application/halftone-scene': 'Blocks',
  'application/particle-word-swap': 'Marketing',
  'application/agent-swarm': 'Agents',
  'application/agent-timeline': 'Agents',
  'application/pipeline-flow': 'Data',
  'application/diff-morph': 'Developer',
  'application/ai-chat-thread': 'AI',
  'application/data-grid': 'Data',
  'application/pricing-calculator': 'Billing',
  'application/api-keys-manager': 'Developer',
  'application/webhook-deliveries': 'Developer',
  'application/billing-overview': 'Billing',
  'application/security-settings': 'Settings',
  'application/agent-tasks-board': 'Agents',
  'application/onboarding-tour': 'Settings',
  'application/agent-plan-editor': 'Agents',
  'application/agent-run': 'Agents',
  'application/usage-forecast': 'Billing',
  'application/stacked-area-chart': 'Data',
  'application/comparison-slider': 'Marketing',
  'application/date-range-picker': 'Data',
  'application/event-countdown-hero': 'Marketing',
  'application/plan-billing-card': 'Billing',
  'application/metric-trend-grid': 'Data',
  'application/slider-range-histogram': 'Data',
  'application/billing-toggle': 'Billing',
  'application/candlestick-chart': 'Data',
  'application/window-range-chart': 'Data',
  'application/context-window-meter': 'AI',
  'application/model-picker': 'AI',
  'application/undo-toast': 'Blocks',
  'application/response-feedback': 'AI',
  'application/tool-call-row': 'Agents',
  'application/provider-status-board': 'Developer',
}
const cardLabels = [
  ['Agents', /\bagent/],
  ['AI', /\b(ai|llm|assistant|chat|prompt)\b/],
  ['Billing', /billing|pricing|subscription|invoice|payment|checkout|plan\b/],
  ['Developer', /developer|\bapi\b|webhook|\bcode\b|\bdiff\b|terminal|log/],
  ['Team', /\bteam|member|invite|role|permission|user|avatar|people/],
  ['Settings', /security|password|setting|preference|notification|profile|account|onboarding/],
  ['Data', /chart|\bdata\b|table|grid|metric|kpi|analytics|histogram|pipeline|usage|stat|list|timeline/],
  ['Marketing', /event|launch|hero|landing|testimonial|newsletter|media|image|video/],
]
const collectionLabels = {
  application: 'Blocks',
  marketing: 'Marketing',
  neobrutalism: 'Blocks',
  templates: 'Templates',
  'building-blocks': 'Blocks',
}
export function cardLabel({ category, slug, terms = [] }) {
  const path = `${category}/${slug}`
  if (featuredLabels[path]) {
    return featuredLabels[path]
  }
  if (category === 'application') {
    const text = [slug.replaceAll('-', ' '), ...terms].join(' ').toLowerCase()
    const match = cardLabels.find(([, pattern]) => pattern.test(text))
    if (match) {
      return match[0]
    }
  }
  return collectionLabels[category] ?? 'Blocks'
}

// Which example a card previews, when the first one is not the best
// thumbnail (Blog Cards: the text-first gradient card, not a stock photo).
export const previewVariants = {
  'marketing/blog-cards': 4,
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
  const variant = previewVariants[`${category}/${slug}`] ?? 1
  const first = components[variant - 1] ?? components[0]
  const base = `/examples/${category}/${slug}/${components[variant - 1] ? variant : 1}`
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
          // Templates are whole pages: previewed at desktop width.
          page: category === 'templates',
        }
      : null,
    components: components.map(({ title: variantTitle }) => ({ title: variantTitle })),
  }
}

// Only what an iPhone card or hero tile needs from an iOS registry entry.
export function toIosCardData({ slug, title, type, preview, tier }) {
  return {
    kind: 'ios',
    slug,
    title,
    type,
    pro: tier === 'pro',
    preview: { video: preview.video, poster: preview.poster, frame: preview.frame },
  }
}
