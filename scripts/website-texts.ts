/* What softcapgames.com says about the game, see scripts/website.ts. The names of the roles and the title
   come from the game itself. */
import type { LanguageId } from '../src/lang/index.ts';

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
  features: Entry[];
  main: string;
  night: Picture;
  claims: Picture;
  meeting: Picture;
  roles: Entry;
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
        text: 'The mole wrecks a garden, the neighbour watches from her window, the warden guards a plot, and gardeners prick up their ears while watering.',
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
    ],
    main: 'Start screen: a mole with a straw hat looks out of its hill, next to it sits a startled hedgehog, behind them the allotments at dusk.',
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
      title: 'Five roles',
      text: 'Before each round you choose which special roles may be there. Whether a warden or a second neighbour really is, nobody knows.',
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
        text: 'Der Maulwurf verwüstet einen Garten, die Nachbarin beobachtet vom Fenster aus, der Platzwart bewacht eine Parzelle, und die Gartenfreunde spitzen beim Gießen die Ohren.',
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
    ],
    main: 'Startbildschirm: Ein Maulwurf mit Strohhut schaut aus seinem Hügel, daneben sitzt ein erschrockener Igel, dahinter die Kleingärten in der Dämmerung.',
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
      title: 'Fünf Rollen',
      text: 'Vor jeder Runde wählt ihr, welche besonderen Rollen dabei sein dürfen. Ob es wirklich einen Platzwart oder eine zweite Nachbarin gibt, weiß niemand.',
    },
  },
};
