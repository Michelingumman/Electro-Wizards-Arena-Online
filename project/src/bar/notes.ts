import type { Bar } from './engine';
import type { Member, Setup } from './teams';
import { pick, shuffle } from './cards';

export const WRITE_MS = 60_000;
export const NOTE_LIMIT = 120;
export const cleanNote = (text: string) => text.trim().replace(/\s+/g, ' ');
export const validNote = (text: string) =>
  text === '' || (cleanNote(text).length >= 5 && text.length <= NOTE_LIMIT && /[\p{L}\p{N}]/u.test(text));

export type Letter = { author: string; text: string; after: number };
export type Mystery = Letter & { team: number; options: Member[] };

export function hasWritten(b: Bar, uid: string) {
  return Object.prototype.hasOwnProperty.call(b.notes, uid);
}

export function allWritten(b: Bar, s: Setup) {
  return s.teams.every(({ ids }) => ids.every((id) => hasWritten(b, id)));
}

// One writer per team before drawing a second. Only the chosen notes stay in the match.
export function closeInbox(b: Bar, s: Setup, now: number) {
  const pools = s.teams.map(({ ids }) => shuffle(ids.filter((id) => b.notes[id])));
  const slots = [0, pick([2, 3]), pick([5, 6])];
  const seen = new Set<string>();
  while (slots.length && pools.some((pool) => pool.length)) {
    for (const pool of shuffle(pools)) {
      if (!pool.length || !slots.length) continue;
      const author = pool.pop()!;
      const text = b.notes[author];
      const key = text.toLocaleLowerCase('sv-SE').replace(/[?!. ]+$/, '');
      if (seen.has(key)) continue;
      seen.add(key);
      b.letters.push({ author, text, after: slots.shift()! });
    }
  }
  b.notes = {};
  b.stage = 'serve';
  b.since = now;
}

export const bonusNext = (b: Bar) => b.letters?.[0]?.after === b.round;

export function openLetter(b: Bar, s: Setup, players: Member[], now: number) {
  const note = b.letters.shift()!;
  const team = s.teams.findIndex((t) => t.ids.includes(note.author));
  if (team < 0) return false;
  const options = shuffle(s.teams[team].ids).map((id) => ({
    id,
    name: players.find((player) => player.id === id)!.name,
  }));
  b.mystery = { ...note, team, options };
  for (const t of b.teams) {
    t.votes = {};
    t.gain = 0;
    delete t.locked;
  }
  b.stage = 'mystery';
  b.since = now;
  return true;
}

export function validGuess(b: Bar, team: number, uid: string, value: number) {
  return (
    !!b.mystery &&
    team !== b.mystery.team &&
    !Object.prototype.hasOwnProperty.call(b.teams[team].votes, uid) &&
    Number.isInteger(value) &&
    !!b.mystery.options[value]
  );
}

export function revealLetter(b: Bar, now: number) {
  const { team, author, options } = b.mystery!;
  let fooled = 0;
  b.teams.forEach((t, i) => {
    if (i === team) return;
    const votes = Object.values(t.votes);
    if (!votes.length) return;
    const counts = options.map((_, n) => votes.filter((v) => v === n).length);
    const highest = Math.max(...counts);
    const captain = t.votes[t.captain];
    t.locked = counts[captain] === highest ? captain : counts.indexOf(highest);
    if (options[t.locked].id === author) t.gain = 2;
    else fooled++;
  });
  b.teams[team].gain = Math.min(2, fooled);
  for (const t of b.teams) t.score += t.gain;
  b.log.push({ title: 'Vem skrev?', points: b.teams.map((t) => t.gain) });
  b.stage = 'unmask';
  b.since = now;
}
