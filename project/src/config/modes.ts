import { Beer, MountainSnow, Swords } from 'lucide-react';
import { GameMode } from '../types/game';

export const modes = [
  { id: 'classic', title: 'Classic Duel', icon: Swords,
    description: 'Samla flest poäng' },
  { id: 'afterski', title: 'Afterski Arena', icon: MountainSnow,
    description: 'Håll tiden nere' },
  { id: 'can-cup', title: 'Can Cup', icon: Beer,
    description: 'Skydda din burk' },
] as const;

export function getMode(id?: GameMode) {
  return modes.find(mode => mode.id === (id === 'modern' ? 'afterski' : id)) ?? modes[0];
}
