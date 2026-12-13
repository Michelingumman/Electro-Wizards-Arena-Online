import { CardBase, CardRarity } from '../../../types/cards';

export const EPIC_CARDS: CardBase[] = [
  {
    id: 'ol-havf',
    name: 'Stirrtävling',
    description: 'Först att blinka förlorar. Vinnaren får 4 mana, förloraren +8 i berusning.',
    manaCost: 5,
    rarity: CardRarity.EPIC,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'mana',
        value: 4
      },
      loserEffect: {
        type: 'manaIntake',
        value: 8
      }
    },
    requiresTarget: true,
    color: 'amber',
    isChallenge: true,
  },
  {
    id: 'got-big-muscles',
    name: 'Tumkrig',
    description: 'Bäst av tre. Vinnaren får 3 mana, förloraren tappar 3.',
    manaCost: 5,
    rarity: CardRarity.EPIC,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'mana',
        value: 3
      },
      loserEffect: {
        type: 'mana',
        value: -3
      }
    },
    requiresTarget: true,
    color: 'rose',
    isChallenge: true,
  },
  {
    id: 'name-the-most-car-brands',
    name: 'Namnkrig · Bilmärken',
    description: 'Turas om att nämna bilmärken. Först att tveka eller upprepa förlorar upp till 4 mana till vinnaren.',
    manaCost: 6,
    rarity: CardRarity.EPIC,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'manaStealer',
        value: 4
      },
      loserEffect: {
        type: 'manaBurn',
        value: 4
      },
    },
    requiresTarget: true,
    color: 'cyan',
    isChallenge: true,
  },
  {
    id: 'name-the-most-pokemon',
    name: 'Namnkrig · Pokémon',
    description: 'Nämn en ny Pokémon var. Först att tveka eller upprepa förlorar upp till 5 mana till vinnaren.',
    manaCost: 6,
    rarity: CardRarity.EPIC,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'manaStealer',
        value: 5
      },
      loserEffect: {
        type: 'manaBurn',
        value: 5
      },
    },
    requiresTarget: true,
    color: 'yellow',
    isChallenge: true,
  },
  {
    id: 'name-the-most-countries',
    name: 'Namnkrig · Länder',
    description: 'Nämn ett nytt land var. Först att tveka eller upprepa förlorar upp till 4 mana till vinnaren.',
    manaCost: 6,
    rarity: CardRarity.EPIC,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'manaStealer',
        value: 4
      },
      loserEffect: {
        type: 'manaBurn',
        value: 4
      },
    },
    requiresTarget: true,
    color: 'blue',
    isChallenge: true,
  },
  {
    id: 'mana-explosion',
    name: 'Värmestugan',
    description: 'Alla får +4 i berusning.',
    manaCost: 6,
    rarity: CardRarity.EPIC,
    type: 'aoe',
    effect: {
      type: 'manaIntake',
      value: 4
    },
    requiresTarget: false,
    color: 'orange'
  },
  {
    id: 'party-round',
    name: 'Laget bjuder',
    description: 'Alla får 2 mana.',
    manaCost: 0,
    rarity: CardRarity.EPIC,
    type: 'aoe',
    effect: {
      type: 'mana',
      value: 2
    },
    requiresTarget: false,
    color: 'green'
  },
  {
    id: 'breath-test',
    name: 'Poliskontroll',
    description: 'Den med högst berusning tappar 6 mana.',
    manaCost: 5,
    rarity: CardRarity.EPIC,
    type: 'aoe',
    effect: {
      type: 'drunkestPlayerDamage',
      value: -6
    },
    requiresTarget: false,
    color: 'red'
  },
  {
    id: 'mana-roulette',
    name: 'Stugroulette',
    description: 'En slumpad spelare får +6 i berusning.',
    manaCost: 4,
    rarity: CardRarity.EPIC,
    type: 'aoe',
    effect: {
      type: 'roulette',
      value: 6
    },
    requiresTarget: false,
    color: 'purple'
  },
  {
    id: 'potentiation',
    name: 'Dubbeltempo',
    description: 'Höj målets berusning med 80 %.',
    manaCost: 4,
    rarity: CardRarity.EPIC,
    type: 'normal',
    effect: {
      type: 'manaIntakeMultiply',
      value: 1.8
    },
    requiresTarget: true,
    color: 'indigo'
  },
  {
    id: 'clockwork-chug',
    name: 'Tidstjuven',
    description: 'Lägg 90 sekunder på målets klocka.',
    manaCost: 6,
    rarity: CardRarity.EPIC,
    type: 'targeted',
    effect: {
      type: 'drunkTimer',
      value: 90
    },
    requiresTarget: true,
    color: 'sky'
  }
];
