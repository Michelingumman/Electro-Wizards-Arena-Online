import type { GameMode, Card } from '../types/game';
import { isChallengeCard } from './challengeCard';

export function gameTile(mode: GameMode) {
  return mode === 'modern' ? 'afterski' : mode;
}
export function cardTile(card: Card) {
  if (isChallengeCard(card)) return 'classic';
  const type = card.effect.type;
  if (/Shield|Bathroom|Alliance/i.test(type)) return 'shield';
  if (/Water|Potion|TopUp|Refill/i.test(type)) return 'water';
  if (/snö|isig|ski|fjäll/i.test(card.name)) return 'afterski';
  if (/damage|burst|fire/i.test(type)) return 'flame';
  if (/Swap|Relay|Steal|Heist/.test(type)) return 'magic';
  if (/Trouble|Vampire|RemoveDefense|Botten/.test(type)) return 'flame';
  if (/Truce|Holy/.test(type)) return 'shield';
  if (type.startsWith('canCup')) return 'can-cup';
  return 'magic';
}
