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

// A click on a link to /pro or /pricing; `from` is the page it happened on.
export function trackProClick(to) {
  send('Pro click', { to, from: window.location.pathname })
}

export function trackCheckoutClick(plan) {
  send('Checkout click', { plan, from: window.location.pathname })
}
