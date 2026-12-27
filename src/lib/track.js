import { track } from '@vercel/analytics'

// Usage events for the Vercel Analytics "Events" panel. Page views already
// show which components get looked at; these show which ones get taken.
// Each event carries two properties.

// The component a visitor is on, read from the URL:
// /components/application/agent-timeline/ -> "application/agent-timeline",
// /ios/koi-pond/ -> "ios/koi-pond". "none" on every other page.
function componentFromPath() {
  const { pathname } = window.location
  const web = pathname.match(/^\/components\/([^/]+\/[^/]+)/)
  if (web) {
    return web[1]
  }
  const ios = pathname.match(/^\/ios\/([^/]+)/)
  return ios ? `ios/${ios[1]}` : 'none'
}

function send(name, properties) {
  try {
    track(name, properties)
  } catch {
    // Analytics must never break a click.
  }
}

// kind: html, jsx, tsx, swift, command, markdown, skill or init.
export function trackCopy(kind, component) {
  send('Copy', { kind: kind || 'code', component: component ?? componentFromPath() })
}

// A control used on a /tools page, e.g. ("theme-playground", "accent").
// Pages send it once per control per visit, not on every slider step.
export function trackToolControl(tool, control) {
  send('Tool control', { tool, control })
}

// A click on a link to /pro or /pricing; `from` is the page it happened on.
export function trackProClick(to) {
  send('Pro click', { to, from: window.location.pathname })
}

export function trackCheckoutClick(plan) {
  send('Checkout click', { plan, from: window.location.pathname })
}

// The Pro funnel, one event per step, read top to bottom in the Events panel:
//   Quick look     a tile or card opened in the quick look   { component, from }
//   Pro gate       Copy or Open on a Pro piece without Pro (quick look), or
//                  "See Pro plans" on a locked Pro page (ProCodeLock),
//                  which sends the visitor to /pricing       { component, trigger }
//   Checkout click a plan chosen on /pricing (above)         { plan, from }
//   Purchase       back from Stripe on /pro/thanks           { plan, component }
// `from` is where the quick look opened: "hero" (the tile row) or "library"
// (the homepage cards). `trigger` is "copy" or "open" in the quick look, "code" or
// "install" on a component or SwiftUI page.
export function trackQuickLook(component, from) {
  send('Quick look', { component, from })
}

export function trackProGate(component, trigger) {
  send('Pro gate', { component, trigger })
}

export function trackPurchase(plan, component) {
  send('Purchase', { plan, component })
}

// The piece that sent a visitor to checkout, kept until they come back from
// Stripe so the Purchase event can name it. Storage can be off: then the
// purchase still counts, with component "unknown".
const CHECKOUT_SOURCE_KEY = 'tessera-ui:checkout-source'

export function rememberCheckoutSource(component) {
  try {
    localStorage.setItem(CHECKOUT_SOURCE_KEY, component)
  } catch {
    // Storage blocked: the Purchase event falls back to "unknown".
  }
}

export function takeCheckoutSource() {
  try {
    const storedComponent = localStorage.getItem(CHECKOUT_SOURCE_KEY)
    localStorage.removeItem(CHECKOUT_SOURCE_KEY)
    return storedComponent || 'unknown'
  } catch {
    return 'unknown'
  }
}
