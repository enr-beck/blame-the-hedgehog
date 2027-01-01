# Blame the Hedgehog

[![CI](https://github.com/enr-beck/blame-the-hedgehog/actions/workflows/ci.yml/badge.svg)](https://github.com/enr-beck/blame-the-hedgehog/actions/workflows/ci.yml)

A party game about lying, for four to eight people, each on their own device. At night, one of you digs up the allotments. At the club meeting, nobody did it. Similar to Werewolf, but nobody drops out and the server is the narrator. The German title is *Der Igel war’s*.

You need to talk to each other, a voice chat is enough. This is a prototype to find out whether it is fun.

It is available in English and German and starts in the preferred language of your browser. Everyone chooses between three looks for their own device: moonlight, notice board and underground. It can be installed as an app, but playing needs a connection to the game server.

## Rules

| Role                                         | At night                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------- |
| Mole (two of them with seven people or more) | Wrecks a plot, and smells one other person there                              |
| Neighbour at the window (one or two)         | Watches a plot and recognises one person there. Nobody sees the neighbour     |
| Warden (one or none)                         | Guards a plot so that nobody can dig there, never the same one twice in a row |
| Beekeeper (one or none)                      | Puts up a hive at a plot, and it stays there. Nobody sees the beekeeper       |
| Gnome thief (one or none)                    | Steals the garden gnome of a plot. Belongs to the colony                      |
| Gardener (everyone else)                     | Waters a plot and hears whether somebody else is there                        |

- Whoever opens the round chooses how many play, from four to eight. Computer players take the places that are still free at the start.
- The game can only start once everyone else has confirmed that they are ready. Whoever does not react can be removed from the round.
- They also choose the special roles: neighbour, warden, gnome thief and beekeeper, at first only the first two. The thief needs the neighbour, otherwise nobody could recognise them.
- Nobody knows which of the chosen roles are in the game, except that there is always a neighbour. There is room for 2 special roles, 3 with five people or more and 4 with seven or more. Thief and beekeeper are there if there is room for all chosen ones, otherwise they are drawn. Otherwise it would be enough to count who claims to have which one.
- Every night a hedgehog rustles at a random plot. Gardeners take it for a person, so hearing somebody is no proof.
- In the morning everyone learns which plot was wrecked, or whether the warden chased a mole away.
- Then everyone states what they did and noticed, or makes something up. All statements are revealed at the same time, so a mole has to lie without knowing who will contradict it.
- At the meeting you compare them, talk and vote. Whoever gets more votes than anyone else, and more than "nobody", is banned for one night. This does not reveal the role. The second time they lose their plot, and the role is revealed.
- If that hits an innocent, the garden counts as wrecked. They keep playing. A mole without a plot can still talk and wander about, but no longer dig or vote.
- In the morning everyone learns whose gnome is missing. Every garden has one, and the warden also protects it. The thief wins as well if the colony wins, the thief was never banned and has 2 gnomes, or 3 with seven people or more. So an innocent has a reason to lie, too.
- In the morning everyone learns how many people came to each plot with a hive. Neighbour, beekeeper and hedgehog do not count.
- Two moles only dig together: while one is banned, the other one waits.
- Whoever loses their connection is replaced by a computer player after 20 seconds, until they are back.
- The moles win with 3 wrecked gardens, or 4 with seven people or more. The colony wins once all moles have lost their plots, or after night 8.

`npm run simulate` lets bots play thousands of games. With the roles chosen at first, the colony wins roughly 55 to 80 % of them, with the thief 30 to 65 %. The beekeeper hardly changes that for bots. Fewer roles help the moles. Bots look for contradictions in the statements, but on purpose not perfectly (`DOUBT` in `server/bots.ts`). Only real rounds show the true balance.

## Development

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

To try it alone, open a round and start it. Computer players take the free places.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the page and the game server. With `npm run dev -- --host`, phones in the same network can join |
| `npm run build` | Builds the page into `dist` and the game server into `dist-server` |
| `npm run lint` | Checks the code with ESLint |
| `npm run typecheck` | Checks the types, also of the tests and of the service worker |
| `npm test` | Checks the rules, the secrets, the game server, both changelogs, and names that have to match in several files |
| `npm run simulate` | Lets bots play thousands of games and shows how often the colony wins. With `-- --save`, the lobby takes its difficulty from the results |
| `npm run test:browser` | Builds the game and plays a whole round with four browsers and a bot, on desktop and phone size (once before: `npx playwright install chromium`) |
| `npm run test:deploy` | Checks publishing on the server, also with Caddy if `CADDY` is the path to it. Needs Linux |
| `npm run website` | Puts the texts and pictures for softcapgames.com into the build. Run `npm run build` before |
| `npm run icons` | Draws the app icons again from `scripts/icon.svg` |
| `npm run format` | Formats the code |

Every push is checked, and every merge to `main` is published, see [Publishing](#publishing). Every pull request is also checked for whether the texts for the website were thought of. The page of the run on GitHub shows the results of the browser tests, with the errors of failed ones, and what was published. The conventions for branches, names and the changelog are in [CLAUDE.md](CLAUDE.md).

| File | Content |
|---|---|
| `src/index.html`, `src/style.css` | The page and the moonlit look, with all colours for day and night |
| `src/skin.ts` | The choice of the look |
| `src/noticeboard.css`, `src/underground.css` | The notice board and the underground look, which lie on top of `src/style.css` |
| `src/main.ts` | Start screen and entry point |
| `src/game.ts`, `src/art.ts` | The round on the page, and all drawings |
| `src/garden.ts` | What players can choose for their garden |
| `src/rules.ts` | “How to play”, on the start screen, in the lobby and during the round |
| `src/messages.ts`, `src/connection.ts` | What the devices and the server tell each other, and the connection, which comes back by itself |
| `src/sure.ts` | For values that have to be there |
| `server/game.ts` | All rules, and in `view` what each player may see |
| `server/bots.ts` | Computer players |
| `server/rooms.ts`, `server/main.ts` | Rooms, and the server itself |
| `src/lang/`, `src/i18n.ts` | All texts, one file per language, and the choice of language |
| `src/sounds.ts` | Sound and vibration when a new part of the round begins |
| `src/difficulty.ts`, `src/chances.ts` | How hard the chosen roles are for the colony. The numbers are generated by `npm run simulate -- --save` |
| `src/store.ts` | What the browser remembers |
| `src/changelog.ts`, `src/whats-new.ts` | Reads the changelog, and shows it under “What’s new?” |
| `src/pwa.ts`, `src/service-worker.ts` | Installable app, offline copy and notice about new versions |
| `src/address.ts` | Address of the game, imprint and privacy notice |
| `public/softcap-splash.js` | The intro of Soft Cap Games, an unchanged copy from [soft-cap-brand](https://github.com/enr-beck/soft-cap-brand) |
| `scripts/website.ts`, `scripts/website-texts.ts` | What [softcapgames.com](https://github.com/enr-beck/softcapgames-website) says about the game. The website fetches it from the published game, right after publishing and every night |
| `scripts/website-reminder.ts` | Reminds of these texts when a pull request adds something to the changelog |
| `deploy/` | Setup of the server, and publishing there |
| `planning/` | Goal and phases, draft for the privacy notice, backlog, known problems of the environment |

**Adding a language:** copy `src/lang/en.ts`, translate it, add a manifest in `public`, and add the language in `src/lang/index.ts`. The type check and `npm test` report anything missing. “What’s new?” then shows the English changelog.

**TypeScript twice:** `tsc` is TypeScript 7 (`@typescript/native`). ESLint cannot use it yet, so the package `typescript` is version 6. Once typescript-eslint supports version 7, one of them is enough.

## Publishing

The game needs its own server, GitHub Pages cannot run it. The game server keeps rounds only in memory and writes no log, so **every update ends all rounds that are being played**. Every merge to `main` is published once the checks pass, except when only Markdown files other than the changelogs change. By hand: Actions → CI → Run workflow, on `main`.

The game then runs at <https://blame-the-hedgehog.softcapgames.com/>, behind the Caddy of [quadrant-reign](https://github.com/enr-beck/quadrant-reign). Setting it up, once:

1. **DNS:** `blame-the-hedgehog.softcapgames.com` gets an A record with the address of the server.
2. **Server:** the key belongs only to GitHub Actions and may only publish this game.

   ```bash
   ssh-keygen -t ed25519 -N "" -C blame-the-hedgehog-deploy -f deploy_key
   scp deploy/setup.sh root@<server>:/root/blame-the-hedgehog-setup.sh
   scp deploy_key.pub root@<server>:/root/blame-the-hedgehog_deploy_key.pub
   ssh root@<server> bash /root/blame-the-hedgehog-setup.sh /root/blame-the-hedgehog_deploy_key.pub
   ```

3. **GitHub**, under Settings → Secrets and variables → Actions:

   | Name | Kind | Content |
   |---|---|---|
   | `GAME_HOST` | variable | address of the server |
   | `GAME_SSH_KEY` | secret | content of `deploy_key`, delete the file afterwards |
   | `GAME_KNOWN_HOSTS` | secret | output of `ssh-keyscan -t ed25519 <server>`; compare the fingerprint with the known one first |
   | `WEBSITE_TOKEN` | secret | starts the update of softcapgames.com right after publishing, see [there](https://github.com/enr-beck/softcapgames-website#pages-of-the-games). Without it, the website fetches the page about the game at night |

4. **Privacy:** the notice on the website has to cover the game before anyone else plays it. The draft is in [planning/privacy.md](planning/privacy.md).
5. Actions → CI → Run workflow, on `main`.

On the server, the game server is the service `blame-the-hedgehog-rooms` on port 18432, which only Caddy can reach. If the port is taken, the setup says so and takes another one with `ROOM_PORT=<port> bash /root/blame-the-hedgehog-setup.sh …`. `systemctl status blame-the-hedgehog-rooms` shows whether it is running. Before the first deployment it cannot start yet.

After a change to `deploy/setup.sh`, copy it to the server and run it there again with the same public key.
