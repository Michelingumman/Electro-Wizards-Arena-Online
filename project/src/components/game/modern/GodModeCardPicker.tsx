import { useState } from 'react';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Card } from '../../../types/game';
import { CardBase, CardRarity } from '../../../types/cards';
import { CAN_CUP_CARDS } from '../../../config/cards/pools/canCup';

interface GodModeCardPickerProps {
    isOpen: boolean;
    onClose: () => void;
    onPickCard: (cardBase: CardBase) => void;
    replacingCard: Card | null;
}

const RARITY_ORDER: CardRarity[] = [CardRarity.COMMON, CardRarity.RARE, CardRarity.EPIC, CardRarity.LEGENDARY];

const rarityLabels = { common: 'Vanliga', rare: 'Sällsynta', epic: 'Episka', legendary: 'Legendariska' };

export function GodModeCardPicker({ isOpen, onClose, onPickCard, replacingCard }: GodModeCardPickerProps) {
    const [selectedRarity, setSelectedRarity] = useState<CardRarity | 'all'>('all');

    const filteredCards = selectedRarity === 'all'
        ? CAN_CUP_CARDS
        : CAN_CUP_CARDS.filter(c => c.rarity === selectedRarity);

    const grouped = RARITY_ORDER.map(rarity => ({
        rarity,
        cards: filteredCards.filter(c => c.rarity === rarity),
    })).filter(g => g.cards.length > 0);

    if (!isOpen) return null;
    return <ArenaDialog title="Välj testkort" eyebrow={'Byt ut ' + replacingCard?.name} onDismiss={onClose}>
        <label>Korttyp
            <select value={selectedRarity} onChange={e => setSelectedRarity(e.target.value as CardRarity | 'all')}>
                <option value="all">Alla</option>
                {RARITY_ORDER.map(r => <option key={r} value={r}>{rarityLabels[r]}</option>)}
            </select>
        </label>
        {grouped.map(({ rarity, cards }) => <section key={rarity} className="grid gap-2">
            <h3 className="eyebrow">{rarityLabels[rarity]}</h3>
            {cards.map(card => <button key={card.id} className="playing-card p-3 text-left text-sm"
                data-rarity={rarity} onClick={() => onPickCard(card)}>
                <strong>{card.name}</strong> · {card.sipCost ?? card.manaCost} klunkar
                <span className="block text-white/75">{card.description}</span>
            </button>)}
        </section>)}
    </ArenaDialog>;
}
