# Phase 003 – Beekeeper and roles by lot

## Scope

More optional roles make rounds more varied, but too many displace the gardeners, whose statements bring most contradictions.

- **Beekeeper:** puts up a hive every night, and it stays. Everyone learns how many people came to each hive.
- **Drawing by lot:** at most 2 special roles with four people, 3 from five, 4 from seven. If more are chosen, they are drawn.

Out of scope: vole and sleepwalker, both in the backlog until after a real round.

## Decisions

- **The hives stay:** a single count per night was too rare to help, above all with eight people.
- **Only a number, for everyone:** it is certain, so statements can be measured against it, but it names nobody.
- **The beekeeper goes unseen:** otherwise she would be counted herself, and heard by gardeners.
- **Thief and beekeeper are certain if there is room:** everyone notices them anyway. The warden and a second neighbour stay uncertain.

## Work packages

- [x] Rules in `server/game.ts`, bots in `server/bots.ts`, checked in `tests/game.ts`
- [x] View, drawings, texts in all files of `src/lang/`
- [x] Browser test in `tests/browser/`
- [x] Both changelogs, texts for the website, `README.md`

## Status log

- 2026-12-31: Phase created, built and checked.

## Open items

- For bots the beekeeper hardly changes who wins. Whether people make more of the numbers, only real rounds show. The same goes for the thief with seven or eight people, where the colony of bots wins 30 to 45 %.
