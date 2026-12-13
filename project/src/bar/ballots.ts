import { arrayUnion, updateDoc, type DocumentReference } from 'firebase/firestore';
import { due, token, voted, whoCanVote, type Bar } from './engine';
import type { Setup } from './teams';

// Independent phones append their timed quiz answers without racing 29
// read/modify/write transactions. The first valid vote per seat wins.
// A late write is inert after a stage change or reuse of the room code.
export type Ballot = { phase: string; uid: string; value: number; at: number };
export function submitVote(ref: DocumentReference, b: Bar, s: Setup, uid: string, value: number, at: number) {
  const item = { phase: token(b), uid, value, at };
  if (!valid(b, s, item)) throw Error('Tiden är ute eller rösten redan låst.');
  return updateDoc(ref, { barVotes: arrayUnion(item) });
}
function valid(b: Bar, s: Setup, item: Ballot) {
  const t = b.teams[s.teams.findIndex((team) => team.ids.includes(item.uid))];
  return t &&
    b.stage === 'guess' &&
    item.phase === token(b) &&
    item.at < due(b, t) &&
    whoCanVote(b, t, item.uid) &&
    !voted(t, item.uid) &&
    Number.isInteger(item.value) &&
    t.question?.options[item.value] &&
    !t.question.excluded?.includes(item.value)
    ? t
    : null;
}
export function readVotes(b: Bar, s: Setup, votes: Ballot[] = []) {
  if (b.stage !== 'guess') return;
  for (const item of votes) {
    const t = valid(b, s, item);
    if (t) t.votes[item.uid] = item.value;
  }
}
