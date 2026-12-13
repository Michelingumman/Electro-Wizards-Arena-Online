import { CardBase, CardRarity } from '../../../types/cards';
import { GAME_CONFIG } from '../../gameConfig';
import { RARITY_COLORS } from '../rarities';

export const LEGENDARY_CARDS: CardBase[] = [
  // {
  //   id: 'infinite-void',
  //   name: "Gojo's: Infinite Void",
  //   description: "For the next turn, all opponents' mana costs are doubled, and their card effects are reduced by half.",
  //   manaCost: 5.0,
  //   rarity: CardRarity.LEGENDARY,
  //   type: 'legendary',
  //   effect: { type: 'infiniteVoid', value: 1.0 },
  //   requiresTarget: false,
  //   color: RARITY_COLORS[CardRarity.LEGENDARY],
  //   isLegendary: true,
  //   flavorText: 'Throughout Heaven and Earth, I alone am the honored one.'
  // },
  // {
  //   id: 'titan-form',
  //   name: "Eren Jaeger's: Titan",
  //   description: 'Transform into a Titan for 3 turns. Gain +10 HP, deal +3 damage with all cards, and become immune to single-target effects.',
  //   manaCost: 6.0,
  //   rarity: CardRarity.LEGENDARY,
  //   type: 'legendary',
  //   effect: { type: 'titan', value: 3.0 },
  //   requiresTarget: false,
  //   color: RARITY_COLORS[CardRarity.LEGENDARY],
  //   isLegendary: true,
  //   flavorText: "If you win, you live. If you lose, you die. If you don't fight, you can't win!"
  // },
  {
    id: 'eyy-jag-kommer-lacka-ur-assa',
    name: 'Liftkön kokar',
    description: 'Dubbla din återstående mana och få +10 i berusning.',
    manaCost: 2,
    rarity: CardRarity.LEGENDARY,
    type: 'normal',
    effect: {
      type: 'manaDouble',
      value: 10
    },
    requiresTarget: false,
    color: 'rose'
  },
  {
    id: 'agh-det-hander-ju-inte',
    name: 'Det händer igen!',
    description: 'Alla andra får +6 i berusning.',
    manaCost: 8,
    rarity: CardRarity.LEGENDARY,
    type: 'aoe',
    effect: {
      type: 'manaIntakeOthers',
      value: 6
    },
    requiresTarget: false,
    color: 'orange'
  },
  {
    id: 'guld',
    name: 'Alla till baren',
    description: 'Sätt allas berusning till 100 %.',
    manaCost: 8,
    rarity: CardRarity.LEGENDARY,
    type: 'aoe',
    effect: {
      type: 'setAllToDrunk',
      value: 0
    },
    requiresTarget: false,
    color: 'yellow'
  },
  {
    id: 'shot-master',
    name: 'Afterski-mästaren',
    description: 'Tävla i ordkedja. Nästa ord börjar på förra ordets sista bokstav. Vinnaren blir nykter, förlorarens berusning dubblas.',
    manaCost: 8,
    rarity: CardRarity.LEGENDARY,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'resetManaIntake',
        value: 0
      },
      loserEffect: {
        type: 'manaIntakeMultiply',
        value: 2
      }
    },
    requiresTarget: true,
    color: 'emerald',
    isChallenge: true,
  },
  {
    id: 'bar-tycoon',
    name: 'Fjällstugemagnat',
    description: 'Få 7 mana, även över maxgränsen.',
    manaCost: 2,
    rarity: CardRarity.LEGENDARY,
    type: 'normal',
    effect: {
      type: 'maxManaAndMana',
      value: 7
    },
    requiresTarget: false,
    color: 'indigo'
  },
  {
    id: 'mana-master',
    name: 'Pistkontrollanten',
    description: 'Stjäl upp till 2 mana per motståndare.',
    manaCost: 5,
    rarity: CardRarity.LEGENDARY,
    type: 'aoe',
    effect: {
      type: 'manaStealAll',
      value: 2
    },
    requiresTarget: false,
    color: 'violet'
  },
  {
    id: 'divine-intervention',
    name: 'Skidgudens timeout',
    description: 'Alla blir nyktra och får 4 mana.',
    manaCost: 4,
    rarity: CardRarity.LEGENDARY,
    type: 'aoe',
    effect: {
      type: 'divineIntervention',
      value: 4
    },
    requiresTarget: false,
    color: 'blue'
  },
  {
    id: 'fellan',
    name: 'Ah eller hur',
    description: 'Håll masken i en duell. Först att skratta tappar all mana. Vinnaren får full mana.',
    manaCost: 7,
    rarity: CardRarity.LEGENDARY,
    type: 'challenge',
    effect: {
      type: 'fellan',
      value: 0.0,
      challengeEffects: {
        winner: { type: 'fellan_won', value: GAME_CONFIG.MAX_MANA },
        loser: { type: 'fellan_lost', value: 0.0 }
      }
    },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.LEGENDARY],
    isChallenge: true,
    isLegendary: true,
    flavorText: ""
  },
  {
    id: 'markus',
    name: 'Markus fuskfil',
    description: 'Byt två kort i handen mot legendariska kort.',
    manaCost: 5,
    rarity: CardRarity.LEGENDARY,
    type: 'legendary',
    effect: { type: 'markus', value: 0.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.LEGENDARY],
    isChallenge: false,
    isLegendary: true,
    flavorText: "--- Markus: Va fan göru mannen... "
  },
  // // {
  // //   id: 'sam',
  // //   name: "SORRY I'M LATE",
  // //   description: 'Leave the group temporarily. Opponents cant target you for 2 turns.',
  // //   manaCost: 5.0,
  // //   rarity: CardRarity.LEGENDARY,
  // //   type: 'legendary',
  // //   effect: { type: 'sam', value: 3.0 },
  // //   requiresTarget: false,
  // //   color: RARITY_COLORS[CardRarity.LEGENDARY],
  // //   isChallenge: false,
  // //   isLegendary: true,
  // //   flavorText: "--- Sam: Kan inte komma"
  // // },
  {
    id: 'adam',
    name: 'Lagkaptenens ultimatum',
    description: 'Alla andra byter ut sina legendariska kort och tappar 1 mana plus 1 per legendariskt kort du har.',
    manaCost: 7,
    rarity: CardRarity.LEGENDARY,
    type: 'legendary',
    effect: { type: 'adam', value: 3.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.LEGENDARY],
    isChallenge: false,
    isLegendary: true,
    flavorText: ""
  },
  {
    id: 'ultimate-binge',
    name: 'Hela stugan skålar',
    description: 'Alla andra får 4 mana och +4 i berusning.',
    manaCost: 6.0,
    rarity: CardRarity.LEGENDARY,
    type: 'aoe-damage',
    effect: { type: 'aoeManaBurst', value: 4.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.LEGENDARY]
  },
  {
    id: 'legendary-challenge',
    name: 'Legendarisk stugduell',
    description: 'Hitta på en historia ett ord i taget. Först att tveka får dubbel berusning. Vinnaren blir nykter.',
    manaCost: 5.0,
    rarity: CardRarity.LEGENDARY,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0.0,
      challenge: {
        type: 'legendary-challenge',
        winnerEffect: { type: 'resetIntake', value: 0.0 },
        loserEffect: { type: 'manaIntakeMultiplier', value: 2.0 }
      }
    },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.LEGENDARY],
    isChallenge: true,
  },
  {
    id: 'gold-card',
    name: 'Gyllene lever',
    description: 'Få 8 mana och sänk din berusning med 80 %.',
    manaCost: 3,
    rarity: CardRarity.LEGENDARY,
    type: 'utility',
    effect: { type: 'goldenLiver', value: 8.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.LEGENDARY]
  },
  {
    id: 'mana-hurricane',
    name: 'Snöstorm',
    description: 'Blanda om allas mana och berusning slumpmässigt.',
    manaCost: 7.0,
    rarity: CardRarity.LEGENDARY,
    type: 'utility',
    effect: { type: 'manaHurricane', value: 0.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.LEGENDARY]
  },
  {
    id: 'party-master',
    name: 'Afterski-chef',
    description: 'Sänk din berusning med 4 och höj målets med 4.',
    manaCost: 5,
    rarity: CardRarity.LEGENDARY,
    type: 'utility',
    effect: { type: 'partyMaster', value: 0.0 },
    requiresTarget: true,
    color: RARITY_COLORS[CardRarity.LEGENDARY]
  },
  {
    id: 'divine-sobriety',
    name: 'Nykter reset',
    description: 'Nollställ din berusning och få 4 mana.',
    manaCost: 2,
    rarity: CardRarity.LEGENDARY,
    type: 'utility',
    effect: { type: 'divineSobriety', value: 4.0 },
    requiresTarget: false,
    color: RARITY_COLORS[CardRarity.LEGENDARY]
  }
  // ,
  // {
  //   id: 'said',
  //   name: "BORGMÄSTAREN",
  //   description: 'set all opponents helath and mana to 1',
  //   manaCost: 5.0,
  //   rarity: CardRarity.LEGENDARY,
  //   type: 'legendary',
  //   effect: { type: 'said', value: 3.0 },
  //   requiresTarget: false,
  //   color: RARITY_COLORS[CardRarity.LEGENDARY],
  //   isChallenge: false,
  //   isLegendary: true,
  //   flavorText: ""
  // }
];
