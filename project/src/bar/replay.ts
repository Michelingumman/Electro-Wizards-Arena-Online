import { shuffle } from './cards';

// Only indexes in our published decks survive a match. Never store names, notes or votes here.
export const piles = [
  'drink',
  'night',
  'who',
  'count',
  'active',
  'chant',
  'pour',
  'style',
  'host',
  'team',
  'win',
] as const;
type Pile = (typeof piles)[number];
export type History = { run: number; seen: Partial<Record<Pile, number[]>> };
const historyKey = 'bar:decks:1';

export function nextHistory(previous?: History): History {
  const history: History = { run: Number.isSafeInteger(previous?.run) ? previous!.run + 1 : 0, seen: {} };
  for (const key of piles) {
    const ids = previous?.seen?.[key];
    if (Array.isArray(ids)) history.seen[key] = [...new Set(ids.filter(Number.isInteger))].slice(-256);
  }
  return history;
}

export function storedHistory(): History | undefined {
  try {
    return JSON.parse(localStorage.getItem(historyKey) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}
export function keepHistory(history: History) {
  try {
    localStorage.setItem(historyKey, JSON.stringify(history));
  } catch {
    // The room still retains its own history for rematches.
  }
}

// Prefer unseen entries. Mixing the oldest quarter keeps a depleted pile
// from looping through the exact sequence of the first few matches.
export function dealFresh(history: History, key: Pile, pool: number[], count: number) {
  const seen = history.seen[key] ?? [];
  const allowed = new Set(pool);
  const fresh = shuffle(pool.filter((n) => !seen.includes(n)));
  const selected = fresh.slice(0, count);
  if (selected.length < count) {
    const need = count - selected.length;
    const oldest = seen.filter((n) => allowed.has(n)).slice(0, Math.max(need, Math.ceil(pool.length / 4)));
    selected.push(...shuffle(oldest).slice(0, need));
  }
  history.seen[key] = [...seen.filter((n) => !selected.includes(n)), ...selected];
  return selected;
}

export function nextIndex(history: History, key: Pile, size: number) {
  return dealFresh(
    history,
    key,
    Array.from({ length: size }, (_, i) => i),
    1,
  )[0];
}

export const styles = [
  'Beskriv ordet utan att säga det eller de tre tabuorden.',
  'Sälj in ordet som i en usel tv-reklam. Undvik tabuorden.',
  'Beskriv ordet som en sportkommentator. Undvik tabuorden.',
  'Ge en ledtråd i taget med ett enda ord. Undvik tabuorden.',
  'Beskriv ordet som om du försökte förklara det för en utomjording. Undvik tabuorden.',
  'Håll ett kärlekstal till ordet. Undvik tabuorden.',
];

export const rituals = {
  host: [
    ['CSN-skålen', '{namn} ropar ”För bidraget!” Alla svarar ”Och för lånet!”'],
    ['Kvällens lösenord', '{namn} hittar på ett ord för ”skål”. Alla testar det i kör.'],
    ['Nattbussen', '{namn} ropar ”Sista bussen!” Alla svarar ”Vi går hem!”'],
    ['Öloperan', '{namn} sjunger ”Skål!” Hela bordet svarar en oktav högre.'],
    ['Vem betalar?', '{namn} ropar ”Vem tar notan?” Alla svarar ”Mitt framtida jag!”'],
    ['Viskleken', '{namn} viskar en skål. Bordet svarar med världens tystaste jubel.'],
  ],
  team: [
    ['Nachspiel i Oslo', '{namn} skålar för laget på norska. Härma dialekten!'],
    ['Tacktal', '{namn} tackar en sak på bordet för segern i livet. Skåla för den!'],
    ['Kunglig skål', '{namn} dubbar en lagkamrat till riddare av baren. Höj glasen!'],
    ['Ny tradition', '{namn} hittar på en skålgest. Laget gör likadant.'],
    ['Krogpoesi', '{namn} rimmar på ”bar”. Resten fyller i och skålar.'],
    ['Turistskålen', '{namn} skålar på ett påhittat språk. Laget översätter.'],
  ],
  win: [
    ['Segerskålen', 'Höj glasen och sjung ”{namn}!” som en fotbollsklack.'],
    ['Stående ovationer', 'Applådera med två fingrar och skåla för {namn} som på en fin golfklubb.'],
    ['En ny klassiker', 'Döp en drink efter {namn}. Skåla för husets nya special!'],
    ['Final i slow motion', 'Skåla för {namn} som i en repris av ett avgörande mål.'],
    ['Hedersgästerna', 'Ge {namn} en pampig titel. Skåla för den nya adeln!'],
    ['Sista extranumret', 'Gör vågen runt bordet. Avsluta med en skål för {namn}!'],
  ],
};

export function ritual(key: keyof typeof rituals, index: number, name: string) {
  const [title, line] = rituals[key][index] ?? rituals[key][0];
  return { title, line: line.replace('{namn}', () => name) };
}
