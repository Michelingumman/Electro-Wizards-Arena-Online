import { bank, type Fact } from './bank';
import { who, howMany, challenges } from './social';
import { type Power, cards, deal, isAttack, pick, shuffle } from './cards';
import { canPlay, type Setup, type Member } from './teams';

export const rounds = [
  { title: 'Uppvärmning', kind: 'common', level: 0 },
  { title: 'Bartenderns val', kind: 'quiz', level: 0 },
  { title: 'Vem i baren?', kind: 'who', level: 0 },
  { title: 'Två sanningar', kind: 'lie', level: 1 },
  { title: 'Blindtestet', kind: 'active', level: 1 },
  { title: 'Sabotagequiz', kind: 'quiz', level: 1 },
  { title: 'Hur många?', kind: 'count', level: 1 },
  { title: 'Sista beställningen', kind: 'common', level: 2 },
] as const;
export type Stage = 'serve' | 'poll' | 'react' | 'guess' | 'talk' | 'result';
type Question = {
  text: string;
  options: string[];
  correct: number[];
  bluff?: number;
  stories?: boolean;
  ban?: string[];
  excluded?: number[];
};
type Menu = { topic: number; items: number[] };
export type Send = {
  type: 'serve';
  choice?: number;
  card?: Power;
  solo?: string;
  custom?: string;
  stories?: string[];
  traps?: number[];
};
export type Act =
  | Send
  | { type: 'poll' | 'vote' | 'lock'; value: number }
  | { type: 'counter'; use: boolean }
  | { type: 'tick' | 'next' | 'force' };
type Pub = {
  score: number;
  shields: number;
  sent?: number;
  captain: string;
  served: boolean;
  decision?: boolean;
  play?: Power;
  counter?: Power;
  solo?: string;
  attacks: Power[];
  menu: Menu[];
  offers: number[];
  question?: Question;
  poll?: string;
  ballots: string[];
  totals: number[];
  votes: Record<string, number>;
  locked?: number;
  fast?: boolean;
  gain: number;
  bonus?: { card: Power; points: number }[];
  trap: boolean;
};
export type Bar = {
  id: string;
  round: number;
  stage: Stage;
  since: number;
  teams: Pub[];
  used: string[];
  hand: Power[];
  stats: Record<
    string,
    { hits: number; errors: number; tricks: number; attacks: number; served: number; misses: number }
  >;
  log: { title: string; points: number[] }[];
};
export const token = (b: Bar) => [b.id, b.round, b.stage].join('/');
export const kind = (b: Bar) => rounds[b.round].kind;
export const final = (b: Bar) => b.round === rounds.length - 1;
export const target = (b: Bar, i: number) => (i + 1 + (b.round % (b.teams.length - 1))) % b.teams.length;
export const source = (b: Bar, i: number) =>
  (i + b.teams.length - 1 - (b.round % (b.teams.length - 1))) % b.teams.length;
export const serving = (b: Bar) => kind(b) === 'who' || kind(b) === 'count';
export const answerer = (t: Pub) => (t.attacks.includes('solo') && t.solo ? t.solo : t.captain);
export const voted = (t: Pub, id: string) => Object.hasOwnProperty.call(t.votes, id);
export const voteTime = (b: Bar, t: Pub) =>
  kind(b) === 'active' ? 20 : t.attacks.includes('short') ? 6 : 10;
export const talkTime = (t: Pub) =>
  (t.attacks.includes('shot') ? 8 : 15) + (t.play === 'phone' ? 10 : t.play === 'time' ? 15 : 0);
export const whoCanVote = (b: Bar, t: Pub, id: string) =>
  kind(b) === 'active' ? id !== t.captain : !t.attacks.includes('solo') || id === answerer(t);
const invalid = (reason = 'Det valet är låst.') => {
  throw Error(reason);
};
const clean = (s: string) => s.trim().replace(/\s+/g, ' ');
const same = (s: string) => clean(s).toLocaleLowerCase('sv-SE');
const lookup = (players: Member[], id: string) => players.find((p) => p.id === id)?.name ?? 'Lämnat';
const top = (a: number[]) => a.flatMap((v, i) => (v === Math.max(...a) && v > 0 ? [i] : []));
export function popularity(t: Pub) {
  return top(t.question!.options.map((_, k) => Object.values(t.votes).filter((v) => v === k).length));
}
function question(text: string, answer: string, wrong: string[]): Question {
  const options = shuffle([answer, ...wrong]);
  return { text, options, correct: [options.indexOf(answer)] };
}
function standard(q: Fact) {
  return question(q.text, q.right, q.wrong);
}
function draw(b: Bar, topic?: number) {
  const pool = bank.filter(
    (f) =>
      f.level === rounds[b.round].level &&
      (topic === undefined || topic === f.topic) &&
      !b.used.includes(f.key),
  );
  if (!pool.length) throw Error('Frågorna är slut.');
  const fact = pick(pool);
  b.used.push(fact.key);
  return bank.indexOf(fact);
}
function initialize(b: Bar, s: Setup, now: number) {
  const k = kind(b);
  // Retire only facts sent, not unchosen proposals from earlier rounds.
  for (const t of b.teams)
    for (const set of t.menu)
      for (const item of set.items) {
        if (item !== t.sent) b.used = b.used.filter((key) => key !== bank[item].key);
      }
  b.hand = k === 'active' ? [] : deal(k === 'quiz' || k === 'common', b.round);
  b.stage = 'serve';
  b.since = now;
  const categories = shuffle([0, 1, 2, 3, 4, 5]);
  const shared = k === 'common' ? standard(bank[draw(b)]) : null;
  const pool = shuffle(
    Array.from(
      { length: k === 'who' ? who.length : k === 'count' ? howMany.length : challenges.length },
      (_, i) => i,
    ),
  );
  b.teams = s.teams.map(({ ids }, i) => {
    const menu =
      k === 'quiz' || k === 'lie'
        ? categories.slice((i % 2) * 3, (i % 2) * 3 + 3).map((topic) => ({
            topic,
            items: Array.from({ length: 3 }, () => draw(b, topic)),
          }))
        : [];
    return {
      score: b.teams[i]?.score ?? 0,
      shields: b.teams[i]?.shields ?? 2,
      captain: ids[b.round % ids.length],
      served: false,
      ...(shared ? { question: structuredClone(shared) } : {}),
      attacks: [],
      menu,
      offers: pool.slice(i * 3, i * 3 + 3),
      ballots: [],
      totals: [],
      votes: {},
      gain: 0,
      trap: false,
    };
  });
}
export function startBar(s: Setup, now: number): Bar {
  if (!canPlay(s)) return invalid('Minst två i varje bar.');
  const b: Bar = {
    id: crypto.randomUUID(),
    round: 0,
    stage: 'serve',
    since: now,
    teams: [],
    hand: [],
    used: [],
    stats: {},
    log: [],
  };
  for (const id of s.teams.flatMap((t) => t.ids))
    b.stats[id] = { hits: 0, errors: 0, tricks: 0, attacks: 0, served: 0, misses: 0 };
  initialize(b, s, now);
  return b;
}
function serve(b: Bar, s: Setup, i: number, m: Send) {
  const t = b.teams[i],
    dest = target(b, i),
    other = b.teams[dest],
    k = kind(b);
  if (t.served) invalid();
  const card = m.card;
  if (card) {
    if (!b.hand.includes(card) || cards[card][1] === 'counter') invalid();
    if (card === 'solo') {
      if (!m.solo || !s.teams[dest].ids.includes(m.solo)) return invalid('Välj en rival.');
      other.solo = m.solo;
    }
    t.play = card;
  }
  const choice = m.choice ?? -1,
    custom = clean(m.custom ?? '');
  if (k === 'lie' && m.stories) {
    const lines = m.stories.map(clean);
    if (lines.length !== 3 || lines.some((v) => !v || v.length > 80) || new Set(lines.map(same)).size !== 3)
      invalid('Skriv tre olika påståenden.');
    other.question = {
      ...question('Vilket påstående om vår bar är påhittat?', lines[2], lines.slice(0, 2)),
      stories: true,
    };
  } else if (k === 'quiz' || k === 'lie') {
    if (!t.menu.some((set) => set.items.includes(choice))) invalid('Välj en fråga.');
    t.sent = choice;
    const q = standard(bank[choice]);
    if (custom) {
      if (custom.length > 40) invalid('Bluffen får vara högst 40 tecken.');
      const existing = q.options.findIndex((v) => same(v) === same(custom));
      if (q.correct.includes(existing)) invalid('Det är rätt svar. Skriv en bluff eller lämna tomt.');
      // The captain can't see the distractors. Reuse a match without duplicating it.
      q.bluff = existing >= 0 ? existing : pick(q.options.map((_, n) => n).filter((n) => !q.correct.includes(n)));
      if (existing < 0) q.options[q.bluff] = custom;
    }
    other.question = q;
  } else if (serving(b)) {
    if (!custom && !t.offers.includes(choice)) invalid('Välj en fråga.');
    if (custom.length > 100) invalid('Max 100 tecken.');
    t.poll = custom || (k === 'who' ? who : howMany)[choice];
    t.totals = Array(k === 'who' ? s.teams[i].ids.length : 2).fill(0);
  } else if (k === 'active') {
    if (!t.offers.includes(choice)) invalid('Välj ett ord.');
    const task = challenges[choice],
      extra = m.traps ?? [];
    if (
      extra.length !== 2 ||
      new Set(extra).size !== 2 ||
      extra.some((n) => !Number.isInteger(n) || n < 3 || !task.words[n])
    )
      invalid('Välj två extra förbjudna ord.');
    const others = shuffle(challenges.filter((c) => c !== task)).slice(0, 3);
    other.question = {
      ...question(
        'Vad beskriver kaptenen?',
        task.word,
        others.map((c) => c.word),
      ),
      ban: [...task.words.slice(0, 3), ...extra.map((n) => task.words[n])],
    };
  }
  t.served = true;
}
function arm(b: Bar, s: Setup, now: number) {
  b.teams.forEach((t, i) => {
    const sender = b.teams[source(b, i)];
    if (!t.question) invalid('En fråga saknas.');
    if (t.play === 'swap') t.question = standard(bank[draw(b)]);
    if (t.play === 'split') {
      const q = t.question!;
      q.excluded = shuffle(q.options.map((_, j) => j).filter((j) => !q.correct.includes(j))).slice(0, 2);
    }
    const p = sender.play;
    if (!p || !isAttack(p)) return;
    if (t.counter === 'mirror') {
      sender.attacks.push(p);
      if (p === 'solo') sender.solo = sender.captain;
    } else if (!t.counter) {
      t.attacks.push(p);
      if (p === 'solo' && !s.teams[i].ids.includes(t.solo ?? '')) t.solo = t.captain;
    }
  });
  b.stage = 'guess';
  b.since = now;
}
function preflight(b: Bar, s: Setup, now: number) {
  if (b.teams.some((t, i) => isAttack(t.play) && b.teams[target(b, i)].shields > 0)) {
    b.stage = 'react';
    b.since = now;
  } else arm(b, s, now);
}
function tally(b: Bar, s: Setup, players: Member[], now: number) {
  b.teams.forEach((t, i) => {
    const ids = s.teams[i].ids,
      count = kind(b) === 'count';
    const options = count
      ? Array.from({ length: t.ballots.length + 1 }, (_, n) => String(n))
      : ids.map((id) => lookup(players, id));
    const correct = count ? [t.totals[0]] : top(t.totals);
    if (!correct.length || !t.ballots.length) invalid('Minst en röst behövs från varje bar.');
    b.teams[target(b, i)].question = {
      text: t.poll! + (count ? ' (' + t.ballots.length + ' svar)' : ''),
      options,
      correct,
    };
  });
  preflight(b, s, now);
}
function finish(b: Bar, s: Setup, now: number) {
  const base = final(b) ? 4 : 2;
  const bonus = (team: Pub, card: Power, points: number) => {
    (team.bonus ??= []).push({ card, points });
    team.gain += points;
  };
  for (const [i, t] of b.teams.entries()) {
    const q = t.question!,
      majority = popularity(t);
    const value = t.locked ?? majority[0] ?? -1;
    t.locked = value;
    const right = q.correct.includes(value);
    const stat = b.stats[t.captain];
    stat.served++;
    if (isAttack(t.play)) stat.attacks++;
    if (!right && value !== -1) stat.misses++;
    for (const [id, v] of Object.entries(t.votes)) {
      if (q.correct.includes(v)) b.stats[id].hits++;
      else b.stats[id].errors++;
    }
    const sender = b.teams[source(b, i)];
    if (value === q.bluff || (q.stories && !right && value !== -1)) {
      sender.gain++;
      sender.trap = true;
      b.stats[sender.captain].tricks++;
    }
    if (!right) {
      if (sender.play === 'tip' && !t.counter) bonus(sender, 'tip', 1);
      if (t.play === 'tip' && b.teams[target(b, i)].counter === 'mirror') bonus(b.teams[target(b, i)], 'tip', 1);
    }
    let gain = right ? base : 0;
    if (t.play === 'double' && right) gain *= 2;
    if (t.play === 'risk') gain = right ? 4 : -2;
    if (t.play === 'speed' && right && t.fast) gain++;
    if (t.play === 'safe' && !right && value >= 0) gain++;
    if (t.play === 'backup' && !right && majority.length === 1 && q.correct.includes(majority[0])) gain++;
    if (
      t.play === 'chorus' &&
      right &&
      Object.values(t.votes).length === s.teams[i].ids.length &&
      Object.values(t.votes).every((v) => q.correct.includes(v))
    )
      gain++;
    const regular = right ? base : 0;
    t.gain += regular;
    if (t.play && gain !== regular) bonus(t, t.play, gain - regular);
  }
  for (const t of b.teams) t.score += t.gain;
  b.log.push({ title: rounds[b.round].title, points: b.teams.map((t) => t.gain) });
  b.stage = 'result';
  b.since = now;
}

export function allVoted(b: Bar, s: Setup) {
  return b.teams.every((t, i) => s.teams[i].ids.every((id) => !whoCanVote(b, t, id) || voted(t, id)));
}
export function due(b: Bar, t: Pub) {
  const span =
    b.stage === 'guess' ? voteTime(b, t) : b.stage === 'talk' ? talkTime(t) : b.stage === 'react' ? 12 : 0;
  return b.since + span * 1000;
}
export function progress(b: Bar, s: Setup, players: Member[], now: number, force = false) {
  if (b.stage === 'serve') {
    if (force)
      b.teams.forEach((t, i) => {
        if (!t.served)
          serve(b, s, i, { type: 'serve', choice: t.menu[0]?.items[0] ?? t.offers[0], traps: [3, 4] });
      });
    if (b.teams.every((t) => t.served)) {
      if (serving(b)) {
        b.stage = 'poll';
        b.since = now;
      } else preflight(b, s, now);
    }
  } else if (b.stage === 'poll') {
    if (force || b.teams.every((t, i) => s.teams[i].ids.every((id) => t.ballots.includes(id))))
      tally(b, s, players, now);
  } else if (b.stage === 'react') {
    if (
      b.teams.every(
        (t, i) => !isAttack(b.teams[source(b, i)].play) || !t.shields || t.decision || now >= due(b, t),
      )
    )
      arm(b, s, now);
  } else if (b.stage === 'guess') {
    if (allVoted(b, s) || b.teams.every((t) => now >= due(b, t))) {
      if (kind(b) === 'active') {
        finish(b, s, now);
        return;
      }
      b.stage = 'talk';
      b.since = now;
      for (const t of b.teams) {
        if (t.attacks.includes('crowd') || t.attacks.includes('solo')) t.locked = popularity(t)[0] ?? -1;
      }
      if (b.teams.every((t) => t.locked !== undefined)) finish(b, s, now);
    }
  } else if (b.stage === 'talk') {
    if (b.teams.every((t) => t.locked !== undefined || now >= due(b, t))) finish(b, s, now);
  }
}

export function play(
  b: Bar,
  s: Setup,
  players: Member[],
  uid: string,
  host: boolean,
  action: Act,
  now: number,
) {
  const i = s.teams.findIndex((t) => t.ids.includes(uid));
  if (i < 0) invalid('Gå med i en bar först.');
  const t = b.teams[i],
    cap = t.captain === uid;
  const canAdvance = host || now - b.since > 45000;
  switch (action.type) {
    case 'serve':
      if (!cap || b.stage !== 'serve') invalid();
      serve(b, s, i, action);
      break;
    case 'poll':
      if (
        b.stage !== 'poll' ||
        t.ballots.includes(uid) ||
        !Number.isInteger(action.value) ||
        t.totals[action.value] === undefined
      )
        invalid();
      t.ballots.push(uid);
      t.totals[action.value]++;
      break;
    case 'counter':
      if (
        !cap ||
        b.stage !== 'react' ||
        !isAttack(b.teams[source(b, i)].play) ||
        t.decision ||
        now >= due(b, t)
      )
        invalid();
      if (!t.shields) invalid('Inga försvar kvar.');
      if (action.use) {
        t.counter = b.hand[2];
        t.shields--;
      }
      t.decision = true;
      break;
    case 'vote':
    case 'lock': {
      const voting = action.type === 'vote',
        q = t.question;
      if (
        !q ||
        !Number.isInteger(action.value) ||
        !q.options[action.value] ||
        q.excluded?.includes(action.value)
      )
        invalid();
      if (b.stage !== (voting ? 'guess' : 'talk') || now >= due(b, t)) invalid('Tiden är ute.');
      if (voting) {
        if (!whoCanVote(b, t, uid) || voted(t, uid)) invalid();
        t.votes[uid] = action.value;
      } else {
        if (!cap || t.locked !== undefined) invalid();
        t.locked = action.value;
        t.fast = now - b.since <= 5000;
      }
      break;
    }
    case 'next':
      if (!canAdvance || b.stage !== 'result' || final(b)) invalid();
      b.round++;
      initialize(b, s, now);
      return;
    case 'force':
      if (!canAdvance || !['poll', 'serve'].includes(b.stage)) invalid();
      break;
    case 'tick':
      if (!['guess', 'talk', 'react'].includes(b.stage)) invalid();
      break;
  }
  progress(b, s, players, now, action.type === 'force');
}

export function departure(
  b: Bar,
  s: Setup,
  players: Member[],
  uid: string,
  oldTeam: number,
  seatIndex: number,
  now: number,
) {
  const t = b.teams[oldTeam];
  if (t.captain === uid) t.captain = s.teams[oldTeam].ids[0];
  if (t.solo === uid) t.solo = t.captain;
  if (b.stage === 'poll' && kind(b) === 'who') t.totals.splice(seatIndex, 1);
  if (b.stage === 'poll' && t.totals.every((n) => n === 0)) t.ballots = [];
  if (b.stage !== 'result') delete t.votes[uid];
  progress(b, s, players, now);
}
