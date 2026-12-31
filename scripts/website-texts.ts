/* What softcapgames.com says about the game, see scripts/website.ts. The names of the roles and the title
   come from the game itself. */
import type { LanguageId } from '../src/lang/index.ts';
import type { Skin } from '../src/skin.ts';

interface Entry {
  title: string;
  text: string;
}
interface Picture {
  alt: string;
  caption: string;
}
interface WebsiteTexts {
  text: string;
  /* The first one is on the tile, so it is the genre */
  facts: string[];
  /* One for each garden in scripts/website.ts, so eight at most */
  features: Entry[];
  featuresTitle: string;
  roundTitle: string;
  main: string;
  scene: string;
  night: Picture;
  claims: Picture;
  meeting: Picture;
  roles: Entry & { always: string; optional: string };
  garden: Entry & { designer: string; plot: string };
  looks: Entry & Record<Skin, string>;
}

export const WEBSITE: Record<LanguageId, WebsiteTexts> = {
  en: {
    text: 'One of you digs up the allotments at night. At the club meeting, nobody did it. A party game about lying, similar to Werewolf, but nobody drops out and nobody has to be the narrator.',
    facts: [
      'Party game about lying',
      '4 to 8 people, each on their own device',
      'Best with a voice chat or in one room',
      'Two to six minutes of arguing per day',
    ],
    features: [
      {
        title: 'Everyone has something to do at night',
        text: 'The mole wrecks a garden, the neighbour watches, the warden stands guard, the beekeeper puts up a hive, and whoever waters pricks up their ears.',
      },
      {
        title: 'Not every liar is a mole',
        text: 'The gnome thief belongs to the colony, but has something to hide. They win as well if nobody ever bans them.',
      },
      {
        title: 'All statements at the same time',
        text: 'In the morning everyone says where they were. The mole has to lie without knowing who will contradict it.',
      },
      {
        title: 'Nobody drops out',
        text: 'Whoever is voted out is only banned for one night. Even without a plot you keep playing and talking.',
      },
      {
        title: 'Not every noise is a mole',
        text: 'Every night a hedgehog rustles somewhere. Whoever waters there takes it for a person.',
      },
      {
        title: 'No account, no installation',
        text: 'One of you opens a round and sends the others the link or the four letters of its code.',
      },
      {
        title: 'Computer players fill up',
        text: 'They vote but do not talk. That is enough to look at the game on your own.',
      },
      {
        title: 'Your own garden',
        text: 'Colour, house, fence, bed and an extra: before the round, you design your plot yourself.',
      },
    ],
    featuresTitle: 'Eight plots, one suspicion',
    roundTitle: 'How a round goes',
    main: 'Start screen: a mole with a straw hat looks out of its hill, next to it sits a startled hedgehog, behind them the allotments at dusk.',
    scene:
      'The allotments in the moonlight, with colourful houses behind a fence. A mole with a straw hat looks out of its hill, next to it sits a startled hedgehog.',
    night: {
      alt: 'Night 1: the mole has chosen the plot of Günther, the moon shows the time left.',
      caption: 'At night everyone secretly goes to a plot',
    },
    claims: {
      alt: 'The garden of Günther is dug up. The player puts together a statement.',
      caption: 'In the morning everyone makes a statement, true or not',
    },
    meeting: {
      alt: 'Club meeting: all statements, sorted by plot.',
      caption: 'At the club meeting you look for the contradiction',
    },
    roles: {
      title: 'Six roles',
      text: 'Moles and gardeners are always there. You can add four special roles before the round. The game does not say whether all of them are really playing.',
      always: 'always there',
      optional: 'can be added',
    },
    garden: {
      title: 'Your own garden',
      text: 'Choose the colour, house, fence, bed and an extra, for example an apple tree or a scarecrow. Or let the dice decide. Every colour is only there once, and your name has the colour of your house everywhere.',
      designer:
        'Designing the own garden in the lobby: a yellow wagon with pumpkins, and an apple tree as the extra.',
      plot: 'A garden at night, designed by a player',
    },
    looks: {
      title: 'Three looks to choose from',
      text: 'Everyone chooses the look for their own device. It does not change the game.',
      moonlight: 'Starry sky, bright windows and paper cards',
      noticeboard: 'Enamel sign, pinned notes and stamps',
      underground: 'A cut through the soil with tunnels and roots',
    },
  },
  de: {
    text: 'Einer von euch gräbt nachts die Kleingärten um. Beim Vereinstreffen will es keiner gewesen sein. Ein Partyspiel übers Lügen, ähnlich wie Werwolf, aber niemand scheidet aus und niemand muss den Erzähler machen.',
    facts: [
      'Partyspiel übers Lügen',
      '4 bis 8 Leute, jeder am eigenen Gerät',
      'Am besten mit Voice-Chat oder in einem Raum',
      'Zwei bis sechs Minuten Streit pro Tag',
    ],
    features: [
      {
        title: 'Nachts haben alle etwas zu tun',
        text: 'Der Maulwurf verwüstet einen Garten, die Nachbarin beobachtet, der Platzwart bewacht, die Imkerin stellt Bienen auf, und wer gießt, spitzt die Ohren.',
      },
      {
        title: 'Nicht jeder Lügner ist ein Maulwurf',
        text: 'Der Gartenzwerg-Dieb gehört zur Kolonie, hat aber etwas zu verbergen. Er gewinnt zusätzlich, wenn er nie Gartenverbot bekommt.',
      },
      {
        title: 'Alle Aussagen gleichzeitig',
        text: 'Am Morgen sagt jeder, wo er war. Der Maulwurf muss lügen, ohne zu wissen, wer ihm widerspricht.',
      },
      {
        title: 'Niemand scheidet aus',
        text: 'Wer die meisten Stimmen bekommt, hat nur eine Nacht Gartenverbot. Auch ohne Parzelle spielst und redest du weiter mit.',
      },
      {
        title: 'Nicht jedes Rascheln ist ein Maulwurf',
        text: 'Jede Nacht raschelt irgendwo ein Igel. Wer dort gießt, hält ihn für einen Menschen.',
      },
      {
        title: 'Kein Konto, keine Installation',
        text: 'Einer eröffnet die Runde und schickt den anderen den Link oder die vier Buchstaben des Codes.',
      },
      {
        title: 'Computerspieler füllen auf',
        text: 'Sie stimmen ab, reden aber nicht. Das reicht, um das Spiel allein anzusehen.',
      },
      {
        title: 'Dein eigener Garten',
        text: 'Farbe, Haus, Zaun, Beet und ein Extra: Vor der Runde gestaltest du deine Parzelle selbst.',
      },
    ],
    featuresTitle: 'Acht Parzellen, ein Verdacht',
    roundTitle: 'So läuft eine Runde',
    main: 'Startbildschirm: Ein Maulwurf mit Strohhut schaut aus seinem Hügel, daneben sitzt ein erschrockener Igel, dahinter die Kleingärten in der Dämmerung.',
    scene:
      'Die Kleingärten im Mondlicht, mit bunten Häusern hinter einem Zaun. Ein Maulwurf mit Strohhut schaut aus seinem Hügel, daneben sitzt ein erschrockener Igel.',
    night: {
      alt: 'Nacht 1: Der Maulwurf hat die Parzelle von Günther gewählt, der Mond zeigt die übrige Zeit.',
      caption: 'Nachts geht jeder heimlich zu einer Parzelle',
    },
    claims: {
      alt: 'Der Garten von Günther ist umgegraben. Der Spieler stellt seine Aussage zusammen.',
      caption: 'Am Morgen sagt jeder aus, ob wahr oder nicht',
    },
    meeting: {
      alt: 'Vereinstreffen: alle Aussagen, nach Parzellen sortiert.',
      caption: 'Beim Vereinstreffen sucht ihr den Widerspruch',
    },
    roles: {
      title: 'Sechs Rollen',
      text: 'Maulwurf und Gartenfreunde sind immer dabei. Vier besondere Rollen könnt ihr vor der Runde dazuschalten. Ob sie wirklich alle mitspielen, verrät das Spiel nicht.',
      always: 'immer dabei',
      optional: 'zum Dazuschalten',
    },
    garden: {
      title: 'Dein eigener Garten',
      text: 'Such dir Farbe, Haus, Zaun, Beet und ein Extra aus, zum Beispiel einen Apfelbaum oder eine Vogelscheuche. Oder lass den Würfel entscheiden. Jede Farbe gibt es nur einmal, und dein Name steht überall in der Farbe deines Hauses.',
      designer:
        'Der eigene Garten wird in der Lobby gestaltet: ein gelber Bauwagen mit Kürbissen und einem Apfelbaum als Extra.',
      plot: 'Ein Garten bei Nacht, von einem Spieler gestaltet',
    },
    looks: {
      title: 'Drei Looks zur Wahl',
      text: 'Jeder wählt den Look für das eigene Gerät. Am Spiel ändert er nichts.',
      moonlight: 'Sternenhimmel, helle Fenster und Karten aus Papier',
      noticeboard: 'Emailschild, angepinnte Zettel und Stempel',
      underground: 'Ein Schnitt durch die Erde mit Gängen und Wurzeln',
    },
  },
};
