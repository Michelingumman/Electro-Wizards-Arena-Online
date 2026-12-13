import type { GameActionSegment } from '../types/game';

export function magnitude(s: GameActionSegment) {
  // For a group effect the primary target may be the caster paying the card cost.
  if (s.cardType === 'aoeDamage' || s.cardType === 'roulette') return '';
  if (s.targetDamage && s.targetDamage > 0) return '−' + s.targetDamage;
  if (s.targetManaDelta) return (s.targetManaDelta > 0 ? '+' : '−') + Math.abs(+s.targetManaDelta.toFixed(1));
  return '';
}
