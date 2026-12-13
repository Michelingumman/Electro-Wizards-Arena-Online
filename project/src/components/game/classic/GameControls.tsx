import { Beaker } from 'lucide-react';
import type { Player, GameSettings } from '../../../types/game';
import { GAME_CONFIG } from '../../../config/gameConfig';

interface Props {
  player: Player;
  settings?: GameSettings;
  onDrink: () => void;
  disabled: boolean;
}

export function GameControls({ player, settings, onDrink, disabled }: Props) {
  const cost = (settings?.manaDrinkAmount ?? GAME_CONFIG.MANA_DRINK_AMOUNT) * (player.potionMultiplier?.value ?? 1);
  const space = (settings?.maxMana ?? GAME_CONFIG.MAX_MANA) - player.mana;
  const gain = Math.min(space, cost);
  return (
    <button className="arena-secondary mana-refill flex shrink-0 items-center justify-center gap-1.5 text-[var(--mode)] disabled:opacity-60"
      onClick={onDrink} disabled={disabled || space <= 0}>
      <Beaker size={17}/>
      {space <= 0 ? 'Full mana' : <span className="grid">
        +{+gain.toFixed(2)} mana
        <small className="text-xs text-white/85">+{+cost.toFixed(2)} berusning</small>
      </span>}
    </button>
  );
}
