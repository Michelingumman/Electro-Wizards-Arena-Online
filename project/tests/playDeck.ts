// Loaded by Playwright through the local Vite server, using the same SDK as the game.
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db, localArena } from '../src/lib/firebase';
import { generateCardId } from '../src/config/cards';
import { getCardPoolForMode } from '../src/utils/cardGeneration';
import { createGameActions } from '../src/hooks/useGameActions';
import { isChallengeCard } from '../src/utils/challengeCard';
import { isCanCupReactionChallengeCard, isCanCupNoSetupChallengeCard } from '../src/utils/canCupChallengeHelpers';
import type { Party } from '../src/types/game';

export async function playDeck() {
  if (!localArena || db.app.options.projectId !== 'demo-electro-arena') throw Error('Expected emulator');
  const { user } = await signInAnonymously(auth);
  const id = 'deck-test-' + crypto.randomUUID();
  const ref = doc(db, 'parties', id);
  const state = async () => (await getDoc(ref)).data() as Party;
  const actions = createGameActions(id);
  const errors: string[] = [];
  let tested = 0;
  try {
    for (const gameMode of ['afterski', 'classic', 'can-cup'] as const) {
      const pool = getCardPoolForMode(gameMode);
      for (const base of pool) {
        // The real two-player reaction test handles this one.
        if (isCanCupReactionChallengeCard(base)) continue;
        const card = { ...base, id: generateCardId() };
        const players = [user.uid, 'next', 'last'].map(key => ({
          name: key, id: key, mana: 17, score: 0, manaIntake: 2, drunkSeconds: 40,
          ...(gameMode === 'can-cup' && { canCup: { sipsLeft: 6, waterSips: 1, emptyCans: 1 } }),
          cards: [card, ...pool.slice(1, 4)],
        }));
        await setDoc(ref, {
          gameMode, status: 'playing', currentTurn: user.uid, leaderId: user.uid,
          drunkTimerLastSyncedAt: Date.now(), players,
        });
        try {
          if (isChallengeCard(card)) {
            if (gameMode !== 'classic') {
              if (isCanCupNoSetupChallengeCard(card)) await actions.startChallengeCard(user.uid, card);
              else await actions.startChallengeCard(user.uid, card, user.uid, 'next');
            }
            const pending = (await state()).pendingChallenge;
            await actions.resolveChallengeCard(user.uid, user.uid, pending?.duelistTwoId ?? 'next', card);
          } else {
            await actions.applyCardEffect(user.uid, card.requiresTarget ? 'next' : user.uid, card);
          }
          const { pendingCanCupFollowUp, pendingCanCupReplacementChoice } = await state();
          if (pendingCanCupFollowUp) await actions.resolveCanCupFollowUpTarget('next', 'last');
          if (pendingCanCupReplacementChoice) {
            await actions.resolveCanCupReplacementChoice(user.uid, pendingCanCupReplacementChoice.options[0].id);
          }
          const result = await state();
          if (result.currentTurn !== 'next' || result.pendingChallenge || result.pendingCanCupFollowUp ||
              result.pendingCanCupReplacementChoice) throw Error('Turn did not advance');
          if (result.players.some(p => p.cards.length !== 4 || p.mana < 0 ||
            !Number.isFinite(p.mana) || !Number.isFinite(p.manaIntake))) throw Error('Invalid hand or mana');
          if (result.players[0].cards.some(c => c.id === card.id)) throw Error('Used card remained in hand');
          tested++;
        } catch (error) {
          errors.push([gameMode, base.name, String(error)].join(' / '));
        }
      }
    }
  } finally {
    await deleteDoc(ref);
  }
  return { tested, errors };
}
