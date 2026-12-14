import { arrayUnion, updateDoc, type DocumentReference } from 'firebase/firestore';
import { due, token, validTime, voted, whoCanVote, type Bar } from './engine';
import { cleanNote, hasWritten, validGuess, validNote } from './notes';
import { nextHistory, styles } from './replay';
import type { Setup } from './teams';

// Each phone appends independently. The first valid entry per seat and phase wins.
export type Ballot = { phase: string; uid: string; value: number | string; at: number };
export function submitVote(
  ref: DocumentReference,
  b: Bar,
  s: Setup,
  uid: string,
  value: number | string,
  at: number,
) {
  const item = { phase: token(b), uid, value, at };
  if (!valid(b, s, item)) throw Error('Tiden är ute eller ditt svar är låst.');
  return updateDoc(ref, { barVotes: arrayUnion(item) });
}
function valid(b: Bar, s: Setup, { uid, phase, value, at }: Ballot) {
  const i = s.teams.findIndex((team) => team.ids.includes(uid));
  const t = b.teams[i];
  if (!t || phase !== token(b) || !Number.isFinite(at) || at >= due(b, t)) return null;
  if (b.stage === 'write')
    return typeof value === 'string' && validNote(value) && !hasWritten(b, uid) ? t : null;
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (b.stage === 'race') return validTime(b, t, uid, value, at) ? t : null;
  if (b.stage === 'mystery') return validGuess(b, i, uid, value) ? t : null;
  return b.stage === 'guess' &&
    whoCanVote(b, t, uid) &&
    !voted(t, uid) &&
    t.question?.options[value] &&
    !t.question.excluded?.includes(value)
    ? t
    : null;
}
export function readVotes(b: Bar, s: Setup, votes: Ballot[] = []) {
  // A phone can reconnect to a room started before the inbox was added.
  if (!b.history) {
    b.history = nextHistory();
    b.notes = {};
    b.letters = [];
    b.rituals = { host: 0, team: 0, win: 0 };
    b.pourTarget = 300;
    b.style = styles[0];
  }
  for (const item of votes) {
    const t = valid(b, s, item);
    if (!t) continue;
    if (typeof item.value === 'string') b.notes[item.uid] = cleanNote(item.value);
    else if (b.stage === 'race') t.times![item.uid] = item.value;
    else t.votes[item.uid] = item.value;
  }
}
