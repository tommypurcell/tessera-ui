# 04-preview

## Purpose
Make the screenshots and, if it is a showpiece, put it on the homepage.

## Inputs
- A registered component (stage 03) and a built `public/registry/` (`pnpm registry:build`).

## Steps
1. `pnpm screenshots:generate`. It writes `public/screenshots/components/` and `public/screenshots/manifest.json` (1200x800 per variant). Commit them.
2. Look at the new screenshots, light and dark.
3. Homepage: only for the best work. Add `'<group>/<slug>'` to `featuredComponents` in `src/lib/featured.js`. It needs a dark variant and must look good as a small card.
4. If you added to `featuredComponents`, run `pnpm dev` in one terminal and `pnpm previews:check` in another. It fails on overflow at card width.

## Outputs
- New files in `public/screenshots/components/` and an updated `manifest.json`.
- Optional: one line in `src/lib/featured.js`.

## Checks
- `pnpm screenshots:verify`
- `pnpm previews:check` (only when featured; needs the dev server)

## Done when
Every variant has a screenshot and the featured card, if any, fits.
