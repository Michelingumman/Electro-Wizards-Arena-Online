import { test, expect } from '@playwright/test';
import { balance, removeSeat } from '../src/bar/teams';
import { departure, due, final, play, startBar, token, type Act } from '../src/bar/engine';
import { readVotes } from '../src/bar/ballots';
import { WRITE_MS } from '../src/bar/notes';
import { type History } from '../src/bar/replay';

function room(teams = 2, seats = 2, previous?: History) {
  const members = Array.from({ length: teams * seats }, (_, n) => ({ id: 's' + n, name: 'Spelare ' + n }));
  const s = balance(members, teams);
  const b = startBar(s, 100, previous);
  const act = (n: number, a: Act, ms = 0) => play(b, s, members, 's' + n, n === 0, a, b.since + ms);
  const write = (n: number, value: string) => act(n, { type: 'write', value });
  const tick = (ms: number) => act(0, { type: 'tick' }, ms);
  const next = () => act(0, { type: 'next' }, 6000);
  const skipFirst = () => {
    act(0, { type: 'force' });
    tick(26000);
    tick(31000);
    next();
  };
  return { members, s, b, act, write, tick, next, skipFirst };
}

test('Inbox – a shared deadline, locked submissions, duplicates and no phantom bonus for passes', () => {
  const { b, s, write, tick, act, skipFirst } = room();
  expect(due(b, b.teams[0])).toBe(b.since + WRITE_MS);
  expect(() => write(0, '   ')).toThrow();
  expect(() => write(0, 'hej')).toThrow();
  expect(() => write(0, '?????')).toThrow();
  expect(() => write(0, 'a'.repeat(121))).toThrow();
  expect(() => act(0, { type: 'write', value: 'För sent?' }, 60000)).toThrow();
  expect(() => act(0, { type: 'force' })).toThrow();
  write(1, 'Vem   dansar bäst?');
  expect(() => write(1, 'Ett nytt svar?')).toThrow();
  const entry = { uid: 's2', phase: token(b), at: b.since + 1200, value: 'VEM dansar bäst!' };
  readVotes(b, s, [
    { ...entry, phase: 'old' },
    { ...entry, uid: 'unknown' },
    { ...entry, at: b.since + WRITE_MS },
    { ...entry, value: 0 },
  ]);
  expect(b.notes).toEqual({ s1: 'Vem dansar bäst?' });
  readVotes(b, s, [entry, { ...entry, value: 'Andra försöket?' }]);
  tick(59999);
  expect(b.stage).toBe('write');
  tick(60000);
  expect(b.stage).toBe('serve');
  expect(b.letters).toHaveLength(1);
  expect(b.notes).toEqual({});
  skipFirst();
  expect(b.stage).toBe('mystery');
  tick(25000);
  expect(b.stage).toBe('unmask');
  expect(b.teams.map((t) => t.gain)).toEqual([0, 0]);
  const allPass = room();
  allPass.members.forEach((_, n) => allPass.write(n, ''));
  expect(allPass.b.stage).toBe('serve');
  allPass.skipFirst();
  expect(allPass.b.stage).toBe('race');
});

test('Vem skrev – only rivals vote, captain breaks ties, bluff points capped and no double scoring', () => {
  const { members, b, write, act, next, skipFirst } = room(5);
  members.forEach((_, n) => write(n, n === 0 ? 'Vem brukar sno mikrofonen?' : ''));
  skipFirst();
  const right = b.mystery!.options.findIndex((m) => m.id === 's0');
  const vote = (n: number, value: number) => act(n, { type: 'vote', value });
  expect(() => vote(0, right)).toThrow();
  expect(() => vote(5, right)).toThrow();
  expect(() => vote(1, 2)).toThrow();
  expect(() => act(1, { type: 'lock', value: right })).toThrow();
  vote(1, right);
  expect(() => vote(1, right)).toThrow();
  vote(6, 1 - right);
  for (const n of [2, 3, 4, 7, 8, 9]) vote(n, 1 - right);
  expect(b.stage).toBe('unmask');
  expect(b.teams.map((t) => t.gain)).toEqual([2, 2, 0, 0, 0]);
  expect(b.log).toHaveLength(2);
  expect(() => act(0, { type: 'tick' }, 30000)).toThrow();
  expect(() => act(0, { type: 'next' }, 5900)).toThrow();
  next();
  expect(b.stage).toBe('race');
  expect(b.mystery).toBeUndefined();
  expect(b.teams.map((t) => t.score)).toEqual([2, 2, 0, 0, 0]);
});

test('A departing author is removed from the queue, a revealed list keeps stable names', () => {
  for (const opened of [true, false]) {
    const { members, s, b, write, tick, skipFirst } = room(2, 3);
    write(2, 'Vilket är bästa stället i stan?');
    tick(60000);
    if (opened) skipFirst();
    removeSeat(s, 's2');
    departure(
      b,
      s,
      members.filter((m) => m.id !== 's2'),
      's2',
      0,
      1,
      b.since + 1000,
    );
    if (opened) {
      tick(25000);
      expect(b.stage).toBe('unmask');
      expect(b.mystery!.options.find((m) => m.id === 's2')?.name).toBe('Spelare 2');
    } else {
      skipFirst();
      expect(b.stage).toBe('race');
    }
  }
});

test('Continuation – an older room gets a compatible finale and no surprise writing phase', () => {
  const { b, s, tick, skipFirst } = room();
  tick(60000);
  for (const key of ['history', 'notes', 'letters', 'rituals', 'pourTarget', 'style'])
    Reflect.deleteProperty(b, key);
  readVotes(b, s, []);
  expect(b.stage).toBe('serve');
  expect(b.pourTarget).toBe(300);
  expect(b.letters).toEqual([]);
  skipFirst();
  expect(b.stage).toBe('race');
});

test('24 rematches – all 8 rounds and 3 bonuses, fresh decks, captain rotation and no personal history', () => {
  let previous: History | undefined;
  let previousOffers: Record<string, number[]> = {};
  const chants = new Set<string>(),
    styles = new Set<string>(),
    targets = new Set<number>();
  for (let match = 0; match < 24; match++) {
    const { members, b, act, write, tick, next } = room(3, 3, previous);
    expect(b.teams[0].captain).toBe('s' + (match % 3) * 3);
    if (match < 8) chants.add(b.chant);
    if (match < 6) {
      styles.add(b.style);
      targets.add(b.pourTarget);
    }
    members.forEach((_, n) => write(n, 'Personlig fråga ' + n + '?'));
    expect(new Set(b.letters.map((x) => Number(x.author.slice(1)) % 3)).size).toBe(3);
    const offers: Record<string, number[]> = {};
    for (let step = 0; step < 70; step++) {
      if (b.stage === 'serve') {
        if ([2, 4, 6].includes(b.round)) offers[b.round] = b.teams.flatMap((t) => t.offers);
        act(0, { type: 'force' });
      } else if (b.stage === 'poll') {
        members.forEach((_, n) => act(n, { type: 'poll', value: 0 }));
      } else if (b.stage === 'result' || b.stage === 'unmask') {
        if (final(b)) break;
        next();
      } else tick(91000);
    }
    expect(b.log).toHaveLength(11);
    expect(b.letters).toEqual([]);
    expect(b.mystery).toBeUndefined();
    expect(b.notes).toEqual({});
    expect(JSON.stringify(b.history)).not.toContain('Personlig');
    for (const key of Object.keys(offers)) {
      expect(offers[key].some((n) => previousOffers[key]?.includes(n))).toBe(false);
    }
    previousOffers = offers;
    previous = b.history;
  }
  expect(chants.size).toBe(8);
  expect(styles.size).toBe(6);
  expect(targets.size).toBe(6);
});
