# Theme system (CLI)

The `tessera-ui theme` command learns a project's design tokens and applies them to installed components through a CSS-variable layer. It does not rewrite component source on its own (`theme apply` is the opt-in rewrite). Code lives in `scripts/theme/`:

- `scan.mjs`: infers tokens from Tailwind config, v4 `@theme`/`:root` CSS, class-usage frequency, and font imports. Never invents values. Ambiguity becomes a `questions[]` entry.
- `import-design.mjs`: parses an authoritative `design.md`/`design.json` (json/css fenced blocks and label tables).
- `tokens.mjs`: shared token vocabulary and `cssVariableMap` (the canonical `--color-brand`, `--radius`, `--font-sans`, and so on that themeable components read with fallbacks).
- `render-css.mjs`: `renderThemeCss(tokens)` emits the canonical variables, every `colors.*` as `--color-<name>`, and `--radius-sm..3xl` derived from `--radius`; pure (no `node:` imports) so the website shares it.
- `eject.mjs`: writes that CSS to `theme.css` (`@theme` + `:root`) and links it into the global stylesheet.
- `apply.mjs`: rewrites installed component files to read the theme variables. Radius and font by default, colors opt-in (`--colors`, every shade 50-950, all variant prefixes). `rounded-full`/`rounded-none` are never rewritten; each size maps to `--radius-<size>`. Hex fallbacks come from `palette.mjs` (Tailwind v4 palette).

Flow: `theme scan` writes `tessera-theme.proposed.json` (agent review). `theme confirm` promotes it into `tessera-ui.json` (bumps to `schemaVersion: 2`, adds a `theme` block). `theme eject` writes `theme.css`. `add` runs the scan before copying the component (component directory excluded from class counts) and only writes the proposal; it links `theme.css` once a theme is confirmed. A present `design.md` is authoritative and imported directly, skipping the review file.

Website: `/tools/theme-playground` (`app/tools/theme-playground/`) builds the same token document from its controls and renders it with `renderThemeCss`, so its copied CSS, design.json and CLI commands match what `theme import` + `theme eject` produce. `spacing.DEFAULT` maps to Tailwind's `--spacing` (density).

Tests: `tests/cli.test.js` (`pnpm test:cli`). User-facing docs: the "Match your brand" section of `README.md`.
