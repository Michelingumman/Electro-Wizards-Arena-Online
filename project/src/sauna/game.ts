import { shuffle } from '../bar/cards';

export const types = ['Skål', 'Hytta', 'Bus'];
const decks = [
  [
    'Få någon att döpa kvällens första signaturdrink efter en lokal busshållplats.',
    'Få bordet att skåla för en pryl som ingen har skålat för tidigare.',
    'Få någon att recensera en dryck som en sommelier. Ordet ”fruktig” är förbjudet.',
    'Starta en skål där alla håller glaset i fel hand utan att du säger varför.',
    'Få två personer att skapa en hemlig hälsning med sina glas.',
    'Få någon att hålla ett högtidligt tacktal till den som tog med snacks.',
    'Övertyga någon om att hitta på ett norskt namn på en helt vanlig lager.',
    'Få en kompis att göra en jingel för en drink som bara finns i er fantasi.',
    'Låt två personer bli oense om vilket snacks som är bäst till en kall öl.',
    'Få någon att berätta historien om sin mest oväntade skål.',
    'Få tre personer att skåla helt ljudlöst som i en stumfilm.',
    'Få någon att komponera en snapsvisa om något som ligger på bordet.',
    'Få en vän att lansera kvällens drink som om den vore en ny mobiltelefon.',
    'Få två vänner att hitta på varsin slogan för samma ölunderlägg.',
  ],
  [
    'Få någon att vika en servett till en bastumössa åt en burk.',
    'Få en kompis att ge en kökspryl ett namn och utnämna den till bastuvakt.',
    'Bygg en liten norsk fjällstuga av saker från bordet. Få någon att flytta in en kapsyl.',
    'Få någon att rita en logga för kvällens fiktiva studentförening.',
    'Få en vän att sälja in soffan som en exklusiv hytta med sjöutsikt.',
    'Få två kompisar att enas om vad kvällens bastuklubb ska heta.',
    'Utse en vän till nattmatsminister. Få personen att presentera sin första reform.',
    'Skapa en ny bastutradition. Få minst två andra att testa den i vardagsrummet.',
    'Få någon att rita en karta från kylen till dansgolvet på en servett.',
    'Få en kompis att bygga en minibar åt en liten leksak eller maskot.',
    'Få någon att designa ett diplom till kvällens främsta soffhängare.',
    'Få minst två personer att göra en väderprognos för köket på norska.',
    'Få någon att uppfinna en skidlift mellan två stolar. En kapsyl ska åka med.',
    'Få en kompis att skriva en recension av utsikten från hallen på en servett.',
  ],
  [
    'Få två vänner att bilda en styrelse med dig. Fördela titlarna utan att avslöja uppdraget.',
    'Få minst tre personer att börja kalla dig för ett nytt smeknamn.',
    'Smyg in ”det där hände i Bergen” i ett samtal och få någon att fråga vad som hände.',
    'Få någon att avsluta en mening åt dig som om ni vore en gammal schlagerduo.',
    'Starta en debatt om huruvida en korv med bröd är en macka. Få två att välja sida.',
    'Få någon att ta en låtsasbeställning av dig på norska.',
    'Få en kompis att kommentera ett helt vardagligt ögonblick som en OS-final.',
    'Hitta på en regel för soffan och få en annan person att förklara den för en tredje.',
    'Övertala någon att hålla ett brandtal för att rädda den sista chipsbiten.',
    'Få två vänner att återskapa ett känt skivomslag med prylar från bordet.',
    'Få någon att starta allsång genom att bara nynna de tre första tonerna.',
    'Få två personer att börja applådera för en helt vanlig hushållssyssla.',
    'Få en vän att presentera två av era prylar som ett nyförlovat par.',
    'Få någon att försöka sälja en tom chipspåse på låtsasauktion.',
  ],
];
export const rituals = [
  [
    'Fjorden svarar',
    'Ena halvan ropar ”Skål för …” och pekar på en pryl. Andra halvan ger prylen ett norskt artistnamn. Skåla för stjärnan!',
  ],
  [
    'Kårens egen visa',
    'En person nynnar en känd melodi. Resten sjunger med. Enda tillåtna ordet är ”bastu”. Avsluta med er mäktigaste skål.',
  ],
  [
    'Dålig täckning',
    'Värden håller ett skåltal. När någon ropar ”tunnel!” måste talet fortsätta som pantomim tills nästa ”tunnel!”.',
  ],
  [
    'Köks-VM',
    'Utse en sportkommentator. Resten av ligan gör världens mest dramatiska skål i slow motion till direktsändningen.',
  ],
  [
    'Skålstafetten',
    'Bygg ett skåltal med ett ord per person. Den som står sist måste få slutet att rimma på ”Oslo”. Lycka till.',
  ],
  [
    'Hyttans nationalsång',
    'Välj ett ljud var från stugan. Värden dirigerar hela ligan som en orkester. När båda händerna åker upp skålar alla.',
  ],
  [
    'Kårvalet',
    'Två frivilliga får varsin kökspryl att kampanja för. Ett vallöfte var. Höj glaset för er nya ordförande!',
  ],
  [
    'Skål på export',
    'En person håller ett tal på påhittad norska. En annan simultantolkar till svenska. Skåla när tolken ger upp.',
  ],
  [
    'Vem är mest norsk?',
    'Peka samtidigt på den som hade klarat sig bäst som stugvärd i Lofoten. Vinnaren hälsar alla välkomna med en skål.',
  ],
];
export const milestones = [40, 70, 100];
export const missions = decks.flat();
export const capacity = 12;
const deckSize = decks[0].length;
export const category = (id: number) => Math.floor(id / deckSize);
const pile = (kind: number) => decks[kind].map((_, i) => kind * deckSize + i);
export type Guest = { id: string; name: string; cards: number[]; swapped: boolean };
export type Proof = {
  id: string;
  owner: string;
  card: number;
  clue: string;
  photo: boolean;
  options: number[];
  guesses: Record<string, number>;
};
export type Night = {
  host: string;
  stage: 'lobby' | 'play' | 'final';
  players: Guest[];
  album: Proof[];
  toasts: number[];
  stars: Record<string, string>;
};
export type Move =
  | { type: 'join'; name: string }
  | { type: 'start' }
  | { type: 'finish' }
  | { type: 'leave' }
  | { type: 'close' }
  | { type: 'change'; card: number }
  | { type: 'post'; card: number; clue: string; image?: string; id: string }
  | { type: 'guess'; id: string; choice: number }
  | { type: 'star' | 'remove'; id: string };
const tidy = (s: string) => s.trim().replace(/\s+/g, ' ');
function check(ok: unknown, msg = 'Det valet är låst.'): asserts ok {
  if (!ok) throw Error(msg);
}
export function heat(n: Night) {
  return Math.min(100, 20 + Math.floor((n.album.length * 40) / n.players.length));
}
export function newNight(id: string, name: string): Night {
  const n: Night = { host: id, stage: 'lobby', players: [], album: [], stars: {}, toasts: [] };
  move(n, id, { type: 'join', name });
  return n;
}
export function points(n: Night, id: string) {
  const mine = n.album.filter((p) => p.owner === id);
  const hits = n.album.filter((p) => p.guesses[id] === p.card).length;
  const hearts = Object.values(n.stars).filter((pid) => mine.some((p) => p.id === pid)).length;
  return { jobs: mine.length, hits, hearts, total: mine.length * 2 + hits };
}
export function move(n: Night, uid: string, a: Move) {
  const me = n.players.find((p) => p.id === uid);
  const host = n.host === uid;
  if (a.type === 'join') {
    check(!me && n.stage === 'lobby', 'Kvällen har redan startat.');
    const name = tidy(a.name);
    check(name && name.length <= 18, 'Välj ett smeknamn.');
    check(n.players.length < capacity, 'Fullt i stugan!');
    check(!n.players.some((p) => p.name.toLowerCase() === name.toLowerCase()), 'Namnet är upptaget.');
    n.players.push({ id: uid, name, cards: [], swapped: false });
    return;
  }
  check(me);
  if (a.type === 'close') {
    check(host);
    return;
  }
  if (a.type === 'leave') {
    check(!host);
    n.players = n.players.filter((p) => p !== me);
    n.album = n.album.filter((p) => p.owner !== uid);
    delete n.stars[uid];
    for (const p of n.album) delete p.guesses[uid];
  } else if (a.type === 'remove') {
    check(n.album.some((p) => p.id === a.id && (host || p.owner === uid)));
    n.album = n.album.filter((p) => p.id !== a.id);
  } else if (a.type === 'start') {
    check(host && n.stage === 'lobby' && n.players.length >= 3, 'Ni behöver vara minst tre.');
    n.stage = 'play';
    n.toasts = shuffle(rituals.map((_, i) => i)).slice(0, milestones.length);
    const hands = types.map((_, k) => shuffle(pile(k)));
    n.players.forEach((p, i) => {
      p.cards = hands.map((h) => h[i]);
    });
  } else {
    check(n.stage === 'play');
    if (a.type === 'finish') {
      check(host && n.album.length > 0);
      n.stage = 'final';
    } else if (a.type === 'change' || a.type === 'post') {
      const at = me.cards.indexOf(a.card);
      check(
        at !== -1 && !n.album.some((p) => p.owner === uid && p.card === a.card),
        'Det uppdraget är redan klart.',
      );
      const others = shuffle(pile(category(a.card)).filter((card) => card !== a.card));
      if (a.type === 'change') {
        check(!me.swapped);
        me.swapped = true;
        const fresh = others.find((card) => !n.players.some((p) => p.cards.includes(card)));
        check(fresh !== undefined);
        me.cards[at] = fresh;
      } else {
        const clue = tidy(a.clue);
        check((clue || a.image) && clue.length <= 85, 'Lägg till ett spår.');
        check(!n.album.some((p) => p.id === a.id));
        n.album.unshift({
          id: a.id,
          owner: uid,
          card: a.card,
          clue,
          photo: !!a.image,
          options: shuffle([a.card, ...others.slice(0, 2)]),
          guesses: {},
        });
      }
    } else {
      const post = n.album.find((p) => p.id === a.id);
      check(post && post.owner !== uid);
      if (a.type === 'guess') {
        check(post.options.includes(a.choice) && post.guesses[uid] === undefined, 'Du har redan gissat.');
        post.guesses[uid] = a.choice;
      } else if (a.type === 'star') {
        if (n.stars[uid] === post.id) delete n.stars[uid];
        else n.stars[uid] = post.id;
      }
    }
  }
  for (const [id, pid] of Object.entries(n.stars)) if (!n.album.some((p) => p.id === pid)) delete n.stars[id];
}

export function demoNight() {
  const n = newNight('demo', 'Du');
  for (const name of ['Liv', 'Axel', 'Signe']) move(n, name, { type: 'join', name });
  move(n, 'demo', { type: 'start' });
  n.players.forEach((p, i) => {
    p.cards = [[1, 3, 2, 4][i], deckSize + i, 2 * deckSize + [2, 0, 1, 3][i]];
  });
  const clues = [
    'Styrelsen är tillsatt. Jag blev kassör.',
    'En skvätt fjord och toner av grillchips.',
    'Den har nu fyra stjärnor på HyttAdvisor.',
  ];
  [2 * deckSize, 2, deckSize + 4].forEach((card, i) => {
    const p = n.players[i + 1];
    p.cards[category(card)] = card;
    move(n, p.id, { type: 'post', card, clue: clues[i], id: 'demo' + i });
  });
  return n;
}
