import { test, expect } from '@playwright/test';
import { classicAfterDeparture, classicTurn, clockUpdate } from '../src/utils/matchRules';
import { generateInitialCards } from '../src/utils/cardGeneration';
import { applyForcedSips, addWaterSips } from '../src/utils/canCupMechanics';
import { Party } from '../src/types/game';

test('Opening hands have four distinct cards, a cheap action and at most one legendary', () => {
  for (const mode of ['classic', 'afterski', 'can-cup'] as const) {
    for (let n = 0; n < 500; n++) {
      const cards = generateInitialCards(mode);
      expect(new Set(cards.map(card => card.name)).size).toBe(4);
      expect(cards.some(card => card.manaCost <= 1)).toBeTruthy();
      expect(cards.filter(card => card.rarity === 'legendary').length).toBeLessThanOrEqual(1);
      if (mode === 'classic') expect(cards.some(c => /timer/i.test(c.effect.type))).toBeFalsy();
    }
  }
});

test('Afterski clock is independent of action frequency and stops at recovery', () => {
  const party: Party = {
    id: 'test', code: '00000', leaderId: 'a', currentTurn: 'a', gameMode: 'afterski',
    status: 'playing', drunkTimerLastSyncedAt: 0,
    players: ['a','b'].map(id => ({ id, name: id, cards: [], mana: 10, manaIntake: id === 'a' ? 17 : 0 })),
  };
  const once = clockUpdate(party, 90000);
  expect(once.players?.[0].drunkSeconds).toBeCloseTo(60);
  for (let ms = 250; ms <= 90000; ms += 250) Object.assign(party, clockUpdate(party, ms));
  expect(party.players[0].drunkSeconds).toBeCloseTo(60);
  party.players[0].manaIntake = 22;
  party.players[0].drunkSeconds = 599;
  expect(clockUpdate(party, 100000)).toMatchObject({ status: 'finished', winner: 'b' });
});

test('Water caps at five and is spent before crossing can boundaries', () => {
  const player = { id: 'a', name: 'a', mana: 0, manaIntake: 0, cards: [] };
  const state = addWaterSips(player, 8, 4);
  expect(applyForcedSips(player, 14, 4)).toEqual({ blockedByWater: 5, appliedSips: 9, emptiedCans: 2 });
  expect(state.sipsLeft).toBe(3);
});

test('Classic – leaving during the last round preserves every remaining turn', () => {
  const party: Party = {
    id: 'test', code: '00000', leaderId: 'a', currentTurn: 'a', gameMode: 'classic',
    status: 'playing', turnsPlayed: 17,
    players: ['a','b','c'].map(id => ({ id, name: id, cards: [], mana: 10, manaIntake: 0 })),
  };
  const withoutB = [party.players[0], party.players[2]];
  const result = classicAfterDeparture(party, withoutB, 1);
  expect(result).toEqual({ turnsPlayed: 11 });
  expect(classicTurn({ ...party, ...result }, withoutB, 3.99999999999999, 'a')).toEqual({
    turnsPlayed: 12, status: 'finished', winner: 'a',
  });
  expect(withoutB[0].score).toBe(4);
  expect(classicAfterDeparture(party, party.players.slice(1), 0)).toEqual({
    turnsPlayed: 12, status: 'finished', winner: null,
  });
});
