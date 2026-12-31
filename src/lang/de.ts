import type { Level } from '../difficulty.ts';
import type { Garden, Part } from '../garden.ts';
import type { OptionalRole, Role } from '../messages.ts';

const and = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`;

type GardenTexts = Record<'design' | 'title' | 'roll', string> & {
  parts: Record<Part, string>;
} & { [P in Part]: Record<Garden[P], string> };

const de = {
  locale: 'de-DE',
  name: 'Deutsch',
  title: 'Der Igel war’s',
  subtitle:
    'Einer von euch gräbt nachts die Kolonie um. Beim Vereinstreffen will es keiner gewesen sein.',
  start: {
    language: 'Sprache',
    version: (v: string) => `Version ${v}`,
  },
  skins: {
    title: 'Aussehen',
    moonlight: 'Mondnacht',
    noticeboard: 'Schwarzes Brett',
    underground: 'Untergrund',
  },
  yourName: 'Dein Name',
  create: 'Neue Runde eröffnen',
  code: 'Code der Runde',
  join: 'Mitspielen',
  or: 'oder',
  rejoin: (code: string, name: string) => `Zurück in Runde ${code} als ${name}`,
  connecting: 'Verbinde …',
  lost: 'Verbindung verloren. Ich versuche es weiter …',
  problems: {
    unknown: 'Diese Runde gibt es nicht. Stimmt der Code?',
    full: 'Diese Runde ist schon voll.',
    running: 'Diese Runde läuft schon. Frag nach der nächsten.',
    name: 'So heißt dort schon jemand. Nimm einen anderen Namen.',
    busy: 'Gerade laufen zu viele Runden. Versuch es später noch einmal.',
    removed: 'Du wurdest aus der Runde genommen.',
    ended:
      'Diese Runde gibt es nicht mehr. Vielleicht wurde das Spiel gerade aktualisiert, dann lade die Seite neu.',
    replaced: 'Du spielst jetzt in einem anderen Fenster weiter.',
  },
  needName: 'Gib zuerst deinen Namen ein.',
  needCode: 'Der Code besteht aus vier Buchstaben.',

  howTo: 'So wird gespielt',
  /* What everybody has to know before the first night. Everything else is folded up below. */
  basics: [
    '<b>Ziel:</b> Einer von euch ist der Maulwurf, ab sieben Leuten sind es zwei. Findet sie, bevor zu viele Gärten verwüstet sind.',
    '<b>Nachts</b> geht jeder heimlich zu einer Parzelle. Der Maulwurf gräbt sie um, die anderen sammeln Hinweise.',
    '<b>Am Morgen</b> sagen alle gleichzeitig aus, wo sie waren und was sie bemerkt haben. Lügen ist erlaubt.',
    '<b>Beim Vereinstreffen</b> sucht ihr nach Widersprüchen und stimmt ab, wer Gartenverbot bekommt. Redet miteinander, am besten im Voice-Chat.',
  ],
  rules: [
    {
      title: 'Wer lügt?',
      items: [
        'Hat jemand an einer Parzelle niemanden gehört, obwohl ein anderer dort gegossen haben will? Dann lügt einer von beiden.',
        '<b>Nachbarin und Imkerin</b> werden nie bemerkt. Waren sie an einer Parzelle, an der sonst niemand gehört wurde, ist das kein Widerspruch.',
        'Jede Nacht raschelt irgendwo ein <b>Igel</b>. Wer dort gießt, hält ihn für einen Menschen.',
      ],
    },
    {
      title: 'Gartenverbot und Kündigung',
      items: [
        'Wer die meisten Stimmen bekommt, hat <b>eine Nacht Gartenverbot</b>. Beim <b>zweiten Mal</b> wird die Parzelle gekündigt und die Rolle aufgedeckt.',
        'Ein Verbot ist auch ein Test: Wird trotzdem gegraben, war es die Person nicht.',
        'Trifft die Kündigung jemand Unschuldigen, verwildert der Garten. Das zählt für die Maulwürfe. Mitspielen darf man trotzdem weiter.',
      ],
    },
    {
      title: 'Wer gewinnt?',
      items: [
        'Die <b>Kolonie</b> gewinnt, wenn allen Maulwürfen gekündigt ist oder sie bis zur Gartenschau nach der 8. Nacht durchhält.',
        'Die <b>Maulwürfe</b> gewinnen, wenn genug Gärten verwüstet sind: 3, ab sieben Leuten 4.',
      ],
    },
    {
      title: 'Gut zu wissen',
      items: [
        'Wer die Runde eröffnet, wählt die besonderen Rollen. Ist die Nachbarin gewählt, gibt es mindestens eine. Ob es eine zweite oder einen Platzwart gibt, weiß niemand. Sind mehr Rollen gewählt, als Platz haben, entscheidet das Los.',
        'Zwei Maulwürfe kennen sich und graben nur gemeinsam: Hat einer Gartenverbot, wartet der andere.',
        'Verliert jemand die Verbindung, übernimmt nach 20 Sekunden ein Computerspieler, bis die Person zurück ist. Was er ausgesagt hat, gilt.',
      ],
    },
  ],
  rolesTitle: 'Alle Rollen',
  roleRules: {
    mole: 'verwüstet nachts eine Parzelle und riecht, wer noch dort war.',
    gardener: 'gießt eine Parzelle und hört, ob noch jemand dort ist.',
    neighbour: 'beobachtet eine Parzelle und erkennt höchstens eine Person, die dort war.',
    warden: 'bewacht eine Parzelle. Dort kann niemand graben oder klauen.',
    thief:
      'gehört zur Kolonie, klaut aber Gartenzwerge. Gewinnt zusätzlich, wenn die Kolonie gewinnt, genug Zwerge geklaut sind und es nie Gartenverbot gab.',
    beekeeper:
      'stellt jede Nacht einen Bienenstock auf, und der bleibt stehen. Morgens erfahren alle, wie viele Leute zu den Bienen kamen. Imkerin, Nachbarin und Igel zählen nicht mit.',
  } satisfies Record<Role, string>,

  lobby: 'Wer macht mit?',
  invite: 'Einladung kopieren',
  copied: 'Kopiert',
  inviteText: (link: string) => `Komm in unsere Kleingartenkolonie: ${link}`,
  size: 'Plätze',
  freePlaces: (n: number) =>
    n === 1
      ? 'Noch 1 Platz frei. Beim Start übernimmt ihn der Computer.'
      : `Noch ${n} Plätze frei. Beim Start übernimmt sie der Computer.`,
  botNote: 'Computerspieler stimmen ab, reden aber nicht.',
  garden: {
    design: 'Gestalten',
    title: 'Dein Garten',
    roll: 'Würfeln',
    parts: { colour: 'Farbe', house: 'Haus', fence: 'Zaun', bed: 'Beet', extra: 'Extra' },
    colour: {
      red: 'Rot',
      blue: 'Blau',
      yellow: 'Gelb',
      purple: 'Lila',
      green: 'Grün',
      pink: 'Rosa',
      brown: 'Braun',
      white: 'Weiß',
    },
    house: { cabin: 'Laube', leanTo: 'Pultdach', wagon: 'Bauwagen', aFrame: 'Spitzhütte' },
    fence: { pickets: 'Latten', lattice: 'Jägerzaun', hedge: 'Hecke', wall: 'Mauer' },
    bed: {
      cabbages: 'Kohl',
      carrots: 'Möhren',
      sunflowers: 'Sonnenblumen',
      tomatoes: 'Tomaten',
      pumpkins: 'Kürbisse',
      tulips: 'Tulpen',
    },
    extra: {
      none: 'Nichts',
      tree: 'Apfelbaum',
      scarecrow: 'Vogelscheuche',
      pinwheel: 'Windrad',
      washing: 'Wäscheleine',
      parasol: 'Sonnenschirm',
    },
  } satisfies GardenTexts,
  bot: 'Computer',
  remove: (name: string) => `${name} entfernen`,
  meetingLength: 'Vereinstreffen',
  minutes: (n: number) => `${n} Min.`,
  specialRoles: 'Besondere Rollen',
  noSpecialRoles: 'Keine, nur Maulwürfe und Gartenfreunde.',
  rolesHint: (n: number) =>
    `Bei eurer Runde sind höchstens ${n} dabei. Sind mehr gewählt, entscheidet das Los.`,
  tooManyRoles: (chosen: number, places: number, people: number) =>
    `${chosen} Rollen gewählt, aber bei ${people} Leuten spielen nur ${places} davon mit. Das Los entscheidet.`,
  neighbourStays: 'Die Nachbarin ist sicher dabei.',
  difficulty: (people: number) =>
    `Für die Kolonie zu ${['viert', 'fünft', 'sechst', 'siebt', 'acht'][people - 4]}:`,
  levels: {
    easy: 'leicht',
    medium: 'ausgeglichen',
    hard: 'schwer',
    veryHard: 'sehr schwer',
  } satisfies Record<Level, string>,
  difficultyHint: 'Geschätzt aus Spielen zwischen Computerspielern.',
  optional: {
    neighbour: 'Eine ist sicher dabei, vielleicht auch zwei.',
    warden: 'Vielleicht ist einer dabei.',
    thief:
      'Unschuldig, aber mit Grund zu lügen. Macht es der Kolonie schwerer und braucht die Nachbarin.',
    beekeeper: 'Ihre Bienen zählen, wie viele Leute an einer Parzelle waren.',
  } satisfies Record<OptionalRole, string>,
  possibleRoles: (names: string[]) => `In dieser Runde möglich: ${and(names)}.`,
  begin: 'Spiel beginnen',
  imReady: 'Ich bin bereit',
  isReady: 'bereit',
  waitForHost: (name: string) => `${name} beginnt das Spiel.`,
  leave: 'Runde verlassen',
  you: 'du',
  offline: 'weg',
  standIn: 'Computer vertritt',
  soundOn: 'Ton und Vibration: an',
  soundOff: 'Ton und Vibration: aus',

  roles: {
    mole: 'Maulwurf',
    neighbour: 'Nachbarin am Fenster',
    warden: 'Platzwart',
    gardener: 'Gartenfreund',
    thief: 'Gartenzwerg-Dieb',
    beekeeper: 'Imkerin',
  } satisfies Record<Role, string>,
  roleTexts: {
    mole: 'Nachts verwüstest du eine Parzelle und riechst, wer noch dort war. Am Tag warst du es natürlich nicht.',
    neighbour:
      'Nachts beobachtest du eine Parzelle und erkennst höchstens eine Person, die dort war. Dich selbst sieht niemand.',
    warden:
      'Nachts bewachst du eine Parzelle. Dort kann niemand graben. Zweimal hintereinander dieselbe geht nicht.',
    gardener:
      'Nachts gießt du eine Parzelle und hörst, ob noch jemand dort ist. Es könnte aber auch der Igel sein.',
    thief:
      'Du gehörst zur Kolonie, klaust nachts aber Gartenzwerge. In jedem Garten steht einer. Am Morgen sehen alle, wo er fehlt.',
    beekeeper:
      'Jede Nacht stellst du an einer Parzelle einen Bienenstock auf, und der bleibt stehen. Morgens erfahren alle, wie viele Leute zu den Bienen kamen. Dich selbst sieht niemand.',
  } satisfies Record<Role, string>,
  colonyGoal: (nights: number) =>
    `Die Kolonie gewinnt, wenn allen Maulwürfen gekündigt ist oder sie ${nights} Nächte durchhält.`,
  moleGoal: (n: number) => `Die Maulwürfe gewinnen, wenn ${n} Gärten verwüstet sind.`,
  thiefGoal: (n: number) =>
    `Du gewinnst zusätzlich, wenn die Kolonie gewinnt, du ${n} Zwerge hast und nie Gartenverbot bekommst.`,
  yourRole: 'Deine Rolle',
  secret: 'Behalte deine Rolle für dich.',
  mate: (name: string) => `${name} ist auch ein Maulwurf. Ihr grabt nur gemeinsam.`,
  understood: 'Verstanden',
  waitingFor: (names: string[]) => `Warten auf ${and(names)}`,
  waitingForMany: (n: number) => `Warten auf ${n} Leute`,

  night: (n: number) => `Nacht ${n}`,
  nightTasks: {
    mole: 'Welche Parzelle gräbst du um?',
    neighbour: 'Welche Parzelle beobachtest du?',
    warden: 'Welche Parzelle bewachst du?',
    gardener: 'Welche Parzelle gießt du?',
    thief: 'Wo klaust du einen Zwerg?',
    beekeeper: 'Wo stellst du Bienen auf?',
  } satisfies Record<Role, string>,
  dismissedMole: 'Graben darfst du nicht mehr. Aber du kannst noch durch die Kolonie schleichen.',
  stayHome: 'Heute nirgendwohin',
  mateGoes: (plot: string) => `${plot}: Dorthin will der andere Maulwurf.`,
  mateStays: 'Der andere Maulwurf bleibt heute im Bau.',
  mateBanned: 'Der andere Maulwurf hat Gartenverbot. Heute wird nicht gegraben.',
  done: 'Fertig',
  isDone: 'Fertig. Du kannst es dir noch anders überlegen.',
  bannedNight: 'Du hast Gartenverbot und bleibst heute zu Hause.',
  blocked: 'letzte Nacht bewacht',
  chosen: 'dein Ziel',
  mateMark: 'Ziel des anderen Maulwurfs',
  isMate: 'auch Maulwurf',

  meeting: (n: number) => `Vereinstreffen, Tag ${n}`,
  news: {
    dug: (plot: string) => `Heute Nacht wurde umgegraben: ${plot}.`,
    chased: (plot: string) => `Der Platzwart hat einen Maulwurf vertrieben. Parzelle: ${plot}.`,
    quiet: 'Heute Nacht blieb es ruhig.',
  },
  stolen: (plot: string) => `Ein Gartenzwerg fehlt. Parzelle: ${plot}.`,
  gnomeGone: 'Zwerg weg',
  hive: 'Bienenstock',
  beesCounted: (counts: string) => `So viele Leute kamen zu den Bienen. ${counts}`,
  beesAt: (n: number) => `Bienen: ${n}`,
  bannedThen: (name: string) => `${name} hatte Gartenverbot.`,
  onlyYou: 'Nur du weißt:',
  report: {
    home: 'Du warst zu Hause und hast nichts erfahren.',
    watered: (plot: string, heard: boolean) =>
      `Du hast gegossen. Parzelle: ${plot}. ${heard ? 'Da war noch jemand, oder der Igel.' : 'Sonst war niemand dort.'}`,
    watched: (plot: string, who: string | null) =>
      `Du hast eine Parzelle beobachtet: ${plot}. ${who === null ? 'Dort war niemand.' : `Dort hast du jemanden erkannt: ${who}.`}`,
    guarded: (plot: string) => `Du hast aufgepasst. Parzelle: ${plot}.`,
    bees: (plot: string) => `Du hast einen Bienenstock aufgestellt. Parzelle: ${plot}.`,
    stole: (plot: string, got: boolean) =>
      got
        ? `Du hast den Gartenzwerg geklaut. Parzelle: ${plot}.`
        : `Du wolltest einen Zwerg klauen. Parzelle: ${plot}. Er war schon weg, oder der Platzwart hat aufgepasst.`,
    mole: (plot: string, who: string | null) =>
      `Du warst auf dieser Parzelle: ${plot}. ${who === null ? 'Sonst hast du dort niemanden gerochen.' : `Dort hast du auch jemanden gerochen: ${who}.`}`,
  },

  claims: 'Was sagst du aus?',
  claimsHint: 'Alle legen sich gleichzeitig fest. Danach seht ihr, was die anderen gesagt haben.',
  moleHint: 'Denk dir etwas aus. Pass auf, wer dir widersprechen könnte.',
  thiefHint:
    'Du kannst gestehen oder dir etwas ausdenken. Mit Gartenverbot ist dein Extrasieg weg.',
  sayTruth: 'Genau so aussagen',
  sayOther: 'Etwas anderes sagen',
  saySomething: 'So aussagen',
  sayNothing: 'Nichts sagen',
  said: 'Deine Aussage steht.',
  noClaim: 'Du musst heute nichts aussagen.',
  iDid: 'Ich habe …',
  acts: {
    watered: 'gegossen',
    watched: 'beobachtet',
    guarded: 'aufgepasst',
    stole: 'einen Zwerg geklaut',
    bees: 'Bienen aufgestellt',
    home: 'zu Hause geschlafen',
  },
  where: 'Wo?',
  heardWhat: 'War noch jemand dort?',
  sawWhom: 'Wen hast du erkannt?',
  heardNobody: 'Niemand',
  heardSomebody: 'Jemand',
  statements: 'Aussagen',
  unnoticed: (names: string[]) => `Diese Rollen werden nie bemerkt: ${and(names)}.`,
  maybeHedgehog: 'Wer jemanden gehört hat, hat vielleicht nur den Igel gehört.',
  at: (plot: string) => `Parzelle: ${plot}`,
  elsewhere: 'Ohne Parzelle',
  statement: {
    home: 'war zu Hause',
    silent: 'sagt nichts',
    watered: (heard: boolean): string =>
      heard ? 'hat gegossen und jemanden gehört' : 'hat gegossen und niemanden gehört',
    watched: (who: string | null) =>
      who === null ? 'hat zugesehen: niemand da' : `hat zugesehen und jemanden erkannt: ${who}`,
    guarded: 'hat aufgepasst',
    stole: 'will nur einen Zwerg geklaut haben',
    bees: 'hat Bienen aufgestellt',
  },
  lied: 'gelogen',
  hedgehog: (plot: string) => `Der Igel war hier: ${plot}.`,

  vote: 'Wer bekommt Gartenverbot?',
  voteHint: 'Beim zweiten Mal folgt die Kündigung.',
  nobody: 'Niemand',
  noVote: 'Maulwürfe mit Kündigung dürfen nicht mehr abstimmen. Mitreden schon.',
  warned: 'einmal verwarnt',
  banned: 'Gartenverbot',
  dismissed: 'gekündigt',
  votesFor: (n: number) => (n === 1 ? '1 Stimme' : `${n} Stimmen`),
  hasVotedNobody: 'für niemand',

  verdict: 'Beschluss',
  verdictNone: 'Ihr konntet euch nicht einigen. Niemand bekommt Gartenverbot.',
  verdictBan: (name: string) => `${name} hat für die nächste Nacht Gartenverbot.`,
  verdictDismissed: (name: string, role: string, mole: boolean) =>
    mole
      ? `Kündigung für ${name}. Volltreffer: ${role}!`
      : `Kündigung für ${name}. Leider unschuldig: ${role}. Der Garten verwildert.`,
  votes: 'Stimmen',
  toNight: 'Gute Nacht',

  ruined: (n: number, limit: number) => `${n} von ${limit} Gärten verwüstet`,
  moles: (n: number) => (n === 1 ? '1 Maulwurf' : `${n} Maulwürfe`),
  plotRuined: 'verwüstet',
  plotVacated: 'geräumt',
  plotOf: (name: string) => `Parzelle von ${name}`,
  protocol: 'Protokoll',

  won: { colony: 'Die Kolonie ist gerettet', moles: 'Alles umgegraben' },
  wonText: {
    colony: 'Die Maulwürfe haben verloren.',
    moles: 'Die Maulwürfe haben gewonnen.',
  },
  thiefEnd: (name: string, won: boolean) =>
    won
      ? `${name} gewinnt zusätzlich, mit geklauten Zwergen und ohne ein einziges Gartenverbot.`
      : `${name} hat als Gartenzwerg-Dieb keinen Extrasieg geschafft.`,
  whoWasWho: 'Wer war wer?',
  whatHappened: 'Was wirklich geschah',
  moved: (name: string, plot: string | null) =>
    plot === null ? `${name}: nirgendwo` : `${name} → ${plot}`,
  own: 'eigene Parzelle',
  again: 'Noch eine Runde',

  changelog: {
    title: 'Was ist neu?',
    deeper: 'Je tiefer, desto älter.',
    back: 'Zurück',
    unread: 'Ungelesen',
    unreadCount: (n: number) => `${n} ungelesen`,
    today: 'Heute',
    yesterday: 'Gestern',
    newer: 'Neuere',
    older: 'Ältere',
    page: (n: number, all: number) => `Seite ${n} von ${all}`,
  },
  update: { text: 'Es gibt eine neue Version.', reload: 'Neu laden' },
  legal: { imprint: 'Impressum', privacy: 'Datenschutz' },
};
export default de;
export type Texts = typeof de;
