import type { Party } from '../types/game';
import { questionId } from './quiz';
import { due, kind, source, token, voted, whoCanVote, type Bar } from '../bar/engine';
import { isAttack } from '../bar/cards';
import { hasWritten } from '../bar/notes';

export function barPrompt(b: Bar, i: number, uid: string, now: number) {
  const t = b.teams[i];
  const captain = t.captain === uid;
  switch (b.stage) {
    case 'write':
      return !hasWritten(b, uid) && now < due(b, t) && 'Skriv eller passa';
    case 'mystery':
      return b.mystery?.team !== i && !voted(t, uid) && now < due(b, t) && 'Gissa skribenten';
    case 'serve':
      return captain && !t.served && 'Kapten';
    case 'poll':
      return !t.ballots.includes(uid) && 'Rösta';
    case 'race':
      return t.times?.[uid] === undefined && now < due(b, t) && 'Spela';
    case 'react':
      return (
        captain &&
        isAttack(b.teams[source(b, i)].play) &&
        !t.decision &&
        t.shields > 0 &&
        now < due(b, t) &&
        'Försvara'
      );
    case 'guess':
      if (now >= due(b, t)) return false;
      if (kind(b) === 'active' && captain) return 'Beskriv';
      return whoCanVote(b, t, uid) && !voted(t, uid) && 'Svara';
    case 'talk':
      return captain && t.locked === undefined && now < due(b, t) && 'Lås svaret';
    case 'result':
      return false;
  }
}

export type Signal = 'turn' | 'challenge' | 'hit' | 'result';
export type Cue = { kind: Signal; key: string };

// Pick one event per phone. Explicit actions take priority over a generic turn.
export function gameSignal(p: Party, uid: string, now: number): Cue | undefined {
  const cue = (kind: Signal, key: string) => ({ kind, key: [p.inviteId ?? p.id, kind, key].join('/') });
  if (p.status === 'waiting') return;
  if (p.status === 'finished') return cue('result', 'finished');
  if (p.gameMode === 'bar') {
    const b = p.bar;
    const i = p.seating?.teams.findIndex((team) => team.ids.includes(uid)) ?? -1;
    if (!b || i < 0) return;
    if (b.stage === 'result' || b.stage === 'unmask') return cue('result', token(b));
    if (p.barVotes?.some((v) => v.uid === uid && v.phase === token(b))) return;
    if (barPrompt(b, i, uid, now))
      return cue(b.stage === 'react' || b.stage === 'race' ? 'challenge' : 'turn', token(b));
    return;
  }
  if (p.gameMode === 'derby') {
    const q = p.quiz;
    if (!q) return;
    if (q.result) return cue('result', questionId(q));
    if (!(uid in q.guesses)) return cue('turn', questionId(q));
    return;
  }
  const duel = p.pendingChallenge;
  if (duel) {
    const participant = [duel.duelistOneId, duel.duelistTwoId].includes(uid);
    const reaction = duel.reactionGame;
    if (reaction?.phase === 'resolved')
      return participant || duel.playerId === uid ? cue('result', 'duel/' + duel.createdAt) : undefined;
    if (reaction && (!participant || reaction.phase !== 'waiting' || reaction.readyPlayerIds.includes(uid)))
      return;
    if (participant || duel.playerId === uid || (!duel.duelistOneId && !duel.duelistTwoId))
      return cue('challenge', 'duel/' + duel.createdAt);
    return;
  }
  const follow = p.pendingCanCupFollowUp;
  if (follow) return follow.responderId === uid ? cue('challenge', 'pass/' + follow.createdAt) : undefined;
  const choice = p.pendingCanCupReplacementChoice;
  if (choice) return choice.playerId === uid ? cue('turn', 'replace/' + choice.createdAt) : undefined;
  const pending = p.pendingCanCupSips?.[uid];
  if (pending) return cue('hit', 'cup/' + pending.updatedAt);
  const a = p.lastAction;
  const step = [p.turnsPlayed, a?.timestamp, p.currentTurn].join('-');
  if (p.currentTurn === uid) return cue('turn', step);
  if (a && a.playerId !== uid && (a.targetId === uid || a.affectedPlayerIds?.includes(uid)))
    return cue('hit', 'card/' + a.timestamp);
}
