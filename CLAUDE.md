# Tessera UI: map (Layer 0)

Purpose: a copy-and-own Tailwind component registry (website, `tessera-ui` npm CLI, agent files). Contributors add or change components, and each one must be findable by people and by coding agents.
It follows the ICM method (Interpretable Context Methodology, Jake Van Clief), like `~/Documents/Monument`. Each stage folder has a `CONTEXT.md` contract; read it only when you enter that stage. How the parts fit is in `reference/architecture.md`.

## Stack
Next.js 16 (app router, static export to `out/`), React 19, Tailwind v4, deployed on Vercel. CLI: `bin/tessera-ui.js`. Package manager: pnpm. Tests: Playwright (site) and `node --test` (CLI).

## The process in one line
A web component is: an MDX page + `public/examples/<group>/<slug>/<n>.html` (+ `<n>-dark.html`) + `registry/components/<group>/<slug>/registry.json` + `tsx/`. Then:

```bash
pnpm dev                 # site on :3000
pnpm registry:validate   # schema + files exist
pnpm props:verify && pnpm props:typecheck
pnpm registry:build      # writes the generated public/ agent files
pnpm check               # eslint
pnpm release:check       # everything, before a release
```

## Where to go for what

| You want to | Go to | Read first |
|---|---|---|
| Check a component does not exist yet, pick its section | `stages/01-idea/` | its CONTEXT.md |
| Write the HTML, dark HTML, TSX | `stages/02-build/` | its CONTEXT.md + `.claude/rules/code-style.md` |
| Fill in registry.json and the MDX page | `stages/03-register/` | its CONTEXT.md |
| Screenshots, homepage card | `stages/04-preview/` | its CONTEXT.md |
| Run every check, look at it | `stages/05-verify/` | its CONTEXT.md |
| Branch, PR | `stages/06-ship/` | its CONTEXT.md |
| Add or change a SwiftUI piece | `stages/ios/` | its CONTEXT.md |
| Change the theme CLI | `scripts/theme/` | `reference/theme-system.md` |
| Know how site, registry, CLI, generated files fit | `reference/architecture.md` | that file |
| Learn what went wrong before | `reference/learnings.md` | that file |
| Change what an installing agent does | `skills/tessera-ui/SKILL.md` | that file |
| Add or rename a section, or change the agent map | `registry/sections.json`, `scripts/agent-context.mjs` | `reference/architecture.md` (Section system) |

## Hard rules (always loaded)
1. Never push to `main`. Work on a branch and open a PR.
2. PR title: `<Feature|Bugfix|Update|Epic> - Description in sentence case`.
3. Never hand-edit generated files: `public/registry/`, `public/registry.json`, `public/llms.txt`, `public/llms-full.txt`, `public/context/`, `public/agent-instructions.md`, `public/.well-known/`. Change the source and run `pnpm registry:build`. Same for the shadcn registry: `public/r/` and the committed root `registry.json` come from `pnpm registry:shadcn`.
4. A fact is typed in one place. Component facts live in its `registry.json`. The section list lives in `registry/sections.json`.
5. Every `registry/components/**/registry.json` has a required `section` whose value is an id from `registry/sections.json`. `pnpm registry:validate` fails otherwise.
6. `pnpm registry:build` makes the agent map from those files: `/llms.txt` (Layer 0, where to go by section), `/context/<section>.md` (Layer 1, one line per component), `/context/<section>/<component-id>.md` (Layer 2, full contract).
7. Every web variant has a light file and, where it ships dark, a `-dark.html`. Dark must look designed, not inverted.
8. Look at the result in light, dark and at phone width before calling it done. Passing checks is not enough.
9. Never run `pnpm registry:generate` on an existing group: it rewrites each `registry.json` it touches (see `reference/learnings.md`).
10. Code style: full descriptive names, no abbreviations (`.claude/rules/code-style.md`).
11. Pro source (`tsx/` of a Pro component, `swift/` of a Pro SwiftUI piece) never goes in this public repo. It lives in the private repo `tommypurcell-mobile-apps/tessera-ui-pro`; get it with `PRO_REPO_TOKEN=$(gh auth token) pnpm pro:fetch`. New or newly Pro pieces: `pnpm pro:export -- --to <its checkout>`. `pnpm registry:validate` fails if Pro source is committed. Details: `docs/pro-funnel.md`.

## Folders
- `app/`: Next.js routes. `app/components/[category]/[slug]/page.jsx` is the component page. `app/ios/` is the SwiftUI track. `app/ui/` holds shared React pieces.
- `src/content/collection/<group>/<slug>.mdx`: one page per component (frontmatter only). `src/content/blog/`: blog posts.
- `src/lib/`: `content.js` (reads MDX + registry), `registry-schema.js` (zod schema), `ios-registry.js`, `featured.js` (homepage picks).
- `public/examples/<group>/<slug>/`: the HTML examples. Groups: application, marketing, neobrutalism, templates, building-blocks.
- `registry/components/<group>/<slug>/`: `registry.json` + `tsx/`. `registry/ios/<slug>/`: `registry.json` + `swift/`. `registry/default-ui-contracts.json`: hashes checked by `props:verify`.
- `scripts/`: validate, build, screenshots, props checks. `scripts/theme/`: theme CLI code. `scripts/ios/`: simulator recording.
- `bin/tessera-ui.js`: the CLI. `tests/`: `site.spec.js` (Playwright), `cli.test.js`.
- `public/screenshots/`: committed screenshots plus `manifest.json`.
- `skills/tessera-ui/`: the agent skill shipped in the npm package.
- `scratchpad/`: loose notes, not part of the build.
- Group names are the same in `src/content/collection/`, `public/examples/` and `registry/components/`.
