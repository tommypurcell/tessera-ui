# 01-idea

## Purpose
Decide the component is new, name it, and pick its group and section.

## Inputs
- A request for a component, or a change to an existing one.

## Steps
1. Search the registry for the same job: `npx tessera-ui search "<what it does>"` and `npx tessera-ui list`. Also `ls registry/components/*/ | grep <word>`.
2. If a close match exists, change it (go to `stages/02-build/`) instead of adding a new one.
3. Pick the group: `application`, `marketing`, `neobrutalism`, `templates` or `building-blocks`. The group is the folder name in `src/content/collection/`, `public/examples/` and `registry/components/`.
4. Pick the slug: lowercase, hyphens, only `a-z 0-9 -`.
5. Pick the `section`: an id from `registry/sections.json`. Read each section's "go here when" and choose the one an agent would look in. If none fits, say so; do not invent an id here, add it to `sections.json` first.
6. Decide free or Pro (`"tier": "pro"` in registry.json, `pro: true` in the MDX).

## Outputs
- Group, slug, section and tier written in a one-line note to the PR or to Tommy.

## Checks
- `npx tessera-ui search "<slug>"` returns nothing equivalent.
- `ls registry/components/<group>/<slug>` fails for a new component.

## Done when
Group, slug, section and tier are decided and no duplicate exists.
