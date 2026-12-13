export enum CardRarity {
  COMMON = 'common',
  RARE = 'rare',
  EPIC = 'epic',
  LEGENDARY = 'legendary'
}

export type EffectType =
  'damage' |
  'aoe-damage' |
  'aoeDamage' | // Compatibility
  'healing' |
  'aoe-healing' |
  'life-steal' |
  'challenge' |
  'manaDrain' |
  'manaBurn' |
  'manaRefill' |
  'potionBuff' |
  'debuff' |
  'roulette' |
  'forceDrink' |
  'reversed-curse-tech' |
  'heal' |
  'energi_i_rummet' |
  'oskar' |
  'jesper' |
  'markus' |
  'sam' |
  'adam' |
  'said' |
  'fellan' |
  'fellan_won' |
  'fellan_lost' |
  'infiniteVoid' |
  'titan' |
  // New mana/drunk effects
  'manaOverload' |
  'manaShield' |
  'manaStealAny' |
  'manaSwapAny' |
  'soberingPotion' |
  'manaExplosion' |
  'aoeManaBurst' |
  'goldenLiver' |
  'divineSobriety' |
  'manaHurricane' |
  'partyMaster' |
  'manaIntakeMultiplier' |
  'manaIntakeReduction' |
  'resetIntake' |
  'increaseIntake' |
  // New effect types for updated cards
  'manaIntake' |
  'manaDouble' |
  'manaIntakeOthers' |
  'setAllToDrunk' |
  'resetManaIntake' |
  'maxManaAndMana' |
  'manaStealAll' |
  'divineIntervention' |
  'manaIntakeMultiply' |
  'drunkestPlayerDamage' |
  'drunkTimer' |
  'drunkTimerShift' |
  'drunkestTimer' |
  'leastDrunkForceDrink' |
  'manaTransfer' |
  'manaStealer' |
  'maxMana' |
  'mana' |
  // Can Cup effect types
  'canCupSip' |
  'canCupAoESip' |
  'canCupWater' |
  'canCupWaterOrSip' |
  'canCupDeflect' |
  'canCupBathroomBreak' |
  'canCupTopUp' |
  'canCupDoubleTrouble' |
  'canCupBottenUpp' |
  'canCupSwap' |
  'canCupReflect' |
  'canCupVampire' |
  'canCupRemoveDefense' |
  'canCupGiveEmptyCan' |
  'canCupTaxSober' |
  'canCupHolyAlliance' |
  'canCupTruce' |
  'canCupRelaySip' |
  'canCupRockBottom' |
  'canCupRussianRoulette' |
  'canCupLegendaryHeist' |
  'canCupPenaltyDrink' |
  'canCupRedrawHand' |
  'null'; // For effects that don't do anything

export interface Challenge {
  type: string;
  winnerEffect: CardEffect;
  loserEffect: CardEffect;
}

export interface CardEffect {
  type: EffectType;
  value: number;
  challenge?: Challenge;
  winnerEffect?: CardEffect;
  loserEffect?: CardEffect;
  challengeEffects?: { winner: CardEffect; loser: CardEffect };
}

export interface CardBase {
  id: string;
  name: string;
  description: string;
  manaCost: number;
  sipCost?: number;
  canCupBalanceVersion?: number;
  rarity: CardRarity;
  type: string;
  effect: CardEffect;
  requiresTarget: boolean;
  canTargetSelf?: boolean;
  isChallenge?: boolean;
  color?: string;
  isLegendary?: boolean;
  flavorText?: string;
  challengeParticipantMode?: 'manual' | 'owner-target' | 'owner-random-opponent';
  challengeOutcomeRule?: 'standard' | 'owner-safe';
  challengeRewardDrawChoices?: number;
}

export interface CardStats {
  common: number;
  rare: number;
  epic: number;
  legendary: number;
  total: number;
}

export interface PlayerHand {
  cards: CardBase[];
  stats: CardStats;
}
