import { GAME_CONFIG } from './gameConfig';
import { GameMode } from '../types/game';

export const modes = [
  { id: 'classic', title: 'Classic Duel',
    description: 'Samla flest poäng' },
  { id: 'afterski', title: 'Afterski Arena',
    description: 'Håll tiden nere' },
  { id: 'can-cup', title: 'Can Cup',
    description: 'Skydda din burk' },
  { id: 'derby', title: 'Gissa gänget',
    description: 'Gissa hur många som svarar ja' },
  { id: 'bar', title: 'Bar mot bar',
    description: 'Bordsskålar, drinkgåtor och bluffar i lag' },
] as const;

export const roomLimit = (mode?: GameMode) => mode === 'derby' || mode === 'bar' ? 30 : GAME_CONFIG.MAX_PLAYERS;

export function getMode(id?: GameMode) {
  return modes.find(mode => mode.id === (id === 'modern' ? 'afterski' : id)) ?? modes[0];
}
