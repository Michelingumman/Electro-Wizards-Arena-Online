import { useState } from 'react';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { PendingCanCupReplacementChoice } from '../../../types/game';

interface CanCupReplacementChoiceModalProps {
    choice: PendingCanCupReplacementChoice;
    onChoose: (cardId: string) => Promise<void>;
}

export function CanCupReplacementChoiceModal({ choice, onChoose }: CanCupReplacementChoiceModalProps) {
  const [saving, setSaving] = useState(false);
  return <ArenaDialog title="Välj ditt nästa kort" eyebrow={choice.sourceCardName}>
    <p className="text-sm">Valet avslutar din tur.</p>
    {choice.options.map(card => <button key={card.id} type="button" className="playing-card p-4 text-left"
      data-rarity={card.rarity} disabled={saving} onClick={async () => {
        setSaving(true);
        try { await onChoose(card.id); } finally { setSaving(false); }
      }}>
      <strong>{card.name}</strong> · {card.sipCost ?? card.manaCost} klunkar
      <span className="mt-1 block text-sm text-white/80">{card.description}</span>
    </button>)}
  </ArenaDialog>;
}
