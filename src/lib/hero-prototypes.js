// Tile data for the hero prototypes (/hero-a, /hero-b, /hero-c).
// `lw` is the layout width the example renders at; `h` its content height at
// that width (card chrome removed). The tile's aspect ratio follows from both,
// the same way as the homepage mosaic (content at 92% width, 4% inset).
export const tileRatio = (lw, h) => 0.92 * (h / lw) + 0.08

// A: positions are tile centres in % of the hero; `w` is the tile width in
// px at a 1440px viewport; depth 0 = far (small, blurred), 2 = near.
export const fieldTiles = [
  // Near layer, at the edges.
  { path: 'application/stacked-area-chart', x: 11, y: 30, w: 300, depth: 2, lw: 300, h: 240 },
  { path: 'application/billing-toggle', x: 89, y: 33, w: 280, depth: 2, lw: 254, h: 210 },
  { path: 'application/comparison-slider', x: 12, y: 79, w: 290, depth: 2, lw: 300, h: 172 },
  { path: 'application/candlestick-chart', x: 88, y: 79, w: 300, depth: 2, lw: 300, h: 206 },
  // Mid layer, above and below the copy.
  { path: 'application/slider-range-histogram', x: 30, y: 12, w: 250, depth: 1, lw: 300, h: 175 },
  { path: 'application/plan-billing-card', x: 70, y: 11, w: 255, depth: 1, lw: 300, h: 184 },
  { path: 'application/segmented-control', x: 29, y: 90, w: 240, depth: 1, lw: 340, h: 218 },
  { path: 'application/metric-sparkline-card', x: 71, y: 91, w: 240, depth: 1, lw: 300, h: 130 },
  { path: 'application/elastic-slider', x: 23, y: 53, w: 210, depth: 1, lw: 300, h: 250 },
  // Far layer, behind and between.
  { path: 'application/radar-chart', x: 50, y: 3, w: 200, depth: 0, lw: 300, h: 290 },
  { path: 'application/equalizer-sliders', x: 0, y: 55, w: 210, depth: 0, lw: 300, h: 196 },
  { path: 'application/input-otp', x: 77, y: 55, w: 200, depth: 0, lw: 300, h: 224 },
  { path: 'application/event-countdown-hero', x: 50, y: 99, w: 220, depth: 0, lw: 300, h: 270 },
  { path: 'application/big-number-delta-tile', x: 100, y: 57, w: 210, depth: 0, lw: 300, h: 100 },
]

// A on phones: a 760px strip that drifts side to side. x/y are centres in px.
export const fieldStripTiles = [
  { path: 'application/billing-toggle', x: 140, y: 150, w: 250, depth: 2, lw: 254, h: 210 },
  { path: 'application/stacked-area-chart', x: 390, y: 110, w: 220, depth: 1, lw: 300, h: 240 },
  { path: 'application/comparison-slider', x: 400, y: 255, w: 210, depth: 2, lw: 300, h: 172 },
  { path: 'application/candlestick-chart', x: 625, y: 165, w: 240, depth: 2, lw: 300, h: 206 },
]

// C: the composition inside the big card.
export const cardTiles = {
  metrics: { path: 'application/metric-trend-grid', lw: 680, h: 220 },
  chart: { path: 'application/stacked-area-chart', lw: 760, h: 355 },
  chartPhone: { path: 'application/stacked-area-chart', lw: 300, h: 240 },
  side: { path: 'application/plan-billing-card', lw: 340, h: 222 },
  spark: { path: 'application/metric-sparkline-card', lw: 340, h: 144 },
}

// B: the component the scripted agent installs.
export const agentTile = { path: 'application/billing-toggle', lw: 300, h: 210 }

// A2: seven tiles on a three-depth composition around centred copy. Every
// tile sits fully inside the hero (no edge crops). x/y are centres in % of
// a 1440 x 836 stage, w the width in px at 1440. depth 0 = back (dimmed),
// 1 = mid, 2 = front. `fig` labels the front and mid tiles.
export const fieldA2Tiles = [
  { path: 'application/billing-toggle', x: 12.4, y: 62, w: 262, depth: 2, lw: 254, h: 228, fig: 1 },
  {
    path: 'application/stacked-area-chart',
    x: 87.2,
    y: 31,
    w: 272,
    depth: 2,
    lw: 300,
    h: 240,
    fig: 2,
  },
  {
    path: 'application/plan-billing-card',
    x: 13.2,
    y: 24.5,
    w: 244,
    depth: 1,
    lw: 300,
    h: 184,
    fig: 3,
  },
  {
    path: 'application/slider-range-histogram',
    x: 86.6,
    y: 72,
    w: 248,
    depth: 1,
    lw: 300,
    h: 175,
    fig: 4,
  },
  { path: 'application/candlestick-chart', x: 30, y: 11.6, w: 212, depth: 0, lw: 300, h: 206 },
  { path: 'application/comparison-slider', x: 30, y: 89, w: 220, depth: 0, lw: 300, h: 172 },
  { path: 'application/metric-trend-grid', x: 69, y: 12, w: 300, depth: 0, lw: 520, h: 230 },
]

// A2 on phones: one strip of three tiles drifting side to side.
export const fieldA2StripTiles = [
  { path: 'application/billing-toggle', w: 236, lw: 254, h: 228, fig: 1 },
  { path: 'application/stacked-area-chart', w: 236, lw: 300, h: 240, fig: 2 },
  { path: 'application/plan-billing-card', w: 236, lw: 300, h: 184, fig: 3 },
]

// A3: seven readable tiles, bigger than A2's, around shorter copy. Same
// stage as A2 (x/y centres in % of 1440 x 836, w px at 1440). `float` is the
// tile's own bob period in seconds.
export const fieldA3Tiles = [
  { path: 'application/billing-toggle', x: 15, y: 67, w: 290, depth: 2, lw: 254, h: 228, float: 7.2 },
  { path: 'application/stacked-area-chart', x: 85.4, y: 30, w: 300, depth: 2, lw: 300, h: 240, float: 8.4 },
  { path: 'application/plan-billing-card', x: 13.8, y: 23, w: 270, depth: 1, lw: 300, h: 184, float: 6.6 },
  { path: 'application/slider-range-histogram', x: 85.8, y: 72, w: 272, depth: 1, lw: 300, h: 175, float: 7.8 },
  { path: 'application/candlestick-chart', x: 38.6, y: 13.6, w: 236, depth: 0, lw: 300, h: 206, float: 8.8 },
  { path: 'application/metric-trend-grid', x: 62.6, y: 13, w: 300, depth: 0, lw: 520, h: 230, float: 6.2 },
  { path: 'application/segmented-control', x: 50, y: 86, w: 250, depth: 0, lw: 340, h: 218, float: 7.5 },
]

export const fieldA3StripTiles = [
  { path: 'application/billing-toggle', w: 240, lw: 254, h: 228, float: 7.2 },
  { path: 'application/stacked-area-chart', w: 240, lw: 300, h: 240, float: 8.4 },
  { path: 'application/plan-billing-card', w: 240, lw: 300, h: 184, float: 6.6 },
]
