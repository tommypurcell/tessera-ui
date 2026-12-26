# Theme system (CLI)

The `tessera-ui theme` command learns a project's design tokens and applies them to installed components through a CSS-variable layer. It does not rewrite component source on its own (`theme apply` is the opt-in rewrite). Code lives in `scripts/theme/`:

- `scan.mjs`: infers tokens from Tailwind config, v4 `@theme`/`:root` CSS, class-usage frequency, and font imports. Never invents values. Ambiguity becomes a `questions[]` entry.
- `import-design.mjs`: parses an authoritative `design.md`/`design.json` (json/css fenced blocks and label tables).
- `tokens.mjs`: shared token vocabulary and `cssVariableMap` (the canonical `--color-brand`, `--radius`, `--font-sans`, and so on that themeable components read with fallbacks).
- `eject.mjs`: renders confirmed tokens into `theme.css` (`@theme` + `:root`).
- `apply.mjs`: rewrites installed component files to read the theme variables. Radius and font by default, colors opt-in.

Flow: `theme scan` writes `tessera-theme.proposed.json` (agent review). `theme confirm` promotes it into `tessera-ui.json` (bumps to `schemaVersion: 2`, adds a `theme` block). `theme eject` writes `theme.css`. A present `design.md` is authoritative and imported directly, skipping the review file.

Tests: `tests/cli.test.js` (`pnpm test:cli`). User-facing docs: the "Match your brand" section of `README.md`.
