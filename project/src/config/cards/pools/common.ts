import { CardBase, CardRarity } from '../../../types/cards';
import { RARITY_COLORS } from '../rarities';

export const COMMON_CARDS: CardBase[] = [
  {
    id: 'fire-arrow',
    name: 'Puckad snöboll',
    description: 'Målet tappar 1 mana.',
    manaCost: 1.0,
    rarity: CardRarity.COMMON,
    type: 'damage',
    effect: { type: 'damage', value: 1.0 },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'ice-chard',
    name: 'Isig stavstöt',
    description: 'Målet tappar 2 mana.',
    manaCost: 2.0,
    rarity: CardRarity.COMMON,
    type: 'damage',
    effect: { type: 'damage', value: 2.0 },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'lightning-chain',
    name: 'Liftstopp',
    description: 'Alla tappar 1 mana.',
    manaCost: 2.0,
    rarity: CardRarity.COMMON,
    type: 'damage',
    effect: { type: 'aoeDamage', value: 1.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'shotgun',
    name: 'Afterski-roulette',
    description: 'Målet och en slumpad annan spelare får +2 i berusning.',
    manaCost: 1.0,
    rarity: CardRarity.COMMON,
    type: 'damage',
    effect: { type: 'roulette', value: 2.0 },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'shockwave',
    name: 'Pistskovel',
    description: 'Alla andra tappar 2 mana.',
    manaCost: 3.0,
    rarity: CardRarity.COMMON,
    type: 'opponents',
    effect: { type: 'aoeDamage', value: 2.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'fireball',
    name: 'Stugkastet',
    description: 'Målet tappar 4 mana.',
    manaCost: 4,
    rarity: CardRarity.COMMON,
    type: 'damage',
    effect: { type: 'damage', value: 4.0 },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'energi_i_rummet',
    name: 'Höj stämningen',
    description: 'Du och målet får +3 i berusning.',
    manaCost: 2.0,
    rarity: CardRarity.COMMON,
    type: 'damage',
    effect: { type: 'energi_i_rummet', value: 3 },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'hangover-cure',
    name: 'Vattenpaus',
    description: 'Sänk din berusning med 4.',
    manaCost: 2.0,
    rarity: CardRarity.COMMON,
    type: 'utility',
    effect: { type: 'soberingPotion', value: 4.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'bar-tab',
    name: 'Notan på laget',
    description: 'Få 3 mana och +1 i berusning.',
    manaCost: 0.0,
    rarity: CardRarity.COMMON,
    type: 'utility',
    effect: { type: 'manaRefill', value: 3.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'tipsy-tax',
    name: 'Sista liften',
    description: 'Den med mest tid får 30 sekunder till.',
    manaCost: 2.0,
    rarity: CardRarity.COMMON,
    type: 'aoe',
    effect: { type: 'drunkestTimer', value: 30 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.COMMON]
  },
  {
    id: 'pick-on-the-sober-one',
    name: 'Nykterhetskontroll',
    description: 'Spelaren med lägst tid får en manadryck.',
    manaCost: 2.0,
    rarity: CardRarity.COMMON,
    type: 'aoe',
    effect: { type: 'leastDrunkForceDrink', value: 1 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.COMMON]
  }
];
