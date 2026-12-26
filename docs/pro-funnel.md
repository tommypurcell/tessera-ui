# Pro funnel

How a homepage visitor becomes a Pro buyer, and the analytics event at each step.

```
Tile in the hero row (or a homepage card)
  → Quick look opens                          Quick look     { component, from }
  → Copy / Open on a Pro piece, without Pro
  → sent to /pricing                          Pro gate       { component, trigger }
  → plan button on /pricing (Stripe link)     Checkout click { plan, from: "/pricing" }
  → Stripe checkout
  → /pro/thanks                               Purchase       { plan, component }
```

- `component` is `application/agent-swarm` style, or `ios/koi` for SwiftUI.
- `from` on Quick look is `hero` (the tile row) or `library` (the homepage cards).
- `trigger` is `copy` or `open`.
- Free pieces, and Pro pieces for a Pro browser, work as before: Copy sends `Copy`.

Code: `src/lib/track.js` (events), `app/ui/home/QuickLook.jsx` (the gate),
`src/lib/pro-access.js` (who counts as Pro), `app/pro/thanks/TrackPurchase.jsx` (Purchase).

## Who counts as Pro

The site has no accounts. `/pro/thanks` marks the browser (`localStorage`
`tessera-ui:has-pro`), and a marked browser skips the gate. A buyer on another device sees
/pricing again. Real access is the private repo invite (`feature/stripe-fulfillment`).

## Reading it

Vercel → the project → Analytics → Events. Each event name above is a row; open one to
split by its properties.

- Quick look → Pro gate: how often a Pro preview makes someone want it.
- Pro gate → Checkout click: how well /pricing sells.
- Checkout click → Purchase: how many finish Stripe checkout.

The piece is remembered in the browser at the gate, so Purchase names it.

## Stripe redirect

Set each payment link's after-payment redirect to

```
<site>/pro/thanks/?plan=yearly&session_id={CHECKOUT_SESSION_ID}
<site>/pro/thanks/?plan=lifetime&session_id={CHECKOUT_SESSION_ID}
```

Stripe fills in `{CHECKOUT_SESSION_ID}`. Without `plan` the Purchase event says `unknown`;
the session id stops a reload from counting a sale twice. (`scripts/stripe-setup.mjs` on
`feature/stripe-checkout` sets the plain `/pro/thanks/` URL; update it to these.)

## Pro source on the site

`proSourceLocked` (`src/lib/pricing.js`) is true once a payment link is set at build time. Then,
for every Pro piece:

- Component page: no HTML or TSX reaches the page. The preview loads the public example file;
  the Code tab and the install box show `ProCodeLock` ("See Pro plans", event `Pro gate` with
  trigger `code` or `install`). A Pro browser sees the path in the private repo instead.
- `markdown.md` (Copy as Markdown): variants are described, no code.
- `/registry/components/<id>.json`: no `files`, and `access.note` says how to get Pro.
  `npx tessera-ui add` stops with that note. No Pro files under `/registry/files/`.
- SwiftUI page: no code, `ProCodeLock` instead. No `/swift/<slug>.swift`, no raw Swift under
  `/registry/ios/<slug>/`.

While no payment link is set, all of it stays free, as the site promises in preview.
The private repo is `NEXT_PUBLIC_PRO_REPO` (default `tessera-ui/tessera-ui-pro`).

## Still open

- The example HTML in `public/examples/` is the live preview, so it stays public. Anyone can
  open it directly. Moving it means previews become screenshots or recordings.
- The public GitHub repo still holds all Pro source (`registry/components/*/tsx`,
  `public/examples`, `registry/ios/*/swift`), and so does git history.
- SwiftUI pages link each piece's original open-source repo.
