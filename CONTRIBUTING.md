# Contributing

## Run locally

```shell
pnpm install
pnpm dev
```

Use `pnpm build` before submitting a change. The site is statically exported to `out/`.

## Contribution guidelines

- Keep changes focused and accessible.
- Add or update component metadata alongside its example markup.
- Verify responsive behavior, preview controls, and dark-mode variants where applicable.
- Use concise, sentence-case pull request descriptions.

## Card thumbnails

Every component card in the library shows a generated thumbnail from `public/screenshots/cards/` (listed in `public/screenshots/cards.json`). `pnpm screenshots:generate` rebuilds them along with the variant screenshots; `pnpm thumbnails:generate [--component <registry-name>]` rebuilds only the cards. `pnpm screenshots:verify` fails when a card is missing or older than its example HTML.

Each thumbnail renders example `1.html` (light) and `1-dark.html` (dark) at 2x or more, crops it tight to the pixels the component paints, and centers it on a 1200×750 canvas in the example's own body background. Most components need no configuration. If a card still looks wrong (too small, empty, or showing the wrong example), add a `preview` block to the component's MDX frontmatter:

```yaml
preview: { variant: 2, width: 720, height: 480, zoom: 1.2, padding: 32, action: click }
```

| Key | Default | Use it when |
| --- | --- | --- |
| `variant` | `1` | Another numbered example makes a better card. |
| `width` | auto (1200, or narrower for full-width strips) | The layout needs a specific viewport width, for example `1024` to keep a desktop nav. |
| `height` | full page in an 800px viewport | Full-height or overlay components (sidebars, dialogs, long pages). A set height captures only that viewport. |
| `zoom` | `1` | The component should be shown larger or smaller than the automatic fit. |
| `padding` | `48` | The component needs more (or less) space around it, in CSS pixels. |
| `action` | none | Show the open state: `click`, `hover` or `focus` the first button or link first. |

Then run `pnpm thumbnails:generate --component <registry-name>` and check the result.
