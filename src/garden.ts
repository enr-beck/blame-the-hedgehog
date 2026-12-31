/* What players choose for their garden. How each part looks is in src/art.ts. */
export const PARTS = {
  /* As many as players, because every colour is only there once per round. So nobody mixes up two gardens. */
  colour: ['red', 'blue', 'yellow', 'purple', 'green', 'pink', 'brown', 'white'],
  house: ['cabin', 'leanTo', 'wagon', 'aFrame'],
  fence: ['pickets', 'lattice', 'hedge', 'wall'],
  bed: ['cabbages', 'carrots', 'sunflowers', 'tomatoes', 'pumpkins', 'tulips'],
  extra: ['none', 'tree', 'scarecrow', 'pinwheel', 'washing', 'parasol'],
} as const;
export type Part = keyof typeof PARTS;
export type Garden = { [P in Part]: (typeof PARTS)[P][number] };
export type Colour = Garden['colour'];
export const PART_NAMES = Object.keys(PARTS) as Part[];

export const PLAIN: Garden = {
  colour: 'red',
  house: 'cabin',
  fence: 'pickets',
  bed: 'cabbages',
  extra: 'none',
};

/* Undefined if it is not a garden, for example because it comes from another version */
export function readGarden(x: unknown): Garden | undefined {
  if (typeof x !== 'object' || x === null) return;
  const garden: Record<string, string> = {};
  for (const part of PART_NAMES) {
    const value = (x as Record<string, unknown>)[part];
    const known = PARTS[part].find((option) => option === value);
    if (!known) return;
    garden[part] = known;
  }
  return garden as Garden;
}

export const freeColours = (taken: readonly Colour[]) =>
  PARTS.colour.filter((colour) => !taken.includes(colour));

export function randomGarden(taken: readonly Colour[] = [], random = Math.random): Garden {
  const choose = <T>(list: readonly T[], instead: T) =>
    list[Math.floor(random() * list.length)] ?? instead;
  return {
    colour: choose(freeColours(taken), PLAIN.colour),
    house: choose(PARTS.house, PLAIN.house),
    fence: choose(PARTS.fence, PLAIN.fence),
    bed: choose(PARTS.bed, PLAIN.bed),
    extra: choose(PARTS.extra, PLAIN.extra),
  };
}
