# Theme system (CLI)

The `tessera-ui theme` command learns a project's design tokens and applies them to installed components through a CSS-variable layer. It does not rewrite component source on its own (`theme apply` is the opt-in rewrite). Code lives in `scripts/theme/`:

- `scan.mjs`: infers tokens from Tailwind config, v4 `@theme`/`:root` CSS, class-usage frequency, and font imports. Never invents values. Ambiguity becomes a `questions[]` entry.
- `import-design.mjs`: parses an authoritative `design.md`/`design.json` (json/css fenced blocks and label tables).
- `tokens.mjs`: shared token vocabulary and `cssVariableMap` (the canonical `--color-brand`, `--radius`, `--font-sans`, and so on that themeable components read with fallbacks).
- `render-css.mjs`: `renderThemeCss(tokens)`, pure (no `node:` imports) so the website shares it.
- `eject.mjs`: writes that CSS to `theme.css` (`@theme` + `:root`) and links it into the global stylesheet.
- `apply.mjs`: rewrites installed component files to read the theme variables. Radius and font by default, colors opt-in. With a `palette.brand` scale, colors map shade for shade (`indigo-400` → `--color-brand-400`); with a full radius scale, `rounded-*` is left for Tailwind to read.
- `presets.mjs`: named token documents (`warm`), pure so the website can share them. `theme preset <name>` stores one, ejects it, and with `--apply` runs apply with the preset's `accentColorRoots`.

Token groups beyond single values: `palette` (whole Tailwind scales, rendered as `--color-<name>-<shade>`; a string renders `--color-<name>`), `fontImports` (Google Fonts CSS URLs; `eject` puts their `@import url()` at the top of the global stylesheet and drops ones a replaced theme added), and `fontFamily.display` (`--font-display`, applied to h1-h3 by a base-layer rule in theme.css). `eject` also warns when the global stylesheet declares a variable theme.css sets, because that later declaration wins.

Dark mode: Tessera dark variants are separate files that use the dark end of the same scales (`bg-gray-950`, `text-indigo-400`), so a designed scale gives designed dark values. The single `colors.*` tokens have no dark counterpart; nothing in the registry reads them in dark files today.

Flow: `theme scan` writes `tessera-theme.proposed.json` (agent review). `theme confirm` promotes it into `tessera-ui.json` (bumps to `schemaVersion: 2`, adds a `theme` block). `theme eject` writes `theme.css`. A present `design.md` is authoritative and imported directly, skipping the review file.

Website: `/tools/theme-playground` (`app/tools/theme-playground/`) builds the same token document from its controls and renders it with `renderThemeCss`, so its copied CSS, design.json and CLI commands match what `theme import` + `theme eject` produce. `spacing.DEFAULT` maps to Tailwind's `--spacing` (density).

Tests: `tests/cli.test.js` (`pnpm test:cli`). User-facing docs: the "Match your brand" section of `README.md`.
