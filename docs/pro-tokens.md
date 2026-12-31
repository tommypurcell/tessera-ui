# Pro tokens: the CLI paywall

How a buyer installs Pro components and Pro SwiftUI pieces with `npx tessera-ui add`, and how
everyone else is stopped.

## What the buyer does

1. Pays on Stripe and lands on `/pro/thanks/?plan=…&session_id=cs_…`.
2. The page shows `npx tessera-ui login tessera_pro_…` with a Copy button.
3. Runs it once. From then on `npx tessera-ui add <id>` installs Pro pieces, web and SwiftUI.

Without a token, `add` on a Pro piece prints the pricing link and writes nothing. Free pieces
never need a token.

## While Pro is in preview

The npm package never carries Pro source, but until a live Stripe link is set the site still publishes it ("Pro is free while in preview"). So without a token the CLI first looks for the piece on the site (`https://www.tessera-ui.com/registry`, or `TESSERA_UI_PREVIEW_URL`) and installs it from there with the line "<Title> is a Pro piece, free while Tessera Pro is in preview." Once Pro is on sale the site stops publishing the source, the lookup finds nothing, and the paywall message shows.

## How it works

```
/pro/thanks  ──session_id──▶  GET /api/pro/token      ──▶ { token, plan }
tessera-ui login <token>  ──▶  GET /api/pro/verify     ──▶ { pro: true, plan }
tessera-ui add <pro id>   ──▶  GET /api/pro/file?path=registry/…  ──▶ the source file
```

- The three routes are Vercel Functions in `fulfillment/api/pro/` (project
  `tessera-ui-fulfillment`); the logic is `fulfillment/lib/pro-token.js`.
- A token is the buyer's Checkout Session id signed with `PRO_TOKEN_SECRET` (HMAC-SHA256).
  There is no token database. The signature proves we issued it.
- On every use the server asks Stripe about that session (cached 10 minutes): unpaid, fully
  refunded, or a yearly subscription that ended means the token stops working. Nothing to
  revoke by hand.
- `/api/pro/file` reads one file from the private repo with the server's `GITHUB_TOKEN`. Only
  `registry/components/<group>/<slug>/tsx/*.tsx` and `registry/ios/<slug>/swift/*.{swift,metal}`
  can be asked for.
- The public registry says where each Pro file lives, never what is in it: a web variant has
  `proSource[].repositoryPath`, a SwiftUI manifest has `files[].path`.
- The CLI keeps the token in `~/.config/tessera-ui/credentials.json` (mode 600), outside the
  project. `TESSERA_PRO_TOKEN` overrides it for CI and agents. `TESSERA_PRO_API` or
  `proApiUrl` in `tessera-ui.json` points the CLI at another server.

## Go live (Tommy)

On the Vercel project `tessera-ui-fulfillment`, add one variable and redeploy:

```
PRO_TOKEN_SECRET = <a long random string: openssl rand -base64 48>
```

`STRIPE_SECRET_KEY`, `GITHUB_TOKEN` and `PRO_REPO` are already there for the webhook; the
`GITHUB_TOKEN` must be able to read the Pro repo's contents. Until `PRO_TOKEN_SECRET` is set the
routes answer 503 and the thanks page says the token is not ready.

Never change `PRO_TOKEN_SECRET` after launch: every token already handed out would stop working.

Then publish the CLI (`npm publish`, version 0.3.0 or later) and set each SwiftUI piece's
`install.cli.status` to `available` so its page shows the command.

## Limits, on purpose

- A lost token has two ways back, both self-serve: the thanks page link shows it again, and
  `npx tessera-ui login --github` skips the token. That command checks that the buyer's own
  `gh` login can read the private Pro repo (they were invited at checkout) and from then on
  `add` reads Pro files with `gh api`, straight from GitHub. Nothing of theirs reaches our
  server, and the webhook removing them from the repo (refund, plan ended) turns it off.
  A buyer with neither the link nor a GitHub invite needs a hand-made token:
  `createToken(sessionId, secret)` with the session id from their Stripe payment.
- A token can be shared. It is tied to one purchase, so a refund kills it for everyone using it.
- No rate limit in the function. Add a Vercel firewall rule on `/api/pro/*` if it gets hammered.

## Test

`pnpm test:fulfillment` (token, entitlement and file rules) and `pnpm test:cli` (paywall,
login, Pro installs against a stand-in server).
