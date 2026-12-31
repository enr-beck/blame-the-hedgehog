import type { Texts } from './de.ts';

const and = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

const en: Texts = {
  locale: 'en-GB',
  name: 'English',
  title: 'Blame the Hedgehog',
  subtitle: 'One of you digs up the allotments at night. At the club meeting, nobody did it.',
  start: {
    language: 'Language',
    version: (v) => `Version ${v}`,
  },
  skins: {
    title: 'Look',
    moonlight: 'Moonlight',
    noticeboard: 'Notice board',
    underground: 'Underground',
  },
  yourName: 'Your name',
  create: 'Open a new round',
  code: 'Code of the round',
  join: 'Join',
  or: 'or',
  rejoin: (code, name) => `Back to round ${code} as ${name}`,
  connecting: 'Connecting …',
  lost: 'Connection lost. Still trying …',
  problems: {
    unknown: 'There is no such round. Is the code right?',
    full: 'This round is already full.',
    running: 'This round has already started. Ask for the next one.',
    name: 'Somebody there already has this name. Choose another one.',
    busy: 'There are too many rounds right now. Try again later.',
    removed: 'You were taken out of the round.',
    ended: 'This round no longer exists. The game may just have been updated, so reload the page.',
    replaced: 'You are now playing in another window.',
  },
  needName: 'Enter your name first.',
  needCode: 'The code has four letters.',

  howTo: 'How to play',
  basics: [
    '<b>Goal:</b> one of you is the mole, with seven people or more there are two. Find them before too many gardens are wrecked.',
    '<b>At night</b> everyone secretly goes to a plot. The mole digs it up, the others collect clues.',
    '<b>In the morning</b> everyone states at the same time where they were and what they noticed. Lying is allowed.',
    '<b>At the club meeting</b> you look for contradictions and vote on who gets banned. Talk to each other, best in a voice chat.',
  ],
  rules: [
    {
      title: 'Who is lying?',
      items: [
        'Did somebody hear nobody at a plot, although another one claims to have watered there? Then one of them is lying.',
        'Nobody ever notices the <b>neighbour or the beekeeper</b>. If they were at a plot where nobody was heard, that is no contradiction.',
        'Every night a <b>hedgehog</b> rustles somewhere. Whoever waters there takes it for a person.',
      ],
    },
    {
      title: 'Being banned and losing the plot',
      items: [
        'Whoever gets the most votes is <b>banned for one night</b>. The <b>second time</b> they lose their plot, and their role is revealed.',
        'A ban is also a test: if somebody digs anyway, it was not them.',
        'If an innocent loses their plot, their garden runs wild. This counts for the moles. They still keep playing.',
      ],
    },
    {
      title: 'Who wins?',
      items: [
        'The <b>colony</b> wins once all moles have lost their plots, or if it holds out until the garden show after night 8.',
        'The <b>moles</b> win once enough gardens are wrecked: 3, or 4 with seven people or more.',
      ],
    },
    {
      title: 'Good to know',
      items: [
        'Whoever opens the round chooses the special roles. If the neighbour is chosen, there is at least one. Nobody knows whether there is a second one or a warden. If more roles are chosen than there is room for, they are drawn by lot.',
        'Two moles know each other and only dig together: while one is banned, the other one waits.',
        'If somebody loses their connection, a computer player takes over after 20 seconds until they are back. Whatever it has stated stays.',
      ],
    },
  ],
  rolesTitle: 'All roles',
  roleRules: {
    mole: 'wrecks a plot at night and smells who else was there.',
    gardener: 'waters a plot and hears whether somebody else is there.',
    neighbour: 'watches a plot and recognises one person at most who was there.',
    warden: 'guards a plot. Nobody can dig or steal there.',
    thief:
      'belongs to the colony, but steals garden gnomes. Wins as well if the colony wins, enough gnomes are stolen and they were never banned.',
    beekeeper:
      'puts up a hive every night, and it stays there. In the morning everyone learns how many people came to the bees. Beekeeper, neighbour and hedgehog do not count.',
  },

  lobby: 'Who is in?',
  invite: 'Copy invitation',
  copied: 'Copied',
  inviteText: (link) => `Join our allotment colony: ${link}`,
  size: 'Places',
  freePlaces: (n) =>
    n === 1
      ? '1 place is still free. The computer takes it at the start.'
      : `${n} places are still free. The computer takes them at the start.`,
  botNote: 'Computer players vote but do not talk.',
  garden: {
    design: 'Design',
    title: 'Your garden',
    roll: 'Surprise me',
    parts: { colour: 'Colour', house: 'House', fence: 'Fence', bed: 'Bed', extra: 'Extra' },
    colour: {
      red: 'Red',
      blue: 'Blue',
      yellow: 'Yellow',
      purple: 'Purple',
      green: 'Green',
      pink: 'Pink',
      brown: 'Brown',
      white: 'White',
    },
    house: { cabin: 'Cabin', leanTo: 'Lean-to', wagon: 'Wagon', aFrame: 'A-frame' },
    fence: { pickets: 'Pickets', lattice: 'Lattice', hedge: 'Hedge', wall: 'Wall' },
    bed: {
      cabbages: 'Cabbages',
      carrots: 'Carrots',
      sunflowers: 'Sunflowers',
      tomatoes: 'Tomatoes',
      pumpkins: 'Pumpkins',
      tulips: 'Tulips',
    },
    extra: {
      none: 'Nothing',
      tree: 'Apple tree',
      scarecrow: 'Scarecrow',
      pinwheel: 'Pinwheel',
      washing: 'Washing line',
      parasol: 'Parasol',
    },
  },
  bot: 'computer',
  remove: (name) => `Remove ${name}`,
  meetingLength: 'Club meeting',
  minutes: (n) => `${n} min`,
  specialRoles: 'Special roles',
  noSpecialRoles: 'None, only moles and gardeners.',
  rolesHint: (n) =>
    `In your round there are at most ${n} of them. If more are chosen, they are drawn by lot.`,
  tooManyRoles: (chosen, places, people) =>
    `${chosen} roles chosen, but with ${people} people only ${places} of them are in the game. They are drawn by lot.`,
  neighbourStays: 'The neighbour is certainly there.',
  difficulty: (people) => `For the colony with ${people} people:`,
  levels: {
    easy: 'easy',
    medium: 'balanced',
    hard: 'hard',
    veryHard: 'very hard',
  },
  difficultyHint: 'Estimated from games between computer players.',
  optional: {
    neighbour: 'One is certainly there, maybe two.',
    warden: 'Maybe there is one.',
    thief:
      'Innocent, but with a reason to lie. Makes it harder for the colony and needs the neighbour.',
    beekeeper: 'Her bees count how many people were at a plot.',
  },
  possibleRoles: (names) => `Possible in this round: ${and(names)}.`,
  begin: 'Start the game',
  imReady: 'I am ready',
  isReady: 'ready',
  waitForHost: (name) => `${name} starts the game.`,
  leave: 'Leave the round',
  you: 'you',
  offline: 'away',
  standIn: 'computer stands in',
  soundOn: 'Sound and vibration: on',
  soundOff: 'Sound and vibration: off',

  roles: {
    mole: 'Mole',
    neighbour: 'Neighbour at the window',
    warden: 'Warden',
    gardener: 'Gardener',
    thief: 'Gnome thief',
    beekeeper: 'Beekeeper',
  },
  roleTexts: {
    mole: 'At night you wreck a plot and smell who else was there. By day, of course, it was not you.',
    neighbour:
      'At night you watch a plot and recognise one person at most who was there. Nobody ever sees you.',
    warden:
      'At night you guard a plot. Nobody can dig there. You cannot guard the same one twice in a row.',
    gardener:
      'At night you water a plot and hear whether somebody else is there. But it could also be the hedgehog.',
    thief:
      'You belong to the colony, but steal garden gnomes at night. There is one in every garden. In the morning everyone sees where it is missing.',
    beekeeper:
      'Every night you put up a hive at a plot, and it stays there. In the morning everyone learns how many people came to the bees. Nobody ever sees you.',
  },
  colonyGoal: (nights) =>
    `The colony wins once all moles have lost their plots, or if it holds out for ${nights} nights.`,
  moleGoal: (n) => `The moles win once ${n} gardens are wrecked.`,
  thiefGoal: (n) =>
    `You win as well if the colony wins, you have ${n} gnomes and you are never banned.`,
  yourRole: 'Your role',
  secret: 'Keep your role to yourself.',
  mate: (name) => `${name} is a mole, too. You only dig together.`,
  understood: 'Got it',
  waitingFor: (names) => `Waiting for ${and(names)}`,
  waitingForMany: (n) => `Waiting for ${n} people`,

  night: (n) => `Night ${n}`,
  nightTasks: {
    mole: 'Which plot do you dig up?',
    neighbour: 'Which plot do you watch?',
    warden: 'Which plot do you guard?',
    gardener: 'Which plot do you water?',
    thief: 'Where do you steal a gnome?',
    beekeeper: 'Where do you put up bees?',
  },
  dismissedMole: 'You may not dig any more. But you can still sneak around the colony.',
  stayHome: 'Nowhere tonight',
  mateGoes: (plot) => `${plot}: that is where the other mole wants to go.`,
  mateStays: 'The other mole stays in the burrow tonight.',
  mateBanned: 'The other mole is banned. No digging tonight.',
  done: 'Done',
  isDone: 'Done. You can still change your mind.',
  bannedNight: 'You are banned and stay at home tonight.',
  blocked: 'guarded last night',
  chosen: 'your choice',
  mateMark: 'the other mole goes here',
  isMate: 'also a mole',

  meeting: (n) => `Club meeting, day ${n}`,
  news: {
    dug: (plot) => `Dug up last night: ${plot}.`,
    chased: (plot) => `The warden chased a mole away. Plot: ${plot}.`,
    quiet: 'It was a quiet night.',
  },
  stolen: (plot) => `A garden gnome is missing. Plot: ${plot}.`,
  gnomeGone: 'gnome gone',
  hive: 'beehive',
  beesCounted: (counts) => `This many people came to the bees. ${counts}`,
  beesAt: (n) => `bees: ${n}`,
  bannedThen: (name) => `${name} was banned.`,
  onlyYou: 'Only you know:',
  report: {
    home: 'You stayed at home and learned nothing.',
    watered: (plot, heard) =>
      `You did some watering. Plot: ${plot}. ${heard ? 'Somebody else was there, or the hedgehog.' : 'Nobody else was there.'}`,
    watched: (plot, who) =>
      `You watched a plot: ${plot}. ${who === null ? 'Nobody was there.' : `You recognised somebody there: ${who}.`}`,
    guarded: (plot) => `You kept guard. Plot: ${plot}.`,
    bees: (plot) => `You put up a hive. Plot: ${plot}.`,
    stole: (plot, got) =>
      got
        ? `You stole the garden gnome. Plot: ${plot}.`
        : `You wanted to steal a gnome. Plot: ${plot}. It was already gone, or the warden kept guard.`,
    mole: (plot, who) =>
      `You were at this plot: ${plot}. ${who === null ? 'You smelled nobody else there.' : `You also smelled somebody there: ${who}.`}`,
  },

  claims: 'What do you say?',
  claimsHint: 'Everyone decides at the same time. Then you see what the others said.',
  moleHint: 'Make something up. Watch out for people who could contradict you.',
  thiefHint: 'You can own up or make something up. If you are banned, your extra win is gone.',
  sayTruth: 'Say exactly that',
  sayOther: 'Say something else',
  saySomething: 'Say this',
  sayNothing: 'Say nothing',
  said: 'Your statement stands.',
  noClaim: 'You do not have to make a statement today.',
  iDid: 'I …',
  acts: {
    watered: 'watered',
    watched: 'watched',
    guarded: 'kept guard',
    stole: 'stole a gnome',
    bees: 'put up bees',
    home: 'slept at home',
  },
  where: 'Where?',
  heardWhat: 'Was somebody else there?',
  sawWhom: 'Whom did you recognise?',
  heardNobody: 'Nobody',
  heardSomebody: 'Somebody',
  statements: 'Statements',
  unnoticed: (names) => `These roles are never noticed: ${and(names)}.`,
  maybeHedgehog: 'Whoever heard somebody may only have heard the hedgehog.',
  at: (plot) => `Plot: ${plot}`,
  elsewhere: 'Without a plot',
  statement: {
    home: 'was at home',
    silent: 'says nothing',
    watered: (heard) => (heard ? 'watered and heard somebody' : 'watered and heard nobody'),
    watched: (who) =>
      who === null ? 'watched: nobody there' : `watched and recognised somebody: ${who}`,
    guarded: 'kept guard',
    stole: 'claims to have only stolen a gnome',
    bees: 'put up bees',
  },
  lied: 'lied',
  hedgehog: (plot) => `The hedgehog was here: ${plot}.`,

  vote: 'Who gets banned?',
  voteHint: 'The second time, they lose their plot.',
  nobody: 'Nobody',
  noVote: 'Moles without a plot may no longer vote. But you can still talk.',
  warned: 'warned once',
  banned: 'banned',
  dismissed: 'lost their plot',
  votesFor: (n) => (n === 1 ? '1 vote' : `${n} votes`),
  hasVotedNobody: 'for nobody',

  verdict: 'Decision',
  verdictNone: 'You could not agree. Nobody is banned.',
  verdictBan: (name) => `${name} is banned for the next night.`,
  verdictDismissed: (name, role, mole) =>
    mole
      ? `${name} loses the plot. Bullseye: ${role}!`
      : `${name} loses the plot. Innocent, sadly: ${role}. The garden runs wild.`,
  votes: 'Votes',
  toNight: 'Good night',

  ruined: (n, limit) => `${n} of ${limit} gardens wrecked`,
  moles: (n) => (n === 1 ? '1 mole' : `${n} moles`),
  plotRuined: 'wrecked',
  plotVacated: 'vacated',
  plotOf: (name) => `${name}'s plot`,
  protocol: 'Minutes',

  won: { colony: 'The colony is saved', moles: 'All dug up' },
  wonText: { colony: 'The moles have lost.', moles: 'The moles have won.' },
  thiefEnd: (name, won) =>
    won
      ? `${name} wins as well, with stolen gnomes and without a single ban.`
      : `${name} did not manage the extra win as the gnome thief.`,
  whoWasWho: 'Who was who?',
  whatHappened: 'What really happened',
  moved: (name, plot) => (plot === null ? `${name}: nowhere` : `${name} → ${plot}`),
  own: 'own plot',
  again: 'Another round',

  changelog: {
    title: 'What’s new?',
    deeper: 'The deeper, the older.',
    back: 'Back',
    unread: 'Unread',
    unreadCount: (n) => `${n} unread`,
    today: 'Today',
    yesterday: 'Yesterday',
    newer: 'Newer',
    older: 'Older',
    page: (n, all) => `Page ${n} of ${all}`,
  },
  update: { text: 'There is a new version.', reload: 'Reload' },
  legal: { imprint: 'Imprint', privacy: 'Privacy' },
};

export default en;
