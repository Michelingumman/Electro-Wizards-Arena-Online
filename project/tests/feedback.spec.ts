import { expect, test } from '@playwright/test';
import { gameSignal } from '../src/utils/gameSignals';
import { startQuiz } from '../src/utils/quiz';
import { CARD_POOL } from '../src/config/cards';
import type { Party } from '../src/types/game';

const party = (gameMode: Party['gameMode']): Party => ({
  gameMode,
  code: '07',
  id: 'room-07',
  status: 'playing',
  currentTurn: 'a',
  leaderId: 'a',
  players: ['a', 'b', 'c'].map((id) => ({ id, name: id, mana: 10, manaIntake: 0, cards: [] })),
});
const signal = (p: Party, uid: string) => gameSignal(p, uid, 1000);

test('Classic and Afterski distinguish a turn, an incoming card and game over, ignoring clock sync', () => {
  for (const mode of ['classic', 'afterski'] as const) {
    const p = party(mode);
    expect(signal({ ...p, status: 'waiting' }, 'a')).toBeUndefined();
    expect(signal(p, 'a')?.kind).toBe('turn');
    expect(signal(p, 'b')).toBeUndefined();
    p.currentTurn = 'b';
    p.lastAction = {
      cardId: 'attack',
      playerId: 'a',
      targetId: 'c',
      cardName: 'Test',
      cardType: 'test',
      cardDescription: '',
      cardRarity: '',
      timestamp: 900,
    };
    expect(signal(p, 'c')?.kind).toBe('hit');
    expect(signal(p, 'a')).toBeUndefined();
    const turn = signal(p, 'b');
    expect(turn?.kind).toBe('turn');
    expect(signal({ ...p, drunkTimerLastSyncedAt: 990 }, 'b')).toEqual(turn);
    expect(signal({ ...p, status: 'finished' }, 'b')?.kind).toBe('result');
  }
});
test('Can Cup signals the responder, duelists and result without an early start signal', () => {
  const p = party('can-cup');
  p.pendingCanCupFollowUp = { responderId: 'b', createdAt: 100 } as Party['pendingCanCupFollowUp'];
  expect(signal(p, 'a')).toBeUndefined();
  expect(signal(p, 'b')?.kind).toBe('challenge');
  p.pendingCanCupFollowUp = null;
  p.pendingCanCupSips = {
    c: { totalSips: 1, beerSipsToConsume: 1, waterSipsToConsume: 0, targetPlayerId: 'c', updatedAt: 101 },
  };
  expect(signal(p, 'c')?.kind).toBe('hit');
  p.pendingChallenge = {
    card: CARD_POOL[0],
    playerId: 'a',
    duelistOneId: 'a',
    duelistTwoId: 'b',
    createdAt: 102,
    reactionGame: { mode: 'reaction', phase: 'waiting', readyPlayerIds: ['a'] },
  };
  expect(signal(p, 'a')).toBeUndefined();
  expect(signal(p, 'b')?.kind).toBe('challenge');
  expect(signal(p, 'c')).toBeUndefined();
  p.pendingChallenge.reactionGame!.phase = 'countdown';
  expect(signal(p, 'b')).toBeUndefined();
  p.pendingChallenge.reactionGame!.phase = 'resolved';
  expect(signal(p, 'b')?.kind).toBe('result');
});
test('Gissa gänget signals each new prompt, then stays quiet until reveal', () => {
  const p = party('derby');
  const q = (p.quiz = startQuiz(p.players, 0));
  const event = signal(p, 'b');
  expect(event?.kind).toBe('turn');
  q.deck.shift();
  expect(signal(p, 'b')?.key).not.toEqual(event?.key);
  q.guesses.b = 0;
  expect(signal(p, 'b')).toBeUndefined();
  q.result = { guesses: q.guesses, winners: ['b'] };
  expect(signal(p, 'b')?.kind).toBe('result');
});
