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
/pricing again. Real access is the Pro token for the CLI (`docs/pro-tokens.md`) and the
private repo invite (`fulfillment/`).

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
the session id stops a reload from counting a sale twice. `scripts/stripe-setup.mjs` sets these,
and updates links it made earlier.

## Pro source on the site

`proSourceLocked` (`src/lib/pricing.js`) is true once a payment link is set at build time. Then,
for every Pro piece:

- Component page: no HTML or TSX reaches the page. The preview loads the public example file;
  the Code tab and the install box show `ProCodeLock` ("See Pro plans", event `Pro gate` with
  trigger `code` or `install`). A Pro browser sees the path in the private repo instead.
- `markdown.md` (Copy as Markdown): variants are described, no code.
- `/registry/components/<id>.json`: no `files`, and `access.note` says how to get Pro.
  Each variant has `proSource` (the file's path in the private repo). `npx tessera-ui add`
  stops with the pricing link, or with a Pro token fetches the file from the Pro server
  (`docs/pro-tokens.md`). No Pro files under `/registry/files/`.
- SwiftUI page: no code, `ProCodeLock` instead. No `/swift/<slug>.swift`, no raw Swift under
  `/registry/ios/<slug>/`.

While no payment link is set, all of it stays free, as the site promises in preview.

## Where Pro source lives

- Private repo `tommypurcell-mobile-apps/tessera-ui-pro` (`NEXT_PUBLIC_PRO_REPO`), same paths as here.
  Buyers get read access from the webhook (`feature/stripe-fulfillment`).
- Not in this repo: the 128 Pro `tsx/` and `swift/` folders are in `.gitignore`, and
  `pnpm registry:validate` fails if one is committed. When a piece becomes Pro, or a branch adds
  a Pro piece: `pnpm pro:export -- --to <checkout of tessera-ui-pro>`, push that repo, then
  `git rm -r --cached` the files here.
- To get it locally: `PRO_REPO_TOKEN=$(gh auth token) pnpm pro:fetch` (any GitHub login with
  access), or with the deploy key: `PRO_REPO_DEPLOY_KEY=$(base64 < ~/Documents/_secrets/tessera-pro-deploy-key | tr -d '\n') pnpm pro:fetch`.
- Vercel (project `tessera-ui`): `PRO_REPO_DEPLOY_KEY` (read-only deploy key) and
  `NEXT_PUBLIC_PRO_REPO` on Production and Preview; the Stripe sandbox links on Preview only,
  so PR previews show the locked site with test checkout. Production gets the live links at launch.
- Webhook: Vercel project `tessera-ui-fulfillment` (https://tessera-ui-fulfillment.vercel.app),
  registered in the Stripe sandbox. Dry-run (logs, no invites) until `GITHUB_TOKEN` is set.

## Still open

- The example HTML in `public/examples/` is the live preview, so it stays public. Anyone can
  open it directly. Moving it means previews become screenshots or recordings.
- Git history of the public repo still has every Pro file from before the move.
- SwiftUI pages link each piece's original open-source repo.
