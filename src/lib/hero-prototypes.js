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
