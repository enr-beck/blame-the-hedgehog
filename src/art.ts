/* All drawings. The light comes from the upper left. Colours that change between day and night
   are variables from src/style.css. */
import { type Colour, type Garden, type Part, PARTS, PLAIN } from './garden.ts';
import type { News, PlayerView, Role } from './messages.ts';
import { sure } from './sure.ts';

const times = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('');
const svg = (width: number, height: number, content: string, more = '') =>
  `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true" ${more}>${content}</svg>`;
const at = (x: number, y: number, scale: number, content: string) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${content}</g>`;

/* ---------- The colony ---------- */

/* Wall, wall in the shade, roof */
type Paint = readonly [string, string, string];
const PAINT: Record<Colour, Paint> = {
  red: ['#d9604a', '#b34a37', '#98382a'],
  blue: ['#4f8c9e', '#3e7282', '#2f5968'],
  yellow: ['#eaa935', '#cc8c1f', '#a8700f'],
  purple: ['#8a77b5', '#6f5e9a', '#574882'],
  green: ['#64994d', '#4f823b', '#3c6a2d'],
  pink: ['#e2839d', '#c86783', '#a74c68'],
  brown: ['#9a7a5f', '#7f6149', '#5e4634'],
  white: ['#efe4c9', '#d3c4a0', '#a08c62'],
};

/* The origin of a house is its lower left corner, that of a molehill the middle of its foot */
const walls = ([wall, shade]: Paint) =>
  `<path d="M0-32h50V2H0z" fill="${wall}"/><path d="M34-32h16V2H34z" fill="${shade}"/>`;
const windowAndDoor = ([, , roof]: Paint) =>
  `<path d="M6-24h17v14H6z" fill="var(--window)"/><path d="M14.500-24v14M6-17h17" stroke="#fffdf4" stroke-width="2"/>` +
  `<path d="M29-22h13V2H29z" fill="${roof}"/><circle cx="39" cy="-9" r="1.300" fill="#ffd75e"/>`;
const HOUSES: Record<Garden['house'], (paint: Paint) => string> = {
  cabin: (paint) =>
    `<path d="M-6 2h64l8 5H-2z" opacity=".18"/>${walls(paint)}` +
    `<path d="M-6-30L22-54h10L58-30z" fill="${paint[2]}"/><path d="M-6-30L22-54h5L4-30z" fill="#fff" opacity=".22"/><path d="M38-54h6v13h-6z" fill="${paint[2]}"/>` +
    windowAndDoor(paint),
  leanTo: (paint) =>
    `<path d="M-6 2h64l8 5H-2z" opacity=".18"/>${walls(paint)}` +
    `<path d="M0-31v-3l50-16v19z" fill="${paint[0]}"/><path d="M34-31v-14l16-5v19z" fill="${paint[1]}"/>` +
    `<path d="M-7-30v-7L57-58v8z" fill="${paint[2]}"/><path d="M-7-34v-3L57-58v3z" fill="#fff" opacity=".25"/>` +
    windowAndDoor(paint),
  wagon: (paint) =>
    `<path d="M-6 4h64l8 5H-2z" opacity=".18"/>` +
    at(
      0,
      -5,
      1,
      `${walls(paint)}<path d="M36-52h5v14h-5z" fill="#4a4358"/><path d="M-6-30Q-2-50 25-50T56-30z" fill="${paint[2]}"/>` +
        `<path d="M-6-30Q-2-50 25-50 6-46 3-30z" fill="#fff" opacity=".22"/>${windowAndDoor(paint)}`,
    ) +
    `<circle cx="11" r="7" fill="#3b2844"/><circle cx="11" r="2.600" fill="#cfc8d8"/><circle cx="39" r="7" fill="#3b2844"/><circle cx="39" r="2.600" fill="#cfc8d8"/>`,
  aFrame: ([wall, shade, roof]) =>
    `<path d="M-8 2h66l8 5H-2z" opacity=".18"/><path d="M2 2l23-48L48 2z" fill="${wall}"/><path d="M25-46L48 2H36z" fill="${shade}"/>` +
    `<path d="M-9 2l30-64h8L59 2H46L25-43 4 2z" fill="${roof}"/><path d="M-9 2l30-64h4L-3 2z" fill="#fff" opacity=".22"/>` +
    `<circle cx="25" cy="-25" r="6" fill="var(--window)"/><path d="M25-31v12M19-25h12" stroke="#fffdf4" stroke-width="1.800"/>` +
    `<path d="M18-14h14V2H18z" fill="${roof}"/><circle cx="29" cy="-6" r="1.300" fill="#ffd75e"/>`,
};
const house = ({ house: shape, colour }: Pick<Garden, 'house' | 'colour'>) =>
  HOUSES[shape](PAINT[colour]);
/* The colony in the scenes that belong to nobody */
const hut = (index: number) =>
  house({ house: 'cabin', colour: sure(PARTS.colour[index % PARTS.colour.length]) });
const hill =
  `<path d="M-24 0Q-14-24 0-24T24 0z" fill="#8a5732"/><path d="M0-24Q14-24 24 0H8Q8-14 0-24z" fill="#643c20"/>` +
  `<ellipse cy="-21" rx="10" ry="4" fill="#3b2212"/>`;

const CROPS: Record<Garden['bed'], string> = {
  cabbages: `<circle r="6.500" fill="#5f9a3c"/><circle cx="-1" cy="-1" r="4.500" fill="#94c95c"/><circle cx="-1.500" cy="-1.500" r="2" fill="#d4ea9c"/>`,
  carrots: `<path d="M0 0l-5-9m5 9v-11m0 11l5-9" stroke="#5aa03e" stroke-width="2.500" stroke-linecap="round"/><path d="M-4-1h8L0 7z" fill="#f58a34"/>`,
  sunflowers: `<path d="M0 6V-5" stroke="#5aa03e" stroke-width="2.500"/><circle cy="-7" r="6" fill="#ffcf45"/><circle cy="-7" r="2.700" fill="#6d4423"/>`,
  tomatoes: `<path d="M0 7v-20" stroke="#d3b083" stroke-width="2"/><circle cy="-3" r="6" fill="#4f8a38"/><circle cx="-3" cy="-6" r="3.200" fill="#e2432f"/><circle cx="3.500" cy="-2" r="3.200" fill="#e2432f"/><circle cx="-2" cy="2" r="3" fill="#c93424"/>`,
  pumpkins: `<ellipse cy="1" rx="8" ry="6" fill="#f08a24"/><ellipse cy="1" rx="3.400" ry="6" fill="#ffab45"/><path d="M0-5q0-3 3-4" stroke="#4f8a38" stroke-width="2.500" fill="none"/>`,
  tulips: `<path d="M0 7V-3" stroke="#5aa03e" stroke-width="2.500"/><path d="M-5-12l2.500 3L0-13l2.500 4L5-12q2 11-5 11t-5-11z" fill="#ef5f8f"/>`,
};
function bed(plants: Garden['bed'], state: PlayerView['plot']) {
  const crop = CROPS[plants];
  const content = {
    fine:
      `<path d="M2 12h74M-1 29h80" stroke="#643c20" stroke-width="5"/>` +
      times(4, (i) => at(12 + i * 18, 11, 1, crop)) +
      times(4, (i) => at(10 + i * 20, 29, 1, crop)),
    ruined: at(18, 22, 0.75, hill) + at(56, 18, 0.8, hill) + at(38, 38, 0.95, hill),
    /* Boarded up */
    vacated: `<path d="M6 4l68 30M72 4L4 34" stroke="#d3b083" stroke-width="6" stroke-linecap="round"/>`,
  }[state];
  return `<path d="M4 0h70l8 38H-4z" fill="#7d4d2c"/><path d="M-4 38h86v4H-4z" fill="#5a341b"/>${content}`;
}
/* All of them cover the same height, so that everything else looks right in front of each */
const FENCES: Record<Garden['fence'], (width: number, y: number) => string> = {
  pickets: (width, y) =>
    `<path d="M0 ${y}h${width}M0 ${y + 9}h${width}" stroke="var(--fence)" stroke-width="3"/>` +
    `<path d="${times(Math.ceil(width / 15), (i) => `M${5 + i * 15} ${y + 15}v-20l3-4 3 4v20z`)}" fill="var(--fence)"/>`,
  lattice: (width, y) =>
    `<path d="${times(Math.ceil(width / 12) + 2, (i) => `M${i * 12 - 12} ${y + 15}l20-22m-20 0l20 22`)}" stroke="var(--lattice)" stroke-width="3" stroke-linecap="round"/>`,
  hedge: (width, y) =>
    `<g fill="var(--hedge)"><path d="M0 ${y}h${width}v16H0z"/>${times(Math.ceil(width / 14) + 1, (i) => `<circle cx="${i * 14}" cy="${y - 1 + (i % 2) * 2}" r="9"/>`)}</g>` +
    `<g fill="var(--hedge-light)">${times(Math.ceil(width / 17), (i) => `<circle cx="${6 + i * 17}" cy="${y + (i % 3) * 4}" r="2.400"/>`)}</g>`,
  wall: (width, y) =>
    `<path d="M0 ${y - 3}h${width}v19H0z" fill="var(--stone-shade)"/><g fill="var(--stone)">${times(
      3,
      (row) =>
        times(
          Math.ceil(width / 17) + 1,
          (i) =>
            `<rect x="${i * 17 - (row % 2) * 8}" y="${y - 2 + row * 6}" width="15" height="4.600" rx="2"/>`,
        ),
    )}</g>`,
};
const fence = FENCES.pickets;

/* Behind the bed, or underground behind the crops, the origin is between the feet. All colours have to stand out from every fence, by day and
   by night: no white because of the pickets, no dark green because of the hedge, no blue and no dark brown. */
const EXTRAS: Record<Garden['extra'], string> = {
  none: '',
  tree:
    `<path d="M-3 0l1-18h5l1 18z" fill="#a86f3f"/><circle cx="-9" cy="-22" r="10" fill="#5f9a3c"/><circle cx="9" cy="-22" r="10" fill="#4c8a34"/><circle cy="-31" r="12" fill="#86c440"/><circle cx="-4" cy="-34" r="5" fill="#b5e070"/>` +
    `<g fill="#e2331f"><circle cx="-9" cy="-20" r="2.800"/><circle cx="4" cy="-26" r="2.800"/><circle cx="11" cy="-20" r="2.800"/><circle cx="-2" cy="-38" r="2.800"/><circle cx="-1" cy="-18" r="2.800"/></g>`,
  scarecrow:
    `<path d="M0 0v-34M-17-23h34" stroke="#c98f5a" stroke-width="3" stroke-linecap="round"/><path d="M-14-27h28v7H8V-6H-8v-14h-6z" fill="#f2553a"/><path d="M2-27h12v7H8V-6H2z" fill="#cf3f28"/><path d="M-6-13h5v5h-5z" fill="#ffb929"/>` +
    `<path d="M-17-23l-4 4m4-4h-5M17-23l4 4m-4-4h5" stroke="#ffb929" stroke-width="2"/><circle cy="-32" r="6" fill="#f3dfa8"/><path d="M-3-33h2m2 0h2" stroke="#2b1a30" stroke-width="2"/><path d="M-10-36h20l-4-3-2-7h-8l-2 7z" fill="#d99a2b"/>`,
  pinwheel:
    `<path d="M0 0v-30" stroke="#c98f5a" stroke-width="3"/>` +
    at(
      0,
      -30,
      1.15,
      `<path d="M0 0v-14q9 2 9 10z" fill="#f2553a"/><path d="M0 0h14q-2 9-10 9zM0 0h-14q2-9 10-9z" fill="#ffb929"/><path d="M0 0v14q-9-2-9-10z" fill="#ef5f8f"/><circle r="2.400" fill="#6d4423"/>`,
    ),
  washing:
    `<path d="M-32 0v-31M32 0v-31" stroke="#c98f5a" stroke-width="3"/><path d="M-32-29q32 6 64 0" stroke="#c98f5a" stroke-width="1.500" fill="none"/>` +
    `<path d="M-25-28l-3 5 4 2v10h11v-10l4-2-3-5z" fill="#ef5f8f"/><path d="M-5-26H8v17H4l-2-9-2 9h-5z" fill="#ffb929"/><path d="M14-26l11-1v15H14z" fill="#f2553a"/><path d="M14-23l11-1v3l-11 1zm0 6l11-1v3l-11 1z" fill="#fffdf4"/>`,
  parasol: `<path d="M0 0v-32" stroke="#c98f5a" stroke-width="3"/><path d="M-24-22q4-20 24-20t24 20z" fill="#f2553a"/><path d="M-9-22q-1-14 9-20 10 6 9 20z" fill="#ffb929"/><circle cy="-43" r="2.200" fill="#c98f5a"/>`,
};

/* Scattered, but always the same */
const scatter = (i: number, factor: number) =>
  Math.abs(Math.sin((i + 1) * factor) * 43758.5453) % 1;
const stars = (n: number, width: number, height: number, seed = 0) =>
  `<g class="stars" fill="#fff6d8">${times(
    n,
    (i) =>
      `<circle cx="${Math.round(scatter(i + seed, 12.9898) * width)}" cy="${Math.round(scatter(i + seed, 78.233) * height)}" r="${i % 4 ? 1 : 1.8}" opacity="${i % 3 ? 0.6 : 0.95}"/>`,
  )}</g>`;
const cloud = (x: number, y: number) =>
  `<path class="clouds" d="M${x} ${y}q6-10 15-4 10-5 14 4z" fill="#fff"/>`;
const meadow = (width: number) =>
  `<path d="M0 54h${width}v64H0z" fill="var(--grass)"/><path d="M0 54h${width}v6H0z" fill="var(--grass-shade)"/>`;

/* The origin is between its feet */
const gnome =
  `<ellipse cy="1" rx="12" ry="3" opacity=".2"/><path d="M-9 0q-2-20 9-20T9 0z" fill="#4f8c9e"/><path d="M0-20q11 0 9 20H2q3-10-2-20z" fill="#3e7282"/>` +
  `<circle cy="-22" r="7" fill="#f3c7a2"/><path d="M-8-22q0 15 8 17 8-2 8-17-8 6-16 0z" fill="#fffdf4"/><circle cy="-21" r="2.200" fill="#e8956f"/>` +
  `<path d="M-9-24Q-5-34 1-44 6-34 9-24q-9-4-18 0z" fill="#d9604a"/><path d="M1-44Q6-34 9-24q-3-2-6-2 1-9-2-18z" fill="#b34a37"/>`;

/* ---------- Underground: the same gardens, but cut open so that the soil below them is seen ---------- */

let isCutOpen = false;
/* From now on, all gardens are drawn like that. Only the skin decides it, see src/skin.ts. */
export const cutOpen = (on: boolean) => {
  isCutOpen = on;
};

const roots =
  '<path d="M0 0v15m0-9l-6 8m6-5l6 7" stroke="#e2c9a0" stroke-width="2.200" stroke-linecap="round" fill="none"/>';
/* What grows on the ground, and what is below it. The origin is where it comes out of the soil. */
const CUT_CROPS: Record<Garden['bed'], string> = {
  cabbages: `${at(0, 7, 1, roots)}<path d="M-9 0q-1-13 9-13T9 0z" fill="#4f8a38"/><path d="M-5 0q0-9 5-9t4 9z" fill="#a9d86e"/>`,
  carrots: `<path d="M0 0l-7-12M0 0v-16M0 0l7-12" stroke="#3f8d33" stroke-width="3.500" stroke-linecap="round"/><path d="M-6 6H6L0 32z" fill="#f58a34"/><path d="M0 6h6L0 32z" fill="#d96a18"/>`,
  sunflowers: `${at(0, 7, 1, roots)}<path d="M0 0v-15" stroke="#3f8d33" stroke-width="3.500"/><circle cy="-19" r="7" fill="#ffcf45"/><circle cy="-19" r="3" fill="#6d4423"/>`,
  tomatoes: `${at(0, 7, 1, roots)}${at(0, -8, 1.1, CROPS.tomatoes)}`,
  pumpkins: `${at(0, 7, 1, roots)}${at(0, -6, 1.1, CROPS.pumpkins)}`,
  tulips: `<path d="M0 8c-9 8-6 16 0 16s9-8 0-16z" fill="#e8cf9e"/><path d="M0 8c9 8 6 16 0 16 4-5 3-11 0-16z" fill="#c9a56c"/><path d="M-3 24l-2 5m5-5v6m3-6l2 5" stroke="#e2c9a0" stroke-width="1.800" stroke-linecap="round"/>${at(0, -8, 1.1, CROPS.tulips)}`,
};
const stones = (n: number, width: number, top: number, height: number, seed = 0) =>
  times(
    n,
    (i) =>
      `<ellipse cx="${Math.round(scatter(i + seed, 12.9898) * width)}" cy="${Math.round(top + scatter(i + seed, 78.233) * height)}" rx="${4 + (i % 4) * 2}" ry="${3 + (i % 3)}" fill="${i % 2 ? '#8d6a4c' : '#a98a68'}" opacity=".55"/>`,
  );
/* The edge of the grass hangs over the soil */
const turf = (width: number, y: number) =>
  `<path d="M0 ${y}h${width}v9${times(Math.ceil(width / 14), () => 'q-7 6-14 0')}z" fill="var(--grass)"/>`;
const burrow = '#2c1609';
const soil = (width: number, y: number, height: number) =>
  `<path d="M0 ${y}h${width}v${height}H0z" fill="#7b4a2a"/>`;

function drawCutGarden(
  garden: Garden,
  state: PlayerView['plot'],
  { gnome: hasGnome, mole }: Extras,
  viewBox: string,
) {
  const seed = PARTS.colour.indexOf(garden.colour);
  const below = {
    fine: times(4, (i) => at(91 + i * 21, 62, 1, CUT_CROPS[garden.bed])),
    ruined:
      `<path d="M98 142q-10-40 18-78h16q-22 40-8 78z" fill="${burrow}"/>${at(94, 66, 0.8, hill)}${at(150, 66, 0.85, hill)}` +
      `<path d="M110 62h26l-4 10h-18z" fill="${burrow}"/>`,
    vacated: `<path d="M86 56l68 30M152 56L84 86" stroke="#d3b083" stroke-width="6" stroke-linecap="round"/>`,
  }[state];
  return (
    `<svg viewBox="${viewBox}" aria-hidden="true" class="garden">` +
    stars(9, 170, 34, seed * 9) +
    cloud(76 + ((seed * 37) % 60), 16) +
    FENCES[garden.fence](170, 44) +
    soil(170, 62, 80) +
    `<path d="M0 104q40-10 90 0t80-4v42H0z" fill="#643a20"/>${stones(6, 80, 80, 56, seed * 7)}${stones(4, 170, 108, 30, seed * 5)}` +
    turf(170, 58) +
    at(121, 60, 1, EXTRAS[garden.extra]) +
    at(10, 62, 0.98, house(garden)) +
    below +
    (hasGnome ? at(75, 66, 0.8, gnome) : '') +
    (mole
      ? `<path d="M0 142v-22q60 8 104-8 30-12 66 4v26z" fill="${burrow}"/>${at(40, 74, 0.42, body)}`
      : '') +
    '</svg>'
  );
}

/* The gnome is only there if somebody may steal it. The mole is only drawn underground, and only for a mole:
   it is on its way there. */
interface Extras {
  gnome?: boolean;
  mole?: boolean;
}
const wholeGarden = '0 0 170 112';
const wholeCutGarden = '0 0 170 142';
function drawGarden(garden: Garden, state: PlayerView['plot'], hasGnome: boolean, viewBox: string) {
  /* So that the sky is not the same everywhere */
  const seed = PARTS.colour.indexOf(garden.colour);
  return (
    `<svg viewBox="${viewBox}" aria-hidden="true" class="garden">` +
    stars(9, 170, 30, seed * 9) +
    cloud(20 + ((seed * 37) % 90), 16) +
    `<path d="M0 46q40-20 88-6t82-6v30H0z" fill="var(--grass-far)"/>` +
    FENCES[garden.fence](170, 40) +
    meadow(170) +
    `<path class="glow" d="M18 88l-8 24h38L34 88z" fill="#ffd75e" opacity=".22"/>` +
    at(119, 65, 1, EXTRAS[garden.extra]) +
    at(12, 86, 1.02, house(garden)) +
    at(79, 64, 1, bed(garden.bed, state)) +
    (state === 'ruined' ? at(44, 108, 0.6, hill) : '') +
    (hasGnome ? at(75, 107, 0.8, gnome) : '') +
    '</svg>'
  );
}
export const plot = (garden: Garden, state: PlayerView['plot'], extras: Extras = {}) =>
  isCutOpen
    ? drawCutGarden(garden, state, extras, wholeCutGarden)
    : drawGarden(garden, state, !!extras.gnome, wholeGarden);

/* Where to look when choosing one part */
const CLOSE_UP: Record<Part, string> = {
  colour: '-2 22 78 74',
  house: '-2 22 78 74',
  fence: '78 14 92 56',
  bed: '72 52 94 58',
  extra: '78 14 84 60',
};
const CUT_CLOSE_UP: Record<Part, string> = {
  colour: '-2 0 78 74',
  house: '-2 0 78 74',
  fence: '78 18 92 56',
  bed: '78 40 92 56',
  extra: '79 12 84 60',
};
export function closeUp(garden: Garden, part: Part) {
  const shown = part === 'fence' ? { ...garden, extra: 'none' as const } : garden;
  return isCutOpen
    ? drawCutGarden(shown, 'fine', {}, CUT_CLOSE_UP[part])
    : drawGarden(shown, 'fine', false, CLOSE_UP[part]);
}

/* Only the house, to recognise a plot in a list */
export const hutIcon = (garden: Garden) =>
  svg(72, 72, at(9, 64, 0.95, house(garden)), 'class="hut"');

export const pencil = svg(
  20,
  20,
  '<path d="M3 17l1-5L14 2l4 4L8 16z" fill="currentColor"/>',
  'class="icon"',
);
export const dice = svg(
  22,
  22,
  `<rect x="1" y="1" width="20" height="20" rx="5" fill="currentColor"/><path d="M6.500 6.500h.01M15.500 6.500h.01M11 11h.01M6.500 15.500h.01M15.500 15.500h.01" stroke="#fffaf0" stroke-width="3.800" stroke-linecap="round"/>`,
  'class="icon"',
);

/* What happened at night, above the news. The drawing says no more than the text.
   On a phone only the middle is seen, so everything that matters is there. */
export function newsArt(type: News['type'], garden: Garden = PLAIN) {
  if (isCutOpen) return cutNewsArt(type, garden);
  const scene =
    type === 'quiet'
      ? times(11, (i) => at(-10 + i * 82, 88 + (i % 2) * 8, 0.95, hut(i)))
      : at(560, 62, 1.1, EXTRAS[garden.extra]) +
        at(273, 92, 1.25, house(garden)) +
        at(371, 58, 1.3, bed(garden.bed, type === 'dug' ? 'ruined' : 'fine')) +
        (type === 'dug'
          ? at(521, 96, 1, hill) + at(569, 82, 0.7, hill) + at(563, 116, 0.9, hill)
          : at(543, 100, 0.8, hill));
  return svg(
    860,
    118,
    cloud(120, 18) +
      cloud(501, 24) +
      cloud(700, 14) +
      FENCES[garden.fence](860, 42) +
      meadow(860) +
      scene,
    'class="garden wide" preserveAspectRatio="xMidYMax slice"',
  );
}

function cutNewsArt(type: News['type'], garden: Garden) {
  const scene =
    type === 'quiet'
      ? times(11, (i) => at(-10 + i * 82, 72, 0.95, hut(i)))
      : at(560, 68, 1, EXTRAS[garden.extra]) +
        at(273, 70, 1.2, house(garden)) +
        (type === 'dug'
          ? `<path d="M396 118q-6-30 20-48h20q-16 26-8 48z" fill="${burrow}"/>${at(380, 74, 0.95, hill)}${at(452, 74, 1, hill)}${at(506, 74, 0.7, hill)}`
          : times(4, (i) => at(376 + i * 28, 70, 1.1, CUT_CROPS[garden.bed])) +
            at(504, 74, 0.7, hill));
  return svg(
    860,
    118,
    cloud(120, 18) +
      cloud(450, 20) +
      cloud(700, 14) +
      FENCES[garden.fence](860, 52) +
      soil(860, 70, 48) +
      stones(26, 860, 88, 26) +
      turf(868, 66) +
      scene,
    'class="garden wide" preserveAspectRatio="xMidYMax slice"',
  );
}

/* The gardens that count for the moles, as molehills */
export const score = (ruined: number, limit: number) =>
  svg(
    limit * 28,
    24,
    times(limit, (i) =>
      i < ruined
        ? at(14 + i * 28, 23, 0.55, hill)
        : `<path d="M${2 + i * 28} 22q6-12 12-12t12 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3" opacity=".7"/>`,
    ),
    `class="hills" style="width:${limit * 28}px"`,
  );
export const hillIcon = svg(40, 22, at(20, 21, 0.8, hill), 'class="hill"');

/* ---------- People, all of them 200 x 160 and cut off at the bottom ---------- */

const straw =
  `<ellipse cx="100" cy="46" rx="58" ry="13" fill="#d99a2b"/><path d="M42 46a58 13 0 0 0 116 0q-58 14-116 0z" fill="#b57816"/>` +
  `<path d="M68 44q-2-36 32-36t32 36q-32 11-64 0z" fill="#f4c04a"/><path d="M100 8q34 0 32 36-9 4-20 5 6-26-12-41z" fill="#dda02c"/>` +
  `<path d="M68 44q32 11 64 0l-1-11q-31 10-62 0z" fill="#c9503b"/>`;
const eyes =
  `<g class="eyes"><ellipse cx="78" cy="77" rx="9" ry="10" fill="#fffdf4"/><ellipse cx="122" cy="77" rx="9" ry="10" fill="#fffdf4"/>` +
  `<circle cx="81" cy="79" r="4.600" fill="#1c1628"/><circle cx="125" cy="79" r="4.600" fill="#1c1628"/>` +
  `<circle cx="79.500" cy="77" r="1.500" fill="#fff"/><circle cx="123.500" cy="77" r="1.500" fill="#fff"/></g>`;
const body =
  `<path d="M44 170C36 78 60 34 100 34s64 44 56 136z" fill="#463c5a"/><path d="M100 34c40 0 64 44 56 136h-34c16-54 10-114-22-136z" fill="#332b45"/>` +
  `<path d="M50 118c0-42 16-72 40-78" stroke="#7a6d92" stroke-width="4" stroke-linecap="round" fill="none"/>` +
  `<ellipse cx="100" cy="106" rx="37" ry="27" fill="#75688c"/><path d="M137 106a37 27 0 0 1-60 21c26 6 48-10 46-42a37 27 0 0 1 14 21z" fill="#5f5376"/>${eyes}` +
  `<path d="M67 66q10-7 21 0M112 64q11-5 21 3" stroke="#1c1628" stroke-width="4" stroke-linecap="round" fill="none"/>` +
  `<ellipse cx="100" cy="94" rx="15" ry="11" fill="#f2899b"/><path d="M115 94a15 11 0 0 1-26 7c10 2 18-4 17-16a15 11 0 0 1 9 9z" fill="#d76a80"/><ellipse cx="95" cy="90" rx="4.500" ry="3" fill="#ffd3da"/>` +
  `<path d="M80 112q20 14 40 0" stroke="#2a2338" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M93 118h14v11q-7 3-14 0z" fill="#fffdf4"/><path d="M100 118v12" stroke="#b9afc4" stroke-width="1.500"/>` +
  `<path d="M58 100l-22-5m21 13l-23 3M142 100l22-5m-21 13l23 3" stroke="#a99dbb" stroke-width="2" stroke-linecap="round"/>${straw}`;
const paw = (x: number, y: number, flip = 1) =>
  `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M-19 14q-6-28 14-30t24 30z" fill="#f2899b"/><path d="M5-15q16 5 14 29H8q3-18-3-29z" fill="#d76a80"/>` +
  `<path d="M-13 12l-4 11m11-11l-2 13m11-13l1 13m8-13l4 11" stroke="#fff3e0" stroke-width="5" stroke-linecap="round"/></g>`;
/* The scapegoat. 200 x 172, its feet at y 164 */
const spines = (radius: number, inner: number, n: number) =>
  `M${times(n * 2 + 1, (i) => {
    const angle = Math.PI * (1.12 - (i / (n * 2)) * 1.24) + Math.PI;
    const r = i % 2 ? radius : inner;
    return `${i ? 'L' : ''}${Math.round(100 - Math.cos(angle) * r)} ${Math.round(98 + Math.sin(angle) * r)}`;
  })}z`;
export const hedgehog =
  `<path d="${spines(94, 74, 13)}" fill="#5b3b2a"/><path d="${spines(78, 60, 11)}" fill="#8a5f42"/>` +
  `<ellipse cx="100" cy="120" rx="62" ry="44" fill="#8a5f42"/>` +
  `<circle cx="52" cy="72" r="13" fill="#c98f63"/><circle cx="148" cy="72" r="13" fill="#b57a50"/><circle cx="53" cy="74" r="7" fill="#f2a59b"/><circle cx="147" cy="74" r="7" fill="#e58f86"/>` +
  `<path d="M100 76q-18-22-38-6c-20 16-16 88 38 88s58-72 38-88q-20-16-38 6z" fill="#f7dfb8"/><path d="M138 70c20 16 16 88-38 88 34-14 44-50 38-88z" fill="#e6c391"/>` +
  `<g class="eyes"><ellipse cx="78" cy="96" rx="13" ry="15" fill="#fffdf4"/><ellipse cx="122" cy="96" rx="13" ry="15" fill="#fffdf4"/><circle cx="79" cy="98" r="7" fill="#1c1628"/><circle cx="121" cy="98" r="7" fill="#1c1628"/><circle cx="76.500" cy="95" r="2.500" fill="#fff"/><circle cx="118.500" cy="95" r="2.500" fill="#fff"/></g>` +
  `<path d="M62 78q8-9 19-9M138 78q-8-9-19-9" stroke="#5b3b2a" stroke-width="4" stroke-linecap="round" fill="none"/>` +
  `<circle cx="66" cy="118" r="7" fill="#f2899b" opacity=".5"/><circle cx="134" cy="118" r="7" fill="#e0707f" opacity=".5"/>` +
  `<ellipse cx="100" cy="116" rx="11" ry="8.500" fill="#2b1a30"/><ellipse cx="96.500" cy="113" rx="3.500" ry="2.200" fill="#8d7f96"/><ellipse cx="100" cy="137" rx="6" ry="5" fill="#7a3f26"/>` +
  `<ellipse cx="74" cy="160" rx="17" ry="9" fill="#c98f63"/><ellipse cx="126" cy="160" rx="17" ry="9" fill="#b57a50"/>`;
const face = `<circle cx="100" cy="84" r="40" fill="#f3c7a2"/><path d="M100 44a40 40 0 0 1 0 80 52 52 0 0 0 0-80z" fill="#dfa67c"/>`;
const smile = `<path d="M88 104q12 9 24 0" stroke="#7a3f26" stroke-width="3.500" stroke-linecap="round" fill="none"/>`;
const shoulders = (light: string, dark: string) =>
  `<path d="M34 160q4-42 66-42t66 42z" fill="${light}"/><path d="M118 119q44 5 48 41h-40q4-24-8-41z" fill="${dark}"/>`;

const bee =
  `<ellipse cx="-2" cy="-6" rx="4" ry="6" fill="#cfeef6"/><ellipse cx="4" cy="-6" rx="4" ry="6" fill="#fffdf4"/><ellipse rx="9" ry="6" fill="#ffcf45"/>` +
  `<path d="M-2-6v12M3-5.500v11" stroke="#2b1a30" stroke-width="3"/><circle cx="8" cy="-1" r="1.300" fill="#2b1a30"/>`;

export const roleArt: Record<Role, string> = {
  mole: svg(200, 160, body + paw(56, 142) + paw(144, 142, -1)),
  /* Behind her window, with binoculars */
  neighbour: svg(
    200,
    160,
    `<path d="M22 8h156v140H22z" fill="#6a4023"/><path d="M32 18h136v122H32z" fill="#ffe9a8"/>` +
      `<circle cx="100" cy="36" r="16" fill="#cfc8d8"/>${shoulders('#8a77b5', '#6f5e9a')}${face}` +
      `<path d="M58 84q-4-48 42-48t42 48q-16-26-42-26T58 84z" fill="#e4dfea"/><path d="M100 36q46 0 42 48-10-17-26-23 2-16-16-25z" fill="#c3bbd0"/>${smile}` +
      `<path d="M76 78h48v10H76z" fill="#2b1a30"/><circle cx="80" cy="83" r="17" fill="#3b2844"/><circle cx="120" cy="83" r="17" fill="#2b1a30"/><circle cx="80" cy="83" r="10" fill="#9fdcec"/><circle cx="120" cy="83" r="10" fill="#9fdcec"/><path d="M74 80a8 8 0 0 1 7-5M114 80a8 8 0 0 1 7-5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>` +
      `<path d="M32 18h38q-4 62-38 82z" fill="#d9604a"/><path d="M168 18h-38q4 62 38 82z" fill="#b34a37"/><path d="M12 140h176v14H12z" fill="#8a5732"/><path d="M12 150h176v10H12z" fill="#4a2c1a"/>`,
  ),
  /* With cap, moustache and torch */
  warden: svg(
    200,
    160,
    `<path d="M150 128l50-54v86h-36z" fill="#ffe9a8" opacity=".9"/>${shoulders('#4f823b', '#3c6a2d')}<path d="M88 118l12 18 12-18z" fill="#fffdf4"/>${face}${eyes}` +
      `<path d="M66 66q12-7 24-1M112 65q12-5 22 2" stroke="#6b4a33" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="100" cy="92" r="8" fill="#d98f68"/>` +
      `<path d="M66 106q10-15 34-7 24-8 34 7-14 7-34 0-20 7-34 0z" fill="#6b4a33"/><path d="M56 56q0-40 44-40t44 40z" fill="#3c6a2d"/><path d="M100 16q44 0 44 40h-26q2-26-18-40z" fill="#2c5020"/><path d="M50 56q50-14 100 0l-4 9q-46-11-92 0z" fill="#1f3a16"/><circle cx="100" cy="36" r="8" fill="#ffcf45"/>` +
      `<path d="M122 126l28-10 8 22-28 10z" fill="#2b1a30"/><circle cx="130" cy="140" r="13" fill="#f3c7a2"/>`,
  ),
  /* With veil, and a hive beside her */
  beekeeper: svg(
    200,
    160,
    `${shoulders('#f7f1dd', '#ddd0ab')}${face}${eyes}${smile}<circle cx="100" cy="92" r="7" fill="#d98f68"/>` +
      `<path d="M54 50h92l6 66q-52 20-104 0z" fill="#fffdf4" opacity=".38"/><path d="M48 116q52 20 104 0l2 9q-54 20-108 0z" fill="#ddd0ab"/>` +
      `<ellipse cx="100" cy="50" rx="60" ry="12" fill="#f4c04a"/><path d="M40 50a60 12 0 0 0 120 0q-60 12-120 0z" fill="#d99a2b"/><path d="M70 48q-2-32 30-32t30 32q-30 9-60 0z" fill="#ffd97a"/><path d="M100 16q32 0 30 32-9 3-19 4 5-24-11-36z" fill="#f4c04a"/>` +
      `<path d="M136 160q-4-14 4-22 0-14 10-18 2-10 14-10t14 10q10 4 10 18 8 8 4 22z" fill="#eaa935"/><path d="M164 110q12 0 14 10 10 4 10 18 8 8 4 22h-14q4-30-14-50z" fill="#cc8c1f"/><path d="M150 121q14 5 28 0M140 138q24 7 48 0" stroke="#a8700f" stroke-width="3" fill="none"/><ellipse cx="163" cy="152" rx="7" ry="6" fill="#4a2c1a"/>` +
      times(3, (i) => at(sure([28, 44, 174][i]), sure([64, 104, 88][i]), 1, bee)),
  ),
  /* With mask, and the loot under the arm */
  thief: svg(
    200,
    160,
    `${shoulders('#574882', '#443769')}${face}<path d="M61 72q39-10 78 0v17q-39 9-78 0z" fill="#2b1a30"/>${eyes}` +
      `<path d="M56 62q0-44 44-44t44 44q-44-14-88 0z" fill="#463c5a"/><path d="M100 18q44 0 44 44-11-4-22-5 2-27-22-39z" fill="#332b45"/><path d="M55 64q45-15 90 0v-9q-45-15-90 0z" fill="#75688c"/>` +
      `<circle cx="100" cy="95" r="7" fill="#d98f68"/><path d="M86 108q16 9 27-4" stroke="#7a3f26" stroke-width="3.500" stroke-linecap="round" fill="none"/>` +
      `${at(150, 158, 1.6, gnome)}<circle cx="136" cy="142" r="12" fill="#f3c7a2"/>`,
  ),
  /* With straw hat and watering can */
  gardener: svg(
    200,
    160,
    `${shoulders('#4f8c9e', '#3e7282')}<path d="M72 122v38M128 122v38" stroke="#2f5968" stroke-width="9"/>${face}${eyes}<circle cx="100" cy="92" r="7" fill="#d98f68"/>${smile}` +
      `<circle cx="70" cy="98" r="6" fill="#e8956f" opacity=".6"/><circle cx="130" cy="98" r="6" fill="#d98060" opacity=".6"/>${straw}` +
      `<path d="M120 132q14-24 30-2" stroke="#a8700f" stroke-width="6" fill="none"/><path d="M114 130h42l4 30h-50z" fill="#ffcf45"/><path d="M142 130h14l4 30h-18z" fill="#dda02c"/><path d="M156 148l24-28" stroke="#dda02c" stroke-width="8"/><path d="M172 112l18 15" stroke="#a8700f" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M190 134l2 7m-9-4l2 8m-11-10l2 8" stroke="#9fdcec" stroke-width="4" stroke-linecap="round"/>`,
  ),
};

/* ---------- Wide scenes, of which only the middle is seen on a phone ---------- */

const wide = 'preserveAspectRatio="xMidYMax slice"';
export const startScene = svg(
  1600,
  420,
  `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#101c4a"/><stop offset=".45" stop-color="#33458f"/><stop offset=".72" stop-color="#e58f7c"/></linearGradient></defs>` +
    `<path d="M0 0h1600v420H0z" fill="url(#dusk)"/>${stars(60, 600, 190)}${at(980, 0, 1, stars(60, 620, 190, 60))}` +
    `<circle cx="945" cy="64" r="52" fill="#ffe9a8" opacity=".16"/><circle cx="945" cy="64" r="38" fill="#ffe9a8"/><path d="M945 26a38 38 0 0 1 0 76 46 46 0 0 0 0-76z" fill="#efcf7c"/><circle cx="932" cy="54" r="6" fill="#efcf7c"/><circle cx="940" cy="78" r="4" fill="#efcf7c"/>` +
    `<path d="M0 250q160-50 330-14t300 22 260-22 300 6 410-14v192H0z" fill="#7a6aa6"/><path d="M0 286q220-36 430-8t400-4 380 0 390-10v156H0z" fill="#3f5580"/>` +
    [
      [60, 5],
      [200, 2],
      [330, 7],
      [470, 4],
      [1090, 5],
      [1230, 1],
      [1370, 6],
      [1490, 3],
    ]
      .map(([x, i]) => at(sure(x), 306, 1, hut(sure(i))))
      .join('') +
    at(623, 312, 1.15, hut(1)) +
    at(705, 300, 0.8, hut(3)) +
    at(853, 298, 0.8, hut(2)) +
    at(911, 308, 1.2, hut(0)) +
    `<path d="M0 312q400-14 800 0t800-4v112H0z" fill="#2b5a4c"/>${fence(1600, 318)}<path d="M0 340q400-14 800 0t800-4v84H0z" fill="#3b7550"/>` +
    `<g class="rising">${at(691, 212, 1.09, body)}</g>` +
    `<path d="M645 420q30-74 84-70 34 10 72 6 40 4 76-6 54 2 82 70z" fill="#8a5732"/><path d="M801 356q40 4 76-6 54 2 82 70h-84q-14-46-74-64z" fill="#6a4023"/>` +
    `<path d="M0 394q200-12 400 0t405-6 395 6 400-4v31H0z" fill="var(--ground)"/>${paw(741, 362)}${paw(859, 362, -1)}${at(884, 326, 0.5, hedgehog)}`,
  wide,
);
/* The same two on the enamel sign of the club */
export const signScene = svg(
  280,
  164,
  at(20, 4, 1, body) +
    `<path d="M0 164q26-34 66-30 54 12 108 0 40-4 66 30z" fill="#8a5732"/><path d="M174 134q40-4 66 30h-70q14-14 4-30z" fill="#6a4023"/>` +
    paw(72, 142) +
    paw(168, 142, -1) +
    at(196, 94, 0.42, hedgehog),
);
export const changelogScene = svg(
  1600,
  190,
  `${stars(110, 1600, 120)}<path d="M0 142q200-30 400-8t400 0 400-6 400 0v70H0z" fill="var(--grass-far)"/>` +
    fence(1600, 146) +
    at(905, 164, 1.1, hut(2)) +
    `<path d="M0 162q400-10 800 0t800-2v30H0z" fill="var(--ground)"/>`,
  wide,
);

/* A cut through the colony: the houses above, and the mole in its burrow. On a phone, 605 to 995 is seen. */
const bone = `<path d="M0 0h70" stroke="#e9dcc0" stroke-width="10" stroke-linecap="round"/><g fill="#e9dcc0"><circle cx="-2" cy="-6" r="8"/><circle cx="-2" cy="6" r="8"/><circle cx="72" cy="-6" r="8"/><circle cx="72" cy="6" r="8"/></g>`;
export const tunnelScene = svg(
  1600,
  480,
  `<path d="M0 0h1600v160H0z" fill="#8fd8ee"/><circle cx="665" cy="52" r="24" fill="#ffd23f"/>` +
    `<path d="M815 56q10-18 28-8 18-12 28 8zM905 34q7-12 18-5 13-8 18 5zM240 60q10-18 28-8 18-12 28 8zM1290 44q10-18 28-8 18-12 28 8z" fill="#fff"/>` +
    `<path d="M0 128q200-34 400-8t400 0 400-6 400 8v40H0z" fill="#a9dc7c"/>` +
    [36, 166, 296, 426, 536, 631, 725, 819, 912, 1040, 1150, 1290, 1420, 1530]
      .map((x, i) => at(x, 150, 1.1, hut(i + 3)))
      .join('') +
    `<path d="M0 148h1600v332H0z" fill="#8a5530"/><path d="M0 232q200-22 400-4t400-2 400 6 400-8v256H0z" fill="#6b3f22"/>` +
    `<path d="M0 446q200-20 400-6t400-4 400 6 400-8v46H0z" fill="var(--ground)"/>${stones(80, 1600, 178, 270)}` +
    turf(1610, 146) +
    [120, 270, 400, 510, 705, 800, 1010, 1120, 1260, 1390, 1500]
      .map((x, i) => at(x, 152, 1, i % 3 === 1 ? roots.replace('M0 0', 'M0 7') : CUT_CROPS.carrots))
      .join('') +
    /* The way up, and the burrow */
    `<path d="M911 150q26 60-6 108-20 30-20 56h-66q8-56 40-90 22-30 8-74z" fill="${burrow}"/>${at(891, 152, 1.3, hill)}` +
    `<path d="M660 458q-34-100 60-134 80-22 160-2 100 26 74 136-150 26-294 0z" fill="${burrow}"/>` +
    at(330, 350, 1, `<g transform="rotate(-18)">${bone}</g>`) +
    at(1230, 330, 1, `<g transform="rotate(14)">${bone}</g>`) +
    `<g class="rising">${at(689, 304, 1.04, body)}</g>` +
    `<path d="M640 480q30-40 105-34 60 8 116 0 74-4 104 34z" fill="#8a5732"/><path d="M861 446q74-4 104 34h-84q6-20-20-34z" fill="#6a4023"/>` +
    paw(735, 456) +
    paw(851, 456, -1) +
    at(872, 396, 0.46, hedgehog),
  wide,
);
export const molehillScene = svg(
  1600,
  190,
  `<path d="M0 0h1600v190H0z" fill="#8fd8ee"/><path d="M0 152q200-30 400-8t400 0 400-6 400 0v52H0z" fill="#a9dc7c"/>` +
    at(
      846,
      62,
      0.66,
      `${body}<path d="M10 180q24-40 90-38t90 38z" fill="#8a5732"/>${paw(52, 142)}${paw(148, 142, -1)}`,
    ) +
    `<path d="M0 180h1600v10H0z" fill="#8a5530"/>${turf(1610, 172)}`,
  wide,
);
