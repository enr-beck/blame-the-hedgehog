# Phase 006 – Underground

## Scope

The third skin after the moonlight and the notice board, and the last of the three drafts: a cut through the soil with roots, tunnels and burrows.

- **Underground:** all views, including own gardens, the ready check and names in the colour of the house, which are newer than the draft.
- **“What’s new?”:** the versions are layers of the soil, and older ones lie deeper.

Out of scope: changing the skin during a round.

Drafts of all screens: <https://claude.ai/artifact/1FBj3qGEyKFwre6DXev5bG>.

## Decisions

- **Dark also by day**, as in the draft: only the sky at the top and in the gardens shows whether it is day or night.
- **The gardens are drawn differently:** a style sheet cannot cut them open, so `src/skin.ts` tells `src/art.ts` before a round begins. All parts that players can choose are there, and every bed has its own roots.
- **The mole in the tunnel** is only on the plot a mole has chosen, on its own device. For the other roles it would be misleading.
- **Two kinds of ground for names:** light sheets with the dark shades, soil and burrows with the light ones. On brown and orange buttons, names have the colour of the button text. `tests/check.ts` checks the contrast.
- **Being ready is green:** in the draft, what is chosen is as orange as the main button, and in the lobby both would have looked the same.

## Work packages

- [x] `src/underground.css` for all views, on phones and wide screens
- [x] Gardens and scenes in `src/art.ts`
- [x] Browser test in `tests/browser/skin.spec.ts`, contrast in `tests/check.ts`
- [x] Both changelogs, `README.md`

## Status log

- 2026-12-31: Phase created, built and checked, all tests passed.

## Open items

- None.
