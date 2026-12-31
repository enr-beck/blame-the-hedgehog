# Phase 001 – Moonlit look

## Scope

The prototype looked plain, and day and night hardly differed. Enrico chose “Mondnacht” from [three drafts](https://claude.ai/artifact/1FBj3qGEyKFwre6DXev5bG).

- **Game:** start screen, “What’s new?”, all screens of the round, the roles and the app icon.
- **Website:** the game's presentation in softcapgames-website follows the new look.

Out of scope: the other two drafts, which are in the backlog as skins.

## Decisions

- **Day and night:** both are the same variables in `src/style.css`. Drawings use them too, so there is only one drawing of each garden.
- **Paper stays light:** sheets look the same day and night, so that texts are always dark on light.
- **The clock is the moon or the sun:** the phase and the time left can be seen in one place.
- **Pictures say no more than the text:** the server decides what a device knows, drawings must not hint at anything else.

## Work packages

- [x] Drawings in `src/art.ts`, colours and layout in `src/style.css`
- [x] App icon and manifests
- [x] Both changelogs
- [x] Texts and pictures for the website in `scripts/website.ts`
- [ ] Website: tile and page, can only go live after the game is published

## Status log

- 2026-12-31: Phase created, look built into the game, all checks and browser tests pass.
- 2026-12-31: The game brings its page for the website, checked with a local build of the website.

## Open items

- None.
