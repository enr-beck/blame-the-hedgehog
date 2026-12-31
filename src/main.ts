/* The start screen and the entry point. The round itself is in src/game.ts. */
import { startScene } from './art.ts';
import { enter, lastSeat, prepareGame, tabSeat } from './game.ts';
import { chosenLanguage, fillLanguageMenu, language, texts, useLanguage } from './i18n.ts';
import { cleanName, NAME_LENGTH } from './messages.ts';
import { startServiceWorker, version } from './pwa.ts';
import { prepareSound } from './sounds.ts';
import { load, save } from './store.ts';
import { $, show } from './view.ts';
import { drawUnread } from './whats-new.ts';

const name = $('name', HTMLInputElement);
const code = $('code', HTMLInputElement);

function say(notice: string) {
  $('notice').textContent = notice;
  $('notice').hidden = !notice;
}

function drawStart() {
  $('language', HTMLSelectElement).value = language;
  $('version').textContent = version && texts.start.version(version.slice(0, 4));
  /* The texts are our own, so they may contain HTML */
  $('rules').innerHTML = texts.rules.map((x) => `<li>${x}</li>`).join('');
  const invited = /^#([A-Za-z]{4})$/.exec(location.hash)?.[1]?.toUpperCase() ?? '';
  if (invited) code.value = invited;
  /* Whoever was invited joins first of all */
  const [first, second] = invited ? ['joining', 'creating'] : ['creating', 'joining'];
  $('or').before($(first));
  $('or').after($(second));
  $('join').classList.toggle('go', !!invited);
  $('create').classList.toggle('go', !invited);
  const seat = lastSeat();
  $('rejoin').hidden = !seat || (!!invited && invited !== seat.code);
  if (seat) $('rejoin').textContent = texts.rejoin(seat.code, seat.name);
  drawUnread();
}

function home(notice: string) {
  drawStart();
  say(notice);
  show('start');
}

const newKey = () =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');

function begin(join: boolean) {
  const clean = cleanName(name.value);
  const wanted = code.value.trim().toUpperCase();
  if (!clean) {
    say(texts.needName);
    name.focus();
  } else if (join && !/^[A-Z]{4}$/.test(wanted)) {
    say(texts.needCode);
    code.focus();
  } else {
    say('');
    save('name', clean);
    enter({ ...(join && { code: wanted }), key: newKey(), name: clean });
  }
}

fillLanguageMenu($('language', HTMLSelectElement), () => {
  say('');
  drawStart();
});
prepareGame(home);
prepareSound();
$('hero').innerHTML = startScene;
name.maxLength = NAME_LENGTH;
const known = load('name');
if (typeof known === 'string') name.value = known;
$('create').onclick = () => begin(false);
$('join').onclick = () => begin(true);
$('rejoin').onclick = () => {
  const seat = lastSeat();
  if (seat) enter(seat);
};
name.onkeydown = code.onkeydown = (e) => {
  if (e.key === 'Enter') begin(e.target === code || !!code.value);
};
addEventListener('hashchange', drawStart);

useLanguage(chosenLanguage());
drawStart();
startServiceWorker();
/* A reload in the middle of a round */
const seat = tabSeat();
if (seat) enter(seat);
