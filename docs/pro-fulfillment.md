# Pro fulfillment: how a buyer gets the source

Today every Pro file is in the public repo and the npm package, so a buyer pays for something they can already download. This doc picks how Pro gets delivered after a Stripe purchase.

> Update 2026-12-31: option B is now built too, without a database (`docs/pro-tokens.md`). Buyers get
> both: the repo invite (A) and a Pro token that unlocks `npx tessera-ui add` (B).

## Options

|              | A. Private GitHub repo, automatic invite                                                                                                         | B. Licence key gates the CLI and registry                               | C. Download link by email                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | --------------------------------------------------- |
| How it works | Checkout asks for a GitHub username. A webhook invites that user, read-only, to a private repo.                                                  | Webhook makes a key. The CLI sends it to an API that serves Pro source. | Webhook emails a signed link to a zip.              |
| Build effort | Small: one webhook, done (`fulfillment/`)                                                                                                        | Large: key store, source API, CLI changes, key reset flow               | Medium: storage, signed URLs, email sending         |
| Running cost | About $0: one Vercel function and a free GitHub org (check whether Vercel Hobby, which is for non-commercial use, is allowed for a paid product) | A database plus an always-on API                                        | Email service plus file storage                     |
| Updates      | `git pull`                                                                                                                                       | Automatic                                                               | A new email for every release                       |
| How it fails | Typo in username, invite email ignored, 50 invites per day per repo                                                                              | Keys get shared, API down means installs fail                           | Links forwarded, zips go stale, emails land in spam |

## Recommendation: A, the private repo

It is the smallest thing that works. GitHub handles accounts, access and removal. Buyers are developers, and they all have a GitHub account. The webhook is built and tested in sandbox (`fulfillment/`). Setup steps are in `docs/stripe-go-live.md`. Option B can come later if the CLI should install Pro pieces directly.

Put the private repo in a **free GitHub organization**, not the personal account. On a personal-account repo every collaborator gets write access. In an org, the invite can be read-only (`pull`).

## What moves out of the public repo

Into the private repo `tessera-ui-pro`, keeping the same paths:

- `registry/components/{category}/{slug}/tsx/` for the 67 web entries with `"tier": "pro"` (about 60 components plus templates)
- `public/examples/{category}/{slug}/*.html` for the same entries (these are both the live preview and the copyable HTML)
- `registry/ios/{slug}/swift/` for the 49 SwiftUI pieces with `"tier": "pro"`

What stays public:

- `registry/**/registry.json` and the MDX with `pro: true` (name, description, props, tags) so search, SEO and agents still list Pro pieces
- `public/screenshots/**` and `public/ios/*.jpg|*.mp4`, the preview images and videos

## How the site still shows Pro previews

- On Pro pages, swap the live iframe for the screenshot (light and dark) or the iOS video, and swap the Copy button for "Get Pro". Both assets already exist.
- `build-agent-registry.mjs` and `build-ios-registry.mjs` output metadata only for Pro entries: no `source` field, plus `"access": "pro"`. `pnpm build` then skips the missing files instead of failing.
- The npm package stops including Pro source because `public/registry/` no longer has it.

## Things to know before moving files

- **Git history keeps the old files.** Anyone can still check out an older commit and get today's Pro source. To fix that, rewrite history with `git filter-repo` (this breaks forks and open PRs), or accept that today's pieces leak and keep only future Pro pieces private. This is Tommy's decision.
- Older npm versions (0.1.x) already contain Pro source. Deprecating them does not delete them.
- Yearly plan: the webhook removes access when the subscription ends (`customer.subscription.deleted`). The pricing page should say clearly what a yearly buyer keeps after that: code they already pulled, but no further updates.
- A full refund removes access. A partial refund keeps it.
- A wrong or missing username is logged as `NEEDS MANUAL FIX`. Tommy adds the user by hand after an email from the buyer. The /pro/thanks page should tell buyers to reply with their username if no invite arrives.
