# 03-register

## Purpose
Write the facts about the component once: registry.json and its MDX page.

## Inputs
- The HTML and TSX files from stage 02.
- Section id from stage 01 (must exist in `registry/sections.json`).

## Steps
1. Make `src/content/collection/<group>/<slug>.mdx`. Frontmatter only: `title`, `description`, `category` (the group), `slug`, `pro` (true for Pro), `terms` (search words), and `components`, one entry per HTML file in order: `{ title: '...', dark: true }`. Copy `src/content/collection/application/agent-timeline.mdx`.
2. Make `registry/components/<group>/<slug>/registry.json`. Copy a neighbour. Fields (schema: `src/lib/registry-schema.js`):
   - `schemaVersion` 1, `name`, `title`, `description` (20+ chars), `category`, `frameworks` (`html`, `react`), `styling` `tailwind`.
   - `section`: an id from `registry/sections.json`. Required.
   - `tier`: `"pro"` for Pro. Omit for free.
   - `tags` (3+), `useWhen` and `avoidWhen` (1+ each, concrete situations), `compatibleWith` (names of components that go well with it), `dependencies` (npm packages, `[]` if none).
   - `responsiveBehavior` (20+ chars), `accessibility` (2+).
   - `variants[]`: `id`, `title`, `description`, `source.html` (relative path to `public/examples/...`), `source.tsx`, `appearance` (`light` or `dark`), `states`, `accessibility`.
3. Write `useWhen` and `avoidWhen` by hand. They feed `/context/<section>/<component-id>.md`, which agents read. Do not copy the description into them.
4. Do not run `pnpm registry:generate` for this. It rewrites files (see `reference/learnings.md`).
5. Never edit generated files. Run `pnpm registry:build` to refresh them.

## Outputs
- `src/content/collection/<group>/<slug>.mdx`
- `registry/components/<group>/<slug>/registry.json`

## Checks
- `pnpm registry:validate` (schema, source files exist, `section` is a real id).
- `pnpm registry:build`, then check the component is listed in `public/context/<section>.md` and has `public/context/<section>/<component-id>.md`.

## Done when
Validate passes and the component appears in its section map.
