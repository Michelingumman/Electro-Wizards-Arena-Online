import type { GameActionSegment } from '../types/game';

export function magnitude(s: GameActionSegment) {
  if (s.targetDamage && s.targetDamage > 0) return '−' + s.targetDamage;
  if (s.targetManaDelta) return (s.targetManaDelta > 0 ? '+' : '−') + Math.abs(+s.targetManaDelta.toFixed(1));
  return '';
}
