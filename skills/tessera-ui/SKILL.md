---
name: tessera-ui
description: Discover, inspect, plan, install, and validate editable Tessera UI components with the tessera-ui npm CLI. Use when an agent needs to add an exact Tailwind, React, TypeScript, or HTML component through npx; search the Tessera registry by intent; choose a component variant; or safely copy component source into a project's own folder structure.
---

# Tessera UI

Use the `tessera-ui` npm CLI as a copy-and-own component installer. Install only the selected
source file and its declared dependencies, then edit the installed file directly in the target
project.

## Work safely

- Run commands from the target project's root.
- Inspect the worktree before writing. Preserve unrelated and existing changes.
- Prefer `npx tessera-ui@latest`; do not add `tessera-ui` as a runtime dependency.
- Use JSON output for discovery and planning when parsing results programmatically.
- `add` scans and proposes a theme automatically on the first install in a project with no
  configured theme (see "Match the project's design") — you do not need to run `theme scan`
  yourself first. It still only takes effect once, though: review and confirm it (or let `add`
  prompt for confirmation) so later installs inherit the right brand instead of guessing.
- Select an explicit variant in non-interactive sessions.
- Preview the exact destinations and dependencies before installation.
- When a destination file already exists and differs, `add` prints a diff and asks you to choose
  per file — read the diff before choosing. Do not pass `--overwrite` to skip that review unless
  the user explicitly wants the existing file replaced unconditionally.
- Do not use `--skip-deps` unless dependencies are already satisfied or the user requests it.

## Initialize the project

Inspect the framework, source layout, lockfile, TypeScript use, Tailwind setup, and any existing
`tessera-ui.json`. If no configuration exists, initialize it:

```sh
npx tessera-ui@latest init
```

The default destination is `components/ui`. For a source-directory layout, configure it
explicitly:

```sh
npx tessera-ui@latest init --directory src/components/ui
```

Never replace an existing `tessera-ui.json` automatically. Read it and honor its
`componentDirectory`, `typescript`, and registry settings.

## Match the project's design

`init` only records where to put files and whether the project uses TypeScript and Tailwind. It
does **not** read the project's colors, spacing, typography, or existing components. Installed
components therefore ship neutral defaults until a theme is confirmed.

**`add` handles this automatically the first time.** When a project has no confirmed theme and no
proposal already pending review, `add` scans the project (or imports a design doc, if one exists)
before writing the component, shows the proposed tokens, and asks once whether to use them —
`--yes` accepts the proposal non-interactively so agent sessions are not blocked. Declining leaves
the reviewable proposal file in place and still installs the requested component; it does not
block the install either way. After that first confirmation, every later `add` reuses the
confirmed theme silently — no further prompts.

Run the steps below yourself only when you want to review or correct the theme *before* the first
`add` (e.g. the user already gave you brand colors, or you want to catch a wrong guess before it's
proposed), or to redo theming later with `theme scan`/`import`/`confirm` directly.

Tessera applies a project's design through a CSS-variable layer: components read canonical
variables (`--color-brand`, `--color-brand-fg`, `--color-surface`, `--radius`, `--font-sans`,
`--font-mono`, `--shadow`) with fallbacks, so theming never rewrites the copied source. `eject`
writes those variables into a `theme.css` the project imports once.

There are two ways to supply the design; check for an existing design document first.

**If the project already documents its design** (`design.md`, `design.json`, or `docs/design.md`),
it is authoritative — import it directly, no review needed:

```sh
npx tessera-ui@latest theme scan --json      # auto-detects and imports a design doc if present
# or point at it explicitly:
npx tessera-ui@latest theme import ./docs/design.md --json
```

A `design.md` may carry tokens as a fenced `json` block, a fenced `css` block of custom
properties, or a simple `| Label | Value |` table.

**Otherwise, scan the codebase.** The scanner reads, in priority order, the Tailwind config,
Tailwind v4 `@theme` / `:root` CSS variables, class-usage frequency, and font imports. It never
invents values: every proposed token cites its evidence, and anything ambiguous (e.g. two close
brand-color candidates, or a missing font) becomes an entry under `_review.questions`.

```sh
npx tessera-ui@latest theme scan --json      # writes tessera-theme.proposed.json
```

Scanning does not apply anything on its own — it writes `tessera-theme.proposed.json` for review.
This is the confirmation step: read `_review.confidence`, `_review.evidence`, and
`_review.questions`, correct any token values, resolve the questions, and — when the user's input
is needed to resolve an ambiguous or missing token — ask the user before confirming. Then promote
it:

```sh
npx tessera-ui@latest theme confirm --json   # writes the theme into tessera-ui.json (schemaVersion 2)
npx tessera-ui@latest theme show --json      # inspect the active/proposed theme at any time
npx tessera-ui@latest theme eject            # write theme.css (@theme + :root variables)
```

`theme eject` also auto-imports the generated `theme.css` into the project's global stylesheet
(the file that loads Tailwind, e.g. `app/globals.css`), inserting `@import './theme.css';` right
after the Tailwind import. This is idempotent and skips a stylesheet that already imports it; pass
`--no-link` to skip it and wire the import yourself. Without this import the variables never load
and nothing renders differently. `add`'s behavior depends on theme state: with a confirmed theme
it refreshes `theme.css` automatically; with an unconfirmed proposal already pending (from a prior
`theme scan` you haven't reviewed yet) it reminds you to run `theme confirm` rather than guessing;
with neither, it runs the scan itself and asks (see above).

Registry components ship with literal palette classes (e.g. `bg-indigo-600`), so a freshly
installed component does not read the theme variables until you rewrite it. After installing
components, run `theme apply` to rewrite the **installed** files so their classes read the CSS
variables (with the original value kept as a fallback). It only edits files already copied into the
project, never the registry, and is idempotent.

```sh
npx tessera-ui@latest theme apply --dry-run  # preview exactly what would change, writes nothing
npx tessera-ui@latest theme apply            # rewrite radius + font utilities
```

By default `apply` variabilizes **radius and font only**. Color is **opt-in** — remapping every
palette color to the brand would recolor semantic colors (a green success state, a red error), so
you must name the colors to brand. The command reports what it changed per category and, when no
color was rewritten, says so explicitly rather than claiming the brand was applied.

```sh
npx tessera-ui@latest theme apply --colors indigo,blue   # brand only these hues
npx tessera-ui@latest theme apply --all-colors           # brand every palette color (review the diff)
```

After `theme apply` plus an imported `theme.css`, installed components inherit the brand.

**No brand yet, and the site should not look like SaaS?** Use a preset. `warm` suits therapists,
wellness and local services (serif headings, humanist sans body, cream greys, muted pine accent,
soft corners, gentle shadows; designed light and dark). It stores the theme, writes `theme.css`,
adds the Google Fonts imports to the top of the global stylesheet, and with `--apply` points the
installed parts' indigo classes at the preset's accent scale:

```sh
npx tessera-ui@latest theme preset                    # list presets
npx tessera-ui@latest theme preset warm --apply       # one command
npx tessera-ui@latest theme apply --colors indigo --directory src   # also the project's own pages
```

If it warns that the global stylesheet declares variables the theme also sets (a hand-written
`--font-sans` or `--color-gray-*`), remove those lines or they keep winning. Pro parts with their
own gradient or hex colors are not reached by a preset.

Only skip theming intentionally (e.g. pass `--yes` through an install without reviewing the
proposal, or answer "no" when `add` asks) when the user explicitly wants the neutral defaults, or
the project has no discernible design system yet — otherwise let `add`'s automatic first-run scan
handle it.

## Discover the exact component

Search by the user's intent rather than guessing an identifier:

```sh
npx tessera-ui@latest search "pricing table" --json
```

When you are not sure what to search for, browse the agent map instead of listing everything.
Every component belongs to one section (forms, charts, AI and agents, navigation, and so on):

1. `https://www.tessera-ui.com/llms.txt`: the sections, each with a "go here when" line.
2. `https://www.tessera-ui.com/context/<section>.md`: one line per component, with when to use it.
3. `https://www.tessera-ui.com/context/<section>/<component-id>.md`: one component's full contract.

The CLI narrows by the same sections: `search "<intent>" --section <id>` and `list --section <id>`.

Use `list --json` when broad enumeration is needed. Inspect the best candidates, including their
intended and discouraged use cases and available variants:

```sh
npx tessera-ui@latest info marketing-pricing --json
```

Read each variant's `props` before installing it. Every prop includes its TypeScript type,
required status, default, description, and example. Generated variants support content slots and
explicit `default`, `loading`, `empty`, and `error` states; specialized variants expose their own
data props. Omitting optional props preserves the original component UI.

Choose the closest existing component. If the request is ambiguous, present the strongest few
matches and ask the user only when the choice would materially change the result.

The CLI returns screenshot URLs during discovery: `search --json` includes a representative
preview, while `info --json` includes the exact URL for every variant.

A raw image URL is not viewable inline on its own. If your environment can already open a remote
image URL directly, just do that. Otherwise, fetch the bytes locally first — `preview` can do this
for you with `--save`:

```sh
npx tessera-ui@latest preview <component-id> --variant <variant-id> --save --json
# writes the screenshot to disk and reports it as "localPath" — open that file directly
```

Pass `--save <path>` for a specific destination, or bare `--save` for a default filename in the
current directory. Without `--save`, `preview` still prints the URL only; fetch it yourself (e.g.
`curl -sL "<screenshotUrl>" -o preview.jpg`) before trying to view it.

Treat screenshots as optional supporting evidence after text discovery, not as a substitute for
reading the component description and requirements. The complete screenshot index is also available
at `https://www.tessera-ui.com/screenshots/manifest.json`.

## Plan before writing

Choose `tsx` for React TypeScript projects and `html` for plain HTML projects. Pass the exact
variant returned by `info`:

```sh
npx tessera-ui@latest plan application-buttons \
  --variant buttons-1 \
  --format tsx \
  --json
```

Confirm that every destination stays inside the intended component directory. Review declared
npm dependencies and ensure the detected package manager matches the project's lockfile. Use
`add ... --dry-run` when a human-readable plan is more useful.

## Install one selected variant

Repeat the reviewed component, variant, format, and directory exactly. Use the CLI's `--yes` flag
to avoid an interactive confirmation in agent sessions:

```sh
npx tessera-ui@latest add application-buttons \
  --variant buttons-1 \
  --format tsx \
  --yes
```

The CLI verifies the source checksum, writes the selected source into the project, and installs
declared dependencies using npm, pnpm, Yarn, or Bun based on the target lockfile. If a destination
already has different content, it prints a diff instead of writing and — in a non-interactive
session, or with `--yes` and no TTY — defaults to keeping the local file untouched rather than
guessing; in an interactive session it asks you to choose (keep / overwrite / write alongside as
`.new` / abort). `--overwrite` skips this entirely and always replaces the file.

## Validate and integrate

Validate with the same selection options used during installation:

```sh
npx tessera-ui@latest validate application-buttons \
  --variant buttons-1 \
  --format tsx
```

Then:

1. Inspect the installed source and resulting dependency changes.
2. Prefer the documented props for content and behavior changes. Edit the copied source when the
   required customization is intentionally outside that API.
3. Run the project's relevant formatter, lint, typecheck, tests, and build.
4. Report the installed path, variant, dependencies, verification results, and any remaining
   integration work.

## SwiftUI / iOS (preview)

For an iOS or SwiftUI project, read `/llms-ios.txt` (or `/registry/ios.json` and
`/registry/ios/{slug}.json`) instead of the web registry. Each piece has the same `useWhen` /
`avoidWhen` / `accessibility` fields plus `requirements.minIOS`, `files[].role` and
`integration.extract`.

Install with the CLI from the folder that holds the `.xcodeproj` (or `Package.swift`):

```bash
npx tessera-ui@latest search "tab bar" --swift
npx tessera-ui@latest info --swift liquid-tab-bar
npx tessera-ui@latest add --swift liquid-tab-bar --yes
```

Inside an Xcode project folder with no `package.json`, `--swift` is implied; `--web` forces web
components. `add` copies the piece into `<app folder>/Tessera/<Piece>/`, never edits the
`.xcodeproj`, comments out the piece's `@main` when the app already has one, warns when the
project's deployment target is below `requirements.minIOS`, and prints the assets to add and the
types to use. Read its output:

1. "already in your target" means Xcode 16 picked the folder up. Otherwise it tells the user to
   drag the folder into the Xcode sidebar once; you cannot do that step for them.
2. A "names already exist in your project" warning lists redeclarations. Several pieces share
   recording helpers (`Reel`, `FingerDot`). Rename one side or mark it `private`, then build.
3. Many pieces are recorded demo apps: use the types in `integration.extract`, and drop the
   scripted finger and timeline helpers once the view is wired to real state.
4. Add the listed `requirements.assets`; free pieces need no Swift packages.
5. Apply the `accessibility` notes (the demos do not handle Reduce Motion), then build in Xcode.

## Tessera Pro

Pro components and Pro SwiftUI pieces need the buyer's Pro token. Without one, `add` stops with
the pricing link and writes nothing: tell the user, do not look for the source elsewhere.

```bash
npx tessera-ui@latest login <token>   # once per machine; or set TESSERA_PRO_TOKEN
npx tessera-ui@latest login --github  # no token: uses the buyer's gh login and their Pro repo invite
npx tessera-ui@latest whoami
```

The token is shown on the page Stripe returns to after checkout. Never write it into the
project, a commit or a log.

## Troubleshoot

- If `theme scan` reports no sources or few tokens, the project has little to infer from: set the
  missing tokens by editing `tessera-theme.proposed.json` (or ask the user) before `theme confirm`,
  or have the user provide a `design.md`.
- If `theme confirm` reports no proposal, run `theme scan` first; if `theme eject` reports no active
  theme, run `theme confirm` first.
- If the CLI requires a variant, rerun `info <component-id> --json` and pass one returned variant
  with `--variant`.
- If a destination exists and differs, read the printed diff and choose deliberately — keep the
  local file, overwrite it, or write the incoming source alongside as `.new` for manual merging.
  Use `--overwrite` to skip the diff and always replace, only with clear authorization.
- If `add` reports "No theme configured yet" and then asks to confirm proposed tokens, review what
  it found before accepting; if it reports "No tokens detected yet", the scan found nothing to
  confirm — the component still installs, and theming can be set up later with `theme scan`.
- If the packaged registry is unavailable, reinstall the npm package or use an approved hosted
  registry through `--registry-url` or `TESSERA_UI_REGISTRY_URL`.
- If dependency installation fails, keep the copied source, report the failed package-manager
  command, and resolve the project's package-manager issue before retrying.
