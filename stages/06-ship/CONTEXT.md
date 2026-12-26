# 06-ship

## Purpose
Get the change reviewed and merged without touching `main`.

## Inputs
- Stage 05 passed.

## Steps
1. Work on a branch (`feature/<slug>` or similar). Never push to `main`.
2. Commit only your files plus the committed generated media (`public/screenshots/`). Do not commit `public/registry/`, `public/registry.json`, `public/llms.txt` and the other gitignored outputs.
3. Open a PR. Title format: `<Feature|Bugfix|Update|Epic> - Description in sentence case`. Example: `Feature - Agent timeline component`.
4. Description: short sentences, sentence case. Say the group, slug, section, tier, and which checks you ran.
5. Before a release: `pnpm release:check`.

## Outputs
- A PR on GitHub.

## Checks
- `git status` shows no generated files.
- Title matches the format.

## Done when
The PR is open and CI or the reviewer has what they need.
