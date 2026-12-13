import type { Player } from '../types/game';

const teams = ['Rävarna', 'Hajarna', 'Ugglorna', 'Getingarna', 'Vargarna', 'Björnarna'];
export const teamName = (index: number, count: number) => teams[index % count];
export const prompts = [
  'har sagt ”jag är på väg” medan de fortfarande satt i soffan?',
  'skulle låta laget välja deras frisyr för 5 000 kronor?',
  'har missat sin hållplats för att de somnat?',
  'kan sjunga hela första versen av en låt av ABBA?',
  'skulle ställa upp i ett dejtingprogram om en kompis också var med?',
  'har vinkat tillbaka till någon som vinkade till personen bakom?',
  'skulle hellre ge upp kaffe än musik i en månad?',
  'har ätit kall pizza till frukost den senaste månaden?',
  'skulle byta mobil med personen till vänster i en timme?',
  'har spelat luftgitarr framför en spegel?',
  'har gått in i en glasdörr?',
  'skulle kunna namnge alla i rummet med efternamn?',
  'skulle boka en resa i morgon utan att veta destinationen?',
  'har råkat skicka en skärmdump till personen den handlade om?',
  'skulle välja en privat kock framför en egen chaufför?',
  'har en oläst notis som är över en vecka gammal?',
  'skulle ta mikrofonen först på en karaokekväll?',
  'har låtsats förstå reglerna till ett spel och chansat?',
  'har köpt en konsertbiljett utan att kunna en enda låt?',
  'skulle välja att kunna prata med djur framför att kunna flyga?',
];
export const quizRounds = 5;

export interface Quiz {
  id: string;
  deck: number[];
  round: number;
  size: number;
  teams: Record<string, string>;
  scores: Record<string, number>;
  guesses: Record<string, number>;
  yes: number;
  result: null | { guesses: Record<string, number>; winners: string[] };
}

export function startQuiz(players: Player[], count: number): Quiz {
  const deck = prompts.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const groups = count >= 2 && count <= Math.min(teams.length, players.length)
    ? Object.fromEntries(players.map((p, i) => [p.id, teamName(i, count)])) : {};
  return {
    id: crypto.randomUUID(), deck, round: 1, size: players.length, teams: groups,
    scores: {}, guesses: {}, yes: 0, result: null,
  };
}

export type QuizMove = { type: 'vote'; yes: boolean; guess: number } | { type: 'skip' | 'show' | 'next' };
export const questionId = (q: Quiz) => q.id + '-' + q.round + '-' + q.deck[0];

// Store the total, never an individual's yes/no. A vote counts for the round
// even if that phone leaves. Next round uses the new player count.
export function quizMove(q: Quiz, move: QuizMove, uid: string, host: boolean, players: Player[]) {
  if (!players.some(p => p.id === uid)) throw new Error('Du är inte med i rummet.');
  if (move.type === 'vote') {
    if (q.result || uid in q.guesses) throw new Error('Svaret är redan låst.');
    if (!Number.isInteger(move.guess) || move.guess < 0 || move.guess > q.size) throw new Error('Ogiltig gissning.');
    const next = { ...q, guesses: { ...q.guesses, [uid]: move.guess }, yes: q.yes + Number(move.yes) };
    return players.every(p => p.id in next.guesses) ? reveal(next) : next;
  }
  if (!host) throw new Error('Bara värden kan göra det.');
  if (move.type === 'show' && !q.result) return reveal(q);
  if ((move.type === 'skip' && !q.result && !Object.keys(q.guesses).length) ||
      (move.type === 'next' && q.result && q.round < quizRounds)) {
    const deck = q.deck.slice(1);
    if (move.type === 'skip') deck.push(q.deck[0]);
    return { ...q, id: crypto.randomUUID(), deck, size: players.length, round: q.round + Number(move.type === 'next'),
      guesses: {}, yes: 0, result: null };
  }
  throw new Error('Frågan har redan ändrats.');
}

function reveal(q: Quiz): Quiz {
  const groups: Record<string, number[]> = {};
  for (const [id, n] of Object.entries(q.guesses)) (groups[q.teams[id] ?? id] ??= []).push(n);
  if (Object.keys(q.guesses).length < 2) throw new Error('Vänta på minst två svar.');
  const guesses = Object.fromEntries(Object.entries(groups).map(([id, values]) =>
    [id, values.reduce((a, b) => a + b, 0) / values.length]));
  // Compare exact team averages. Allow for floating-point noise on symmetric ties.
  const closest = Math.min(...Object.values(guesses).map(n => Math.abs(n - q.yes)));
  const winners = Object.keys(guesses).filter(key => Math.abs(guesses[key] - q.yes) <= closest + 1e-10);
  const scores = { ...q.scores };
  for (const key of winners) scores[key] = (scores[key] ?? 0) + 1;
  return { ...q, scores, result: { guesses, winners } };
}
