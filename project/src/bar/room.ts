import { doc, runTransaction } from 'firebase/firestore';
import { readVotes, submitVote } from './ballots';
import { auth, db, serverNow } from '../lib/firebase';
import type { Party } from '../types/game';
import { seating, type Seating } from './teams';
import { final, play, startBar, token, type Act } from './engine';
import { GAME_CONFIG } from '../config/gameConfig';
import { storedHistory } from './replay';

export type Action = Act | Seating | { type: 'start' | 'lobby' };
export type SendAction = (action: Action) => void;
export const version = (p: Party) => p.inviteId + '-' + (p.bar ? token(p.bar) : 'lobby');

// Always reduce the current snapshot inside the transaction. An old tap must
// never vote on the next prompt, including after a room code has been reused.
export async function dispatch(p: Party, action: Action) {
  const ref = doc(db, 'parties', p.id);
  if (
    (action.type === 'vote' || action.type === 'time' || action.type === 'write') &&
    p.bar &&
    p.seating &&
    auth.currentUser
  ) {
    const stages = { time: ['race'], write: ['write'], vote: ['guess', 'mystery'] };
    if (!stages[action.type].includes(p.bar.stage)) throw Error('Rundan har ändrats.');
    return submitVote(ref, p.bar, p.seating, auth.currentUser.uid, action.value, serverNow());
  }
  await runTransaction(
    db,
    async (tx) => {
      const game = (await tx.get(ref)).data() as Party | undefined;
      const uid = auth.currentUser?.uid,
        now = serverNow();
      if (
        !game?.seating ||
        game.gameMode !== 'bar' ||
        !uid ||
        !game.players.some((u) => u.id === uid) ||
        version(game) !== version(p) ||
        (game.expiresAt ?? 0) <= now
      )
        throw Error('Rummet har ändrats.');
      const { seating: s, players, bar } = game;
      const host = uid === game.leaderId;
      if (action.type === 'start' || action.type === 'lobby') {
        if (!host || game.status === 'playing') throw Error('Bara värden kan starta mellan matcher.');
        if (action.type === 'lobby')
          tx.update(ref, { status: 'waiting', bar: null, barHistory: bar?.history ?? null });
        else {
          if (p.seating?.version !== s.version) throw Error('Lagen ändrades. Kontrollera dem först.');
          tx.update(ref, {
            status: 'playing',
            bar: startBar(s, now, bar?.history ?? game.barHistory ?? storedHistory()),
            barHistory: null,
            barVotes: [],
            expiresAt: now + GAME_CONFIG.PARTY_LIFETIME_MS,
          });
        }
      } else if (action.type === 'teams' || action.type === 'join' || action.type === 'style') {
        if (game.status !== 'waiting') throw Error('Matchen har börjat.');
        if (action.type !== 'join' && p.seating?.version !== s.version)
          throw Error('Lagen ändrades. Försök igen.');
        tx.update(ref, { seating: seating(s, players, uid, host, action) });
      } else {
        if (!bar || game.status !== 'playing') throw Error('Matchen är slut.');
        readVotes(bar, s, game.barVotes);
        play(bar, s, players, uid, host, action as Act, now);
        if (action.type === 'tick' && token(bar) === token(p.bar!)) return;
        tx.update(ref, {
          bar,
          barVotes: [],
          status: final(bar) && bar.stage === 'result' ? 'finished' : 'playing',
        });
      }
    },
    { maxAttempts: 20 },
  );
}
