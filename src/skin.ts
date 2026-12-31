/* The look of the game: everyone chooses it for their own device. What a skin changes is in its style sheet,
   under data-skin. The moonlight needs none, because src/style.css is the moonlight. */
import {
  changelogScene,
  cutOpen,
  molehillScene,
  signScene,
  startScene,
  tunnelScene,
} from './art.ts';
import { load, save } from './store.ts';
import { $ } from './view.ts';

/* The drawings on the start screen and above "What's new?", and the colour of the browser around the page */
const SKINS = {
  moonlight: { scene: startScene, news: changelogScene, around: '#101c4a' },
  noticeboard: { scene: signScene, news: '', around: '#2f6450' },
  underground: { scene: tunnelScene, news: molehillScene, around: '#4a2915' },
};
export type Skin = keyof typeof SKINS;
const isSkin = (x: unknown): x is Skin => typeof x === 'string' && Object.hasOwn(SKINS, x);

const buttons = () => $('skins').querySelectorAll<HTMLElement>('[data-use]');

function useSkin(skin: Skin) {
  document.documentElement.dataset.skin = skin;
  /* Before a round draws any gardens */
  cutOpen(skin === 'underground');
  $('hero').innerHTML = SKINS[skin].scene;
  $('changelog-scene').innerHTML = SKINS[skin].news;
  const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
  if (meta) meta.content = SKINS[skin].around;
  for (const button of buttons()) button.ariaPressed = String(button.dataset.use === skin);
}

export function prepareSkin() {
  for (const button of buttons())
    button.onclick = () => {
      const { use } = button.dataset;
      if (!isSkin(use)) return;
      save('skin', use);
      useSkin(use);
    };
  const known = load('skin');
  useSkin(isSkin(known) ? known : 'moonlight');
}
