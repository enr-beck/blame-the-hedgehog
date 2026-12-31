# Phase 002 – Gnome thief and choice of roles

## Scope

Only moles had a reason to lie, so whoever was caught lying almost certainly was one. Enrico also wanted to switch roles on and off one by one before a round.

- **Gnome thief:** belongs to the colony, steals a garden gnome at night and wins as well if never banned.
- **Choice of roles:** the host switches neighbour, warden and thief in the lobby, everyone sees it.

Out of scope: night events, awards at the end, a new balance for small groups. These wait for real rounds.

## Decisions

- **Banned instead of revealed:** only a ban takes the extra win away. Owning up is allowed, but then a ban is likely, and a mole can claim the same.
- **The thief learns nothing but who lies:** they know they were at a plot, so they notice false statements, but cannot say so without giving themselves away.
- **Chosen means certain for the thief:** everyone sees the thefts anyway. The warden and a second neighbour stay uncertain.
- **The thief needs the neighbour:** without her, bots of the colony only won 11 to 28 % of the games with the thief alone.
- **Off at first:** the first round stays easy to understand, and the balance can be compared.

## Work packages

- [x] Rules in `server/game.ts`, bots in `server/bots.ts`, checked in `tests/game.ts`
- [x] View, drawings, texts in all files of `src/lang/`
- [x] Browser test in `tests/browser/`
- [x] Both changelogs
- [x] Texts for the website
- [x] `README.md` still right

## Status log

- 2026-12-31: Phase created, built and checked.

## Open items

- Real rounds with the thief: is the colony strong enough with seven or eight people? In the simulation it wins about 40 %.
