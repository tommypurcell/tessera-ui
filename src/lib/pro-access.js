// Whether this browser belongs to a Pro buyer. The site is static with no
// accounts, so /pro/thanks marks the browser after checkout and the quick
// look stops sending it to /pricing. A buyer on another device or with
// cleared storage sees /pricing again; their Pro access itself (the private
// repo) is unaffected.
const PRO_ACCESS_KEY = 'tessera-ui:has-pro'

export function hasProAccess() {
  try {
    return localStorage.getItem(PRO_ACCESS_KEY) === 'yes'
  } catch {
    return false
  }
}

export function grantProAccess() {
  try {
    localStorage.setItem(PRO_ACCESS_KEY, 'yes')
  } catch {
    // Storage blocked: the quick look keeps linking to /pricing.
  }
}
