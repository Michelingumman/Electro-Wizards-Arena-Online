import { CardBase, CardRarity } from '../../../types/cards';

export const RARE_CARDS: CardBase[] = [
  {
    id: 'rhyme-relay',
    name: 'Rimstafett',
    description: 'Välj ett ord. Turas om att rimma utan upprepning. Först att tveka tappar 2 mana. Vinnaren får 2.',
    manaCost: 2,
    rarity: CardRarity.RARE,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: { type: 'mana', value: 2 },
      loserEffect: { type: 'mana', value: -2 },
    },
    isChallenge: true,
    requiresTarget: true,
  },
  {
    id: 'duct-tape',
    name: 'Balans i benen',
    description: 'Sänk din berusning med 6.',
    manaCost: 3,
    rarity: CardRarity.RARE,
    type: 'normal',
    effect: {
      type: 'manaIntake',
      value: -6
    },
    requiresTarget: false,
    color: 'amber'
  },
  {
    id: 'bacta-spray',
    name: 'Extra liftkort',
    description: 'Få 2 mana, även över maxgränsen.',
    manaCost: 0,
    rarity: CardRarity.RARE,
    type: 'normal',
    effect: {
      type: 'maxMana',
      value: 2
    },
    requiresTarget: false,
    color: 'lime'
  },
  {
    id: 'mana-drain',
    name: 'Skidpass-stöld',
    description: 'Stjäl upp till 5 mana från målet.',
    manaCost: 4,
    rarity: CardRarity.RARE,
    type: 'targeted',
    effect: {
      type: 'manaDrain',
      value: 5
    },
    requiresTarget: true,
    color: 'blue'
  },
  {
    id: 'mana-transfer',
    name: 'Lagspel i liften',
    description: 'Ge upp till 4 av dina mana till en annan spelare.',
    manaCost: 0,
    rarity: CardRarity.RARE,
    type: 'targeted',
    effect: {
      type: 'manaTransfer',
      value: 4
    },
    requiresTarget: true,
    color: 'violet'
  },
  {
    id: 'sobering-potion',
    name: 'Kall dusch',
    description: 'Nollställ din berusning.',
    manaCost: 4,
    rarity: CardRarity.RARE,
    type: 'normal',
    effect: {
      type: 'soberingPotion',
      value: 0
    },
    requiresTarget: false,
    color: 'emerald'
  },
  {
    id: 'mana-shield',
    name: 'Hjälm och ryggskydd',
    description: 'Blockera nästa riktade skada eller manastöld.',
    manaCost: 1,
    rarity: CardRarity.RARE,
    type: 'normal',
    effect: {
      type: 'manaShield',
      value: 1
    },
    requiresTarget: false,
    color: 'cyan'
  },
  {
    id: 'challice-of-focus',
    name: 'Vattenrunda',
    description: 'Sänk allas berusning med 2.',
    manaCost: 1,
    rarity: CardRarity.RARE,
    type: 'aoe',
    effect: {
      type: 'manaIntake',
      value: -2
    },
    requiresTarget: false,
    color: 'indigo'
  },
  {
    id: 'five-minute-breather',
    name: 'Frizon',
    description: 'Dra av 90 sekunder från din klocka.',
    manaCost: 4,
    rarity: CardRarity.RARE,
    type: 'normal',
    effect: {
      type: 'drunkTimer',
      value: -90
    },
    requiresTarget: false,
    color: 'teal'
  },
  {
    id: 'blame-shift',
    name: 'Skyll på någon',
    description: 'Målet får 60 sekunder extra. En annan spelare får 60 sekunders avdrag.',
    manaCost: 5,
    rarity: CardRarity.RARE,
    type: 'targeted',
    effect: {
      type: 'drunkTimerShift',
      value: 60
    },
    requiresTarget: true,
    color: 'fuchsia'
  },
  {
    id: 'shot-contest',
    name: 'Stugduell',
    description: 'Tävla i sten, sax, påse. Vinnaren får 2 mana, förloraren +5 i berusning.',
    manaCost: 4,
    rarity: CardRarity.RARE,
    type: 'challenge',
    effect: {
      type: 'challenge',
      value: 0,
      winnerEffect: {
        type: 'mana',
        value: 2
      },
      loserEffect: {
        type: 'manaIntake',
        value: 5
      }
    },
    requiresTarget: true,
    color: 'amber',
    isChallenge: true,
  }
  // {
  //   id: 'guardian',
  //   name: 'Guardian Angel',
  //   description: 'Heal yourself for 3 HP and shield for 1 turn',
  //   manaCost: 2.0,
  //   rarity: CardRarity.RARE,
  //   type: 'utility',
  //   effect: { type: 'heal', value: 0.0 },
  //   requiresTarget: true,
  //   color: RARITY_COLORS[CardRarity.RARE]
  // }
];


