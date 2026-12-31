# Plan

## Goal

A party game about lying for four to eight friends who talk to each other anyway. It is set in the allotments of Parzelle 17. The first question is whether a real round is fun, everything else comes after that.

## Decisions

- **Nobody drops out:** the first vote only bans for one night, so that nobody has to watch for long.
- **Statements at the same time:** a mole has to lie without knowing who will contradict it. That gives everyone something to talk about.
- **Rounds only in memory:** no database and hardly any personal data. The price is that an update ends all rounds. Every merge to `main` is published anyway, so that the game and its page on the website are always up to date.
- **Name:** *Der Igel war’s* and *Blame the Hedgehog* since 2026-12-31. The first name, *Maulwurf* and *Mole*, was already taken by similar party games. The hedgehog is the excuse everybody uses. The repository is still called `maulwurf`.
- **A lie is no proof:** the gnome thief is innocent and has something to hide. Otherwise whoever was caught lying would almost certainly be a mole.
- **Own server only:** GitHub Pages cannot run the game server.

## Phase index

One file per phase, created with the skill `new-phase`. Small changes need none.

| No. | File | Goal | Status |
|---|---|---|---|
| 001 | [phase-001-moonlit-look.md](phase-001-moonlit-look.md) | New look for the start screen, “What’s new?” and the round | done |
| 002 | [phase-002-gnome-thief.md](phase-002-gnome-thief.md) | An innocent role with a reason to lie, and a choice of roles | done |
| 003 | [phase-003-beekeeper.md](phase-003-beekeeper.md) | A role with facts for everyone, and drawing roles by lot | done |
| 004 | [phase-004-own-garden.md](phase-004-own-garden.md) | Players design the picture of their garden | done |
| 005 | [phase-005-notice-board.md](phase-005-notice-board.md) | A second look to choose from | done |
| 006 | [phase-006-underground.md](phase-006-underground.md) | A third look, a cut through the soil | done |
