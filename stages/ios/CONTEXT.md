# ios (SwiftUI pieces)

## Purpose
Add or change a SwiftUI piece in `registry/ios/<slug>/`.

## Inputs
- Working Swift source, and a Simulator recording or the means to make one.
- Schema: `src/lib/ios-registry.js`. Use `registry/ios/glass-card/registry.json` as the model.

## Steps
1. Make `registry/ios/<slug>/swift/` with the source files (`App.swift`, shaders, and so on).
2. Make `registry/ios/<slug>/registry.json`: `name` is `ios-<slug>`, `type`, `category`, `tier` (`free` or `pro`), `tags`, `useWhen`, `avoidWhen`, `accessibility`, `related`, `requirements` (min iOS, frameworks, assets), `files` (path, role, language, `lines`), `integration`, `preview`, `install`, `source`.
3. Set each `files[].lines` to the real line count (`wc -l`). The build compares them.
4. Make the media: `zsh scripts/ios/record-sim.sh <slug>` records the Simulator, then `zsh scripts/ios/build-media.sh` writes `public/ios/<slug>.mp4` and `.jpg`. The video must be 1.5 MB or less. Add the slug to the jobs list in `record-sim.sh` first.
5. To feature it on the homepage, add `'ios/<slug>'` to `src/lib/featured.js`.
6. Shut down and delete simulators you created when done.

## Names must be the piece's own
Any two pieces must install into one Xcode target. A top-level name, a filename or an extension member that another piece also has gets the piece's name in front (`Tab` → `LiquidTabBarTab`). The shared recording helpers (`Reel.swift`, `ReelKit.swift`, `Kit.swift`) are the exception: keep them byte-identical to the copies in other pieces and the CLI installs them once.
- Check: `pnpm registry:build && pnpm registry:ios && node scripts/ios/typecheck-together.mjs` (installs all pieces into one project with the CLI and type-checks them as one module; needs Xcode).
- Fix: `python3 scripts/ios/namespace-pieces.py registry/ios` shows the renames, `--write` applies them. For what the scan cannot see, pass `<slug>:.member` (an extension member two pieces add) or `<slug>:+Type` (make `extension Type` private in a one-file piece).

## Outputs
- `registry/ios/<slug>/`, `public/ios/<slug>.mp4`, `public/ios/<slug>.jpg`.

## Checks
- `pnpm registry:ios` (validates, writes `public/llms-ios.txt`).
- `pnpm dev`, open `http://localhost:3000/ios/<slug>`, watch the video.

## Done when
`registry:ios` passes, the page plays the loop, and the PR follows `stages/06-ship/`.
