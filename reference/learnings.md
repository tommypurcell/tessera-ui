# Learnings

Real gotchas found in the repo. Add one line each time something bites. Do not add guesses.

- `pnpm registry:generate` (`scripts/generate-registry.mjs`) writes a fresh `registry.json` and `tsx/` for every MDX entry in the group it runs on. Only `application/accordions` is skipped. Running it on an existing group overwrites hand-written `useWhen`, `avoidWhen`, `tier`, `compatibleWith`. It is for bootstrapping a new group.
- The generator makes weak metadata (`useWhen` is the description, `compatibleWith` is empty). Rewrite it by hand.
- Until 2026-12-26 `tier` was not in `src/lib/registry-schema.js`, so zod dropped it and the generated registry had no Free/Pro. It is now an optional `free|pro` field.
- `registry:generate` does not write `section`, so a generated `registry.json` fails validate until you add one (stage 03).
- `category` grew to 217 values for 608 components, most used once. Agents browse by `section` instead; don't add new `category` values to fix discovery.
- Homepage cards render the live example. A light-only example shows as a white block in dark mode (`src/lib/featured.js` comment). Give featured components a dark variant.
- `pnpm test` runs `pnpm build` first (`playwright.config.js`) and serves `out/` on port 3010.
- `pnpm screenshots:verify` needs `public/registry/` (run `pnpm registry:build` first) and a current `public/screenshots/manifest.json`.
- `pnpm previews:check` needs a dev server running (`BASE_URL`, default `http://localhost:3000`).
- iOS `registry.json` stores a `lines` count per Swift file. `registry:ios` fails when the file changed and the count did not.
- iOS preview video must be 1.5 MB or less (`build-ios-registry.mjs`).
- `scripts/ios/record-sim.sh` points at projects outside this repo (`~/Documents/motion-lab/SwiftUI`, `~/Documents/ios apps/...`).
- Agent skill installs run `theme scan` on the first `add` in a project, BEFORE copying the component and without auto-confirming (it used to scan after the copy and picked the installed card's bg-rose-600 and rounded-full as the brand). See `reference/theme-system.md`.
- `text-[var(--x)]`, `border-[var(--x)]`, `ring-[var(--x)]` are ambiguous in Tailwind (size/width vs color); `theme apply` emits `text-[color:var(--x)]` for those prefixes.
- `record-sim.sh` swaps `FingerDot` for a view with no properties, so a demo that calls `FingerDot(pressed: ...)` fails to build in the recording (and the stale app then fails to install). Call `FingerDot()` only.
- Simulator recordings are variable frame rate: no frames while the screen is still. Seeking the raw `.mov` with `-ss` lands on the next changed frame, so `build-media.sh` takes posters from the finished loop.
- A piece whose demo is a pure function of time can skip the Simulator: `scripts/ios/render-frames.sh` renders it with ImageRenderer on macOS at an exact 60 fps (hinge-split-view, 13 s in ~20 s). The Swift must compile for macOS too (no UIKit), and a preview with its own device mockup leaves out `preview.frame` so the site draws no iPhone bezel.
- Building plus booting the Simulator pushes the shared Mac's load from ~10 to 50–130. Check `uptime` before each recording, run one at a time, and build with `JOBS=2`.
