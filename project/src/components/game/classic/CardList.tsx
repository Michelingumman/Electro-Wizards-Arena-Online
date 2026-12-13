import { Card } from '../../../types/game';
import { Droplet, Swords, Zap } from 'lucide-react';
import { isChallengeCard } from '../../../utils/challengeCard';

interface CardListProps {
  cards: Card[];
  onPlayCard: (card: Card) => void;
  disabled: boolean;
  currentMana: number;
  selectedCard: Card | null;
}

export function CardList({ cards, onPlayCard, disabled, currentMana, selectedCard }: CardListProps) {
  return <section className="grid grid-cols-2 gap-2" aria-label="Din hand">
    {cards.map(card => {
      const Icon = isChallengeCard(card) ? Swords : Zap;
      return <button key={card.id} className="playing-card deal-in min-h-36 p-3.5 text-left" data-rarity={card.rarity}
        disabled={disabled || card.manaCost > currentMana} aria-pressed={selectedCard?.id === card.id}
        onClick={() => { onPlayCard(card); if (card.requiresTarget) window.scrollTo(0, 0); }}>
        <span className="flex items-center gap-1 text-sm font-bold">
          <Icon className="mr-auto" size={18}/><Droplet size={14}/>{card.manaCost}
        </span>
        <strong className="mt-3 block text-[15px]">{card.name}</strong>
        <span className="mt-1 block text-[13px] leading-snug text-white/75">{card.description}</span>
        {currentMana < card.manaCost && <span className="text-xs text-amber-200">För lite mana</span>}
      </button>;
    })}
  </section>;
}
