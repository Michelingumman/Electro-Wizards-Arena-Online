import { Beaker } from 'lucide-react';

interface Props {
  manaDrinkAmount: number;
  onDrink: () => void;
  disabled: boolean;
}

export function GameControls({ manaDrinkAmount, onDrink, disabled }: Props) {
  return (
    <button className="arena-secondary flex shrink-0 items-center justify-center gap-1.5 text-[var(--mode)] disabled:opacity-60"
      onClick={onDrink} disabled={disabled} title="Ökar även din berusning">
      <Beaker size={17}/> +{manaDrinkAmount} mana
    </button>
  );
}
