# 05-verify

## Purpose
Run every check, then look at the page yourself.

## Inputs
- Stages 02 to 04 done.

## Steps
1. Run in order:
   ```bash
   pnpm registry:validate
   pnpm props:verify
   pnpm props:typecheck
   pnpm registry:build
   pnpm registry:ios
   pnpm screenshots:verify
   pnpm check
   ```
   Or `pnpm build` for the first six plus `next build`.
2. If you touched the CLI or theme code: `pnpm test:cli`.
3. If you touched pages or components the site shows: `pnpm test` (builds, then runs Playwright on Chromium).
4. If `props:verify` fails because you changed an existing default render on purpose, update `registry/default-ui-contracts.json` and say so in the PR. Otherwise fix the component.
5. Open `http://localhost:3000/components/<group>/<slug>` with `pnpm dev`. Look at it in light, dark and at phone width (about 390 px). Use the preview controls and the code tabs (HTML, JSX, TSX).

## Outputs
- Nothing new. Notes on anything you fixed.

## Checks
- Every command above exits 0.

## Done when
All commands pass and you have seen the page in light, dark and phone width.
