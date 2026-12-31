/* All drawings */
import type { PlayerView } from './messages.ts';
import { sure } from './sure.ts';

const HUTS = [
  ['#c8553d', '#8f3526'],
  ['#4f7f8c', '#325762'],
  ['#e0a030', '#a56f14'],
  ['#7a6a9b', '#534672'],
  ['#5d8a4a', '#3e6330'],
  ['#d97b93', '#a44e66'],
  ['#8a6b52', '#5e4634'],
  ['#e8dcc0', '#a8946a'],
] as const;

const molehill = (x: number, y: number, r: number) =>
  `<path d="M${x - r} ${y}q${r * 0.3}-${r * 1.1} ${r}-${r * 1.1}t${r} ${r * 1.1}z" fill="#7a4a2b"/>` +
  `<path d="M${x - r * 0.5} ${y - r * 0.6}q${r * 0.5}-${r * 0.5} ${r} 0q-${r * 0.5} ${r * 0.35}-${r} 0z" fill="#4c2c18"/>`;

const CROPS = [
  /* Cabbage, carrots, sunflowers */
  (x: number, y: number) =>
    `<circle cx="${x}" cy="${y}" r="5" fill="#7fb24a"/><circle cx="${x}" cy="${y}" r="2.5" fill="#b9d977"/>`,
  (x: number, y: number) =>
    `<path d="M${x} ${y + 1}l-4-8m4 8v-9m0 9l4-8" stroke="#4d8a36" stroke-width="2" fill="none"/><path d="M${x - 3} ${y}h6l-3 6z" fill="#ee7f2d"/>`,
  (x: number, y: number) =>
    `<path d="M${x} ${y + 5}v-9" stroke="#4d8a36" stroke-width="2"/><circle cx="${x}" cy="${y - 6}" r="4.5" fill="#f6c445"/><circle cx="${x}" cy="${y - 6}" r="2" fill="#6d4e2c"/>`,
] as const;

/* A garden from above and a bit from the front. The index makes each one look different. */
export function plot(index: number, state: PlayerView['plot']) {
  const [wall, roof] = sure(HUTS[index % HUTS.length]);
  const crop = sure(CROPS[index % CROPS.length]);
  const beds = [52, 70].flatMap((y) => [58, 72, 86, 100].map((x) => [x, y] as const));
  const garden =
    state === 'fine'
      ? `<rect x="49" y="40" width="60" height="38" rx="3" fill="#8b5a35"/>` +
        beds.map(([x, y]) => crop(x, y)).join('')
      : state === 'ruined'
        ? `<rect x="49" y="40" width="60" height="38" rx="3" fill="#8b5a35"/>` +
          molehill(62, 60, 11) +
          molehill(90, 56, 12) +
          molehill(76, 77, 13) +
          molehill(28, 81, 9)
        : `<path d="M49 40l60 38m0-38l-60 38" stroke="#8b5a35" stroke-width="4"/>`;
  return (
    `<svg viewBox="0 0 120 90" aria-hidden="true"><rect width="120" height="90" fill="var(--grass)"/>` +
    `<path d="M0 8h120M0 14h120" stroke="var(--fence)" stroke-width="2"/>` +
    `<path d="${Array.from({ length: 10 }, (_, i) => `M${6 + i * 12} 18v-14`).join('')}" stroke="var(--fence)" stroke-width="4"/>` +
    `<rect x="12" y="38" width="28" height="24" fill="${wall}"/><path d="M7 40l19-16 19 16z" fill="${roof}"/>` +
    `<rect x="16" y="45" width="8" height="8" fill="var(--window)"/><rect x="28" y="46" width="8" height="16" fill="${roof}"/>` +
    garden +
    '</svg>'
  );
}

export const mole = `<svg viewBox="0 0 200 130" aria-hidden="true">
<path d="M10 125q22-62 90-62t90 62z" fill="#7a4a2b"/>
<path d="M58 98q0-72 42-72t42 72z" fill="#3b3341"/>
<path d="M80 74q20-17 40 0q-4 24-20 24t-20-24z" fill="#5a4f61"/>
<ellipse cx="100" cy="68" rx="10" ry="7.5" fill="#f0899a"/><ellipse cx="97" cy="65.500" rx="3" ry="2" fill="#fbc4cc"/>
<circle cx="84" cy="54" r="3.500" fill="#fffdf4"/><circle cx="116" cy="54" r="3.500" fill="#fffdf4"/><circle cx="85" cy="54" r="1.800"/><circle cx="117" cy="54" r="1.800"/>
<path d="M95 82h10v8h-10z" fill="#fffdf4"/><path d="M100 82v8" stroke="#3b3341"/>
<path d="M44 96q0-15 15-14t13 16zM156 96q0-15-15-14t-13 16z" fill="#f0899a"/>
<path d="M49 88l-5 9m12-13l-3 12m12-11v12M151 88l5 9m-12-13l3 12m-12-11v12" stroke="#c75b70" stroke-width="2"/>
<path d="M66 32q34-26 68 0l4 6q-38-12-76 0z" fill="#e0a030"/><path d="M78 27q0-23 22-23t22 23q-22-7-44 0z" fill="#f6c445"/><path d="M78 27q22-7 44 0v-6q-22-7-44 0z" fill="#c8553d"/>
<path d="M22 125q10-30 35-29t43 29zM100 125q12-28 40-29t38 29z" fill="#94603b"/>
</svg>`;

export const roleArt = {
  mole,
  neighbour: `<svg viewBox="0 0 200 130" aria-hidden="true"><rect x="38" y="8" width="124" height="106" rx="4" fill="#5b3420"/><rect x="47" y="17" width="106" height="88" fill="#ffe9a6"/><circle cx="100" cy="66" r="21" fill="#f0c4a0"/><path d="M76 64q-3-30 24-30t24 30q-10-17-24-17t-24 17z" fill="#d8d3dd"/><circle cx="100" cy="31" r="9" fill="#d8d3dd"/><path d="M72 105q4-20 28-20t28 20z" fill="#7a6a9b"/><circle cx="91" cy="65" r="8" fill="#38220f"/><circle cx="109" cy="65" r="8" fill="#38220f"/><circle cx="91" cy="65" r="4" fill="#9ed0dd"/><circle cx="109" cy="65" r="4" fill="#9ed0dd"/><path d="M47 17h34q-5 46-34 60zM153 17h-34q5 46 34 60z" fill="#c8553d"/><rect x="30" y="108" width="140" height="11" rx="3" fill="#94603b"/></svg>`,
  warden: `<svg viewBox="0 0 200 130" aria-hidden="true"><path d="M112 60l84-32v72z" fill="#ffe9a6"/><path d="M42 126q3-38 38-38t38 38z" fill="#3d6a1e"/><circle cx="80" cy="62" r="25" fill="#f0c4a0"/><path d="M52 54q2-32 28-32t28 32z" fill="#2f5216"/><path d="M50 54q30-10 66 0l-2 6q-32-8-62 0z" fill="#21390f"/><circle cx="80" cy="38" r="5" fill="#f6c445"/><path d="M64 74q8-9 16-2 8-7 16 2-8 7-16 1-8 6-16-1z" fill="#5b3420"/><circle cx="72" cy="63" r="2.500"/><circle cx="89" cy="63" r="2.500"/><rect x="98" y="86" width="30" height="13" rx="3" fill="#38220f" transform="rotate(-20 113 92)"/><circle cx="104" cy="99" r="8" fill="#f0c4a0"/></svg>`,
  gardener: `<svg viewBox="0 0 200 130" aria-hidden="true"><path d="M20 126q80-16 160 0z" fill="#8b5a35"/><path d="M50 62h56l6 52h-68z" fill="#4f7f8c"/><path d="M50 62h56l1 9h-58z" fill="#325762"/><path d="M108 88l38-34" stroke="#325762" stroke-width="10"/><path d="M136 44l22 20" stroke="#325762" stroke-width="9" stroke-linecap="round"/><path d="M52 66q-30 6-24 30t18 14M58 62q20-40 42 0" stroke="#325762" stroke-width="7" fill="none"/><path d="M152 72l3 9m6-15l6 9m-8 9l4 10m8-12l4 9" stroke="#6bb1c4" stroke-width="4" stroke-linecap="round"/><path d="M164 122v-16m0 6q-12-1-12-10 12 0 12 10zm0-3q1-10 13-10 0 10-13 10z" stroke="#4d8a36" stroke-width="3" fill="#7fb24a"/></svg>`,
};
