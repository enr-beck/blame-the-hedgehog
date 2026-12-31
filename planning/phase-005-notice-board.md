# Phase 005 – Notice board

## Scope

There was only the moonlit look. The notice board is the first skin to choose from: wood, enamel signs, pinned notes, stamps and handwriting.

- **Choice:** on the start screen, below the language.
- **Notice board:** all views, including own gardens, the ready check and names in the colour of the house, which are newer than the draft.

Out of scope: the skin “underground”, see [backlog.md](backlog.md), and changing the skin during a round.

Drafts of all screens: <https://claude.ai/artifact/1FBj3qGEyKFwre6DXev5bG>.

## Decisions

- **Everyone chooses for their own device:** the look has nothing to do with the rules, so the server does not know it. The moonlight stays the default, also for the pictures on the website.
- **A skin is a style sheet on top of `src/style.css`:** everything in it is below `:root[data-skin='…']`. The page stays the same, only the drawing on the start screen is another one (`src/skin.ts`). A new skin needs such a file, an entry in `SKINS`, a button in `src/index.html` and its name in `src/lang/`.
- **Fonts of its own:** a skin without them would not look like the draft. The offline copy gets about 110 kB larger, but browsers only use the fonts with this skin.
- **Names only on paper:** no colour of a house can be read on the green wood. So whoever everyone waits for is on a strip of paper. `tests/check.ts` checks the contrast.

## Work packages

- [x] Choice of the skin, texts in all files of `src/lang/`
- [x] `src/noticeboard.css` for all views, on phones and wide screens
- [x] Browser test in `tests/browser/skin.spec.ts`, contrast in `tests/check.ts`
- [x] Both changelogs, `README.md`

## Status log

- 2026-12-31: Phase created, built and checked.

## Open items

- None.
