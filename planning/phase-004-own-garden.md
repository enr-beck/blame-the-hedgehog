# Phase 004 – Own garden

## Scope

The pictures of the gardens depended on the place in the round. Now everyone designs their own, from a kit of colour, house, fence, bed and extra.

- **Lobby:** a tap on the own garden opens the kit, from below on phones and in the right column on wide screens. The others see every change at once.
- **Round:** the garden is shown wherever the plot is, also in the news and next to the statements.

Out of scope: placing things freely, which gets too busy in the small pictures, and designing on the start screen, where nobody knows yet which colours are taken.

Drafts of all variants: <https://claude.ai/artifact/862Qqx3soQEFcPqvUDoxc4>.

## Decisions

- **Every colour only once per round:** gardens stay distinguishable even if everything else is the same. Whoever comes first keeps the colour, and the others get a free one for this round only.
- **Gnome and molehills cannot be chosen:** they mean something in the game. Their place always stays free.
- **Contrast:** extras use colours that stand out from all four fences by day and by night (`EXTRAS` in `src/art.ts`). For that, the hedge is dark and the lattice dark brown.
- **Computer players** get a random garden with the colours that are left.

## Work packages

- [x] Kit in `src/garden.ts`, colours in `server/game.ts`, checked in `tests/game.ts`
- [x] Drawings, designer in the lobby, texts in all files of `src/lang/`
- [x] Browser test in `tests/browser/garden.spec.ts`
- [x] Both changelogs, pictures for the website, `README.md`, draft for the privacy notice

## Status log

- 2026-12-31: Phase created, built and checked.

## Open items

- The privacy notice on the website does not mention the garden yet. The draft is in [privacy.md](privacy.md).
