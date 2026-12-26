# 02-build

## Purpose
Write the component markup: light HTML, dark HTML, and the React TSX.

## Inputs
- Group, slug, section from stage 01.

## Steps
1. Make `public/examples/<group>/<slug>/<n>.html` (light), starting at `1.html`. Standalone page, Tailwind classes. Look at a neighbour in the same group first.
2. Make `<n>-dark.html` for every variant that ships dark. Do a real dark design, not an inverted copy. The generator at `/tools/dark-mode-generator` (`app/tools/dark-mode-generator`) gives a first pass; edit it by hand.
3. Make `registry/components/<group>/<slug>/tsx/<Name>.tsx` for each HTML file (and `<Name>Dark.tsx`). For a Pro piece the TSX is written here but committed to the private repo, not this one (CLAUDE.md rule 11). Keep the same markup. Props follow the rules in `README.md` ("React props and states"): `className`, `children`, and the state props the neighbours use. Unchanged render without props must equal the HTML.
4. Follow `.claude/rules/code-style.md`: full descriptive names, `is/has/can` booleans, `verb + object` function names.
5. Keep it accessible: native elements first, labels, focus states, contrast in both themes.

## Outputs
- `public/examples/<group>/<slug>/<n>.html`, `<n>-dark.html`
- `registry/components/<group>/<slug>/tsx/*.tsx`

## Checks
- `pnpm dev`, then open `http://localhost:3000/examples/<group>/<slug>/1.html` and `1-dark.html`.
- `pnpm props:typecheck`
- `pnpm check`

## Done when
Every HTML file renders alone, light and dark, and the TSX typechecks.
