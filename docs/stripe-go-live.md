# Stripe go-live checklist (Tommy only)

## Status (2026-12-26)

Done by Claude, in sandbox or without your login:

- Delivery: private repo `tommypurcell-mobile-apps/tessera-ui-pro`, holding all 265 Pro files. The public repo no longer holds them (PR #99); git history still does.
- Site build fetches Pro source with a read-only deploy key (Vercel `PRO_REPO_DEPLOY_KEY`).
- Webhook deployed: Vercel project `tessera-ui-fulfillment`, https://tessera-ui-fulfillment.vercel.app/api/stripe-webhook. It is registered in the Stripe **sandbox** with all four events, and `PRO_REPO` is set.
- Sandbox test: a test-card lifetime purchase redirected to `/pro/thanks/?plan=lifetime&session_id=…`, and the webhook received the event (dry-run).

Still yours: steps 1 (decisions), 2 to 4 (activate Stripe, branding, tax), the GitHub token in step 5 (fine-grained, owner `tommypurcell-mobile-apps`, repo `tessera-ui-pro`), and the live key for steps 6 to 8. Claude can run 6 to 9 once you give it the live key and the token.

Everything below needs Tommy's identity, money, accounts or a business decision, so no agent can do it. Do the steps in order. Times are rough.

Items marked **Check** are legal or tax questions. This doc does not answer them. Ask an accountant or read the official page.

## 1. Decide first (about 15 min)

1. Choose the delivery method: private repo or something else. See `docs/pro-fulfillment.md`.
2. Choose what happens to git history: rewrite it (`git filter-repo`), or accept that today's Pro files stay in old commits.
3. Decide what a yearly buyer keeps when the plan ends. The webhook removes repo access when the subscription ends.
4. Refund policy: decided 2026-12-26, all sales final (/refunds). If you refund someone anyway (a double charge), the webhook removes access on a full refund.
5. Prices: decided 2026-12-26, $59 a year; lifetime $100, shown as $199 with the LAUNCH code pre-filled on Stripe's page (`scripts/stripe-setup.mjs`). Governing-law clause: left out.

## 2. Activate the Stripe account (30 to 60 min, then up to a few days for review)

Go to dashboard.stripe.com, switch off **Test mode / Sandbox**, then **Activate payments** (or **Settings → Business → Account details**).

1. Business type and details: individual or company, address, website `https://www.tessera-ui.com`, and a product description ("downloadable UI component source code"). **Check:** which business type fits your residency and tax status.
2. Identity: legal name, date of birth, ID document. Stripe may ask for a selfie.
3. Bank account for payouts (**Settings → Payouts**). **Check:** that the country and currency of the account match the business country Stripe supports.
4. Two-step authentication on the Stripe login, if it is not on already.

## 3. Public details and branding (10 min)

**Settings → Business → Public details**: public business name "Tessera UI", support email, support URL, and the statement descriptor buyers see on their card statement (for example `TESSERA UI`, 5 to 22 characters).

**Settings → Branding**: logo (`public/logo-mark.svg` exported as PNG), icon, brand color. This shows on Checkout and receipts.

**Settings → Customer emails**: turn on successful payment and refund receipts.

## 4. Tax (time depends on the answers)

**Settings → Tax**. **Check:** whether you must collect VAT, GST or US sales tax on digital goods in the places you sell to, and whether to turn on Stripe Tax (it costs a fee per transaction). If yes, give the products a tax code for downloadable software, and turn on automatic tax on the payment links.

## 5. Private repo and token (15 min)

1. github.com → **+ → New organization** → Free plan. Example name: `tessera-ui`.
2. In the org, **New repository** → `tessera-ui-pro`, **Private**. Copy the Pro files in (the list is in `docs/pro-fulfillment.md`).
3. Org **Settings → Third-party Access → Personal access tokens → Settings**: allow fine-grained tokens.
4. github.com → **Settings → Developer settings → Fine-grained tokens → Generate new token**:
   - Resource owner: the org. Repository access: only `tessera-ui-pro`.
   - Permissions: **Administration: Read and write** (needed to add and remove collaborators). Metadata: Read. Nothing else.
   - Expiry: pick a date and put a calendar reminder a week before it. When the token expires, invites stop.

## 6. Live products and payment links (5 min)

On branch `feature/stripe-checkout` (`scripts/stripe-setup.mjs`):

```bash
node scripts/stripe-setup.mjs --dry-run           # check prices and redirect URL
STRIPE_SECRET_KEY=<live secret key> node scripts/stripe-setup.mjs
```

Get the live key at **Developers → API keys**, with Test mode switched off. Paste it only into your own terminal. It prints two live payment link URLs. Set them in the main Vercel project as `NEXT_PUBLIC_STRIPE_LINK_YEARLY` and `NEXT_PUBLIC_STRIPE_LINK_LIFETIME`, then redeploy the site.

## 7. Deploy the webhook (15 min)

The site is a static export, so it cannot run a webhook. The webhook is a second Vercel project from the same repo.

1. vercel.com → **Add New → Project** → import `tommypurcell/tessera-ui` → **Root Directory: `fulfillment`**, Framework Preset: **Other**, no build command.
2. **Settings → Environment Variables** (Production):
   - `GITHUB_TOKEN`: the token from step 5
   - `PRO_REPO`: for example `tessera-ui/tessera-ui-pro`
   - `STRIPE_SECRET_KEY`: a live **restricted key** (**Developers → API keys → Create restricted key**, with Checkout Sessions: Read). It is used to find the buyer on refunds and cancellations.
   - `STRIPE_WEBHOOK_SECRET`: from step 8
   - `FULFILLMENT_DRY_RUN`: `1` for the first test, then delete it.
3. Deploy. The endpoint is `https://<project>.vercel.app/api/stripe-webhook`.

**Check:** Vercel's Hobby plan is for non-commercial use. Selling Pro may need the Pro plan ($20 a month) for both projects.

## 8. Register the live webhook (5 min)

Stripe (live) → **Developers → Webhooks → Add endpoint** → the URL from step 7. Events:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `charge.refunded`
- `customer.subscription.deleted`

Copy the **Signing secret** (`whsec_...`) into `STRIPE_WEBHOOK_SECRET` on Vercel and redeploy.

## 9. First live test (10 min)

1. With `FULFILLMENT_DRY_RUN=1`, buy the lifetime plan yourself with your own GitHub username. Vercel → project → **Logs** should show `[dry-run] would invite ...`.
2. Delete `FULFILLMENT_DRY_RUN` and redeploy. In Stripe, open the event and click **Resend**. The invite should arrive.
3. Refund yourself in Stripe (**Payments → the payment → Refund**). You should be removed from the repo.

## 10. Ongoing

- Search Vercel logs for `NEEDS MANUAL FIX` every week. Each one is a buyer with a missing or wrong username. Add them by hand: repo **Settings → Collaborators → Add people** → Read.
- GitHub allows 50 repo invites per 24 hours. Above that, invites fail and are logged.
- Renew the GitHub token before it expires.
