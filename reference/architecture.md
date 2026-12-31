# Architecture

## Pieces
- Site: Next.js 16 app router, `output: 'export'` (`next.config.mjs`), built to `out/`, deployed on Vercel (`vercel.json` rewrites `/examples/*.html`).
- Catalog data for web components, three sources joined by slug:
  1. `src/content/collection/<group>/<slug>.mdx`: title, description, `terms`, `pro`, and a `components` list. Each entry is one numbered HTML example (`dark: true` means a `-dark.html` exists).
  2. `public/examples/<group>/<slug>/<n>.html` and `<n>-dark.html`: the markup. Shown in iframes.
  3. `registry/components/<group>/<slug>/registry.json` and `tsx/*.tsx`: structured metadata and React source.
  `src/lib/content.js` reads all three. `app/components/[category]/[slug]/page.jsx` renders the page.
- Schema: `src/lib/registry-schema.js` (zod). iOS schema: `src/lib/ios-registry.js`.
- CLI: `bin/tessera-ui.js` (`init`, `list`, `search`, `info`, `preview`, `plan`, `add`, `validate`, `theme`). Without a remote URL it reads the packaged `public/registry/`.
- Agent skill: `skills/tessera-ui/SKILL.md`, shipped in the npm package (`files` in `package.json`).

## Build order (`pnpm build`)
`registry:validate`, `props:verify`, `props:typecheck`, `registry:build`, `registry:shadcn`, `registry:ios`, `screenshots:verify`, then `next build`.

## shadcn registry (`pnpm registry:shadcn`)
`scripts/build-shadcn-registry.mjs` turns every component with tier free into shadcn items: `public/r/<name>.json` (source inline) and the index `public/r/registry.json` (no content). It also writes the same index to the repo root `registry.json`, which is committed so `npx shadcn add tommypurcell/tessera-ui/<name>` works. Item rules (one light item plus `<name>-dark`, slug collisions) are in the script header and README ("Install with the shadcn CLI"). `pnpm test:shadcn` checks the schema shape, that no Pro item is emitted, and that the root file is up to date.

## Hand-written
MDX pages, example HTML, `registry.json`, `tsx/`, `registry/ios/**`, `src/lib/featured.js`, `public/screenshots/` (made by a script, committed), `public/llms-ios.txt` (made by `registry:ios`, not in `.gitignore`).

## Generated, gitignored (never edit)
`public/registry/`, `public/registry.json`, `public/llms.txt`, `public/llms-full.txt`, `public/context/`, `public/agent-instructions.md`, `public/.well-known/`. All come from `scripts/build-agent-registry.mjs` (`pnpm registry:build`). `public/registry/ios*` comes from `scripts/build-ios-registry.mjs`. `public/r/` comes from `scripts/build-shadcn-registry.mjs`, which also writes the committed root `registry.json` (generated too: never edit it by hand).

## Section system (the agent map)
- `registry/sections.json`: the one place that defines the 21 agent-facing sections (actions, form-inputs, charts, ai-and-agents, navigation, overlays, feedback, commerce, marketing, layout, and so on). Each has `id`, `title`, and `goHereWhen`. Order there is the order agents see.
- Every web `registry.json` gets a required `section` field. The value must be an id in `sections.json`. `pnpm registry:validate` fails otherwise.
- `pnpm registry:build` generates the agent map: `/llms.txt` (Layer 0, where-to-go table by section), `/context/<section>.md` (Layer 1, one line per component), `/context/<section>/<component-id>.md` (Layer 2, full contract).
- The writer is `scripts/agent-context.mjs`, called from `scripts/build-agent-registry.mjs`. Manifests and `public/registry.json` also carry `section`, `tier` and `page`.
- `npx tessera-ui list --section <id>` and `search "<intent>" --section <id>` filter by section. `/docs/agents` (`app/docs/agents/page.jsx`) explains the map on the site.
- `section` is separate from the existing `category` field and from the `<group>` folder. `category` is older and messy (217 values); agents browse by `section`.

## Tiers
`"tier": "pro"` in a `registry.json` marks a Pro component; no `tier` means free. The zod schema lists it as optional `free|pro`. iOS pieces have `tier: free|pro` in their schema.

## iOS track
`registry/ios/<slug>/registry.json` + `swift/` files. Pages at `app/ios/[slug]/page.jsx`. Media in `public/ios/<slug>.mp4`, `.jpg`. `pnpm registry:ios` validates and writes `public/llms-ios.txt` and `public/registry/ios/`.
