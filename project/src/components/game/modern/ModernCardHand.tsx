import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../../ui/Button';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Beer, Droplet, Shield, Swords, Wrench, Zap } from 'lucide-react';
import { Card, GameMode } from '../../../types/game';
import { isChallengeCard } from '../../../utils/challengeCard';

// Keep compound names readable on four narrow cards, even without a Swedish hyphenation dictionary.
function handTitle(name: string) {
    return name.replace(/(stäm|bryt|Nykter|Dubbel|Vatten|BOTTEN|Fjäll|stuge|Polis|Stirr|Pist|Värme|Stug|Bords|Straff|Tung|Lag|Tids|Rim|Arm)(?=\p{L})/gu, '$1\u00ad')
        .replace('ultimatum', 'ulti\u00admatum')
        .replace('kontrollanten', 'kontroll\u00adanten')
        .replace('Legendarisk', 'Legen\u00addarisk');
}

interface ModernCardHandProps {
    cards: Card[];
    onPlayCard: (card: Card) => void;
    onCancelSelection?: () => void;
    disabled: boolean;
    currentMana: number;
    selectedCard: Card | null;
    gameMode?: GameMode;
    godMode?: boolean;
    onGodModePick?: (card: Card) => void;
    cardReason: (card: Card) => string;
}

export function ModernCardHand({
    cards,
    onPlayCard,
    onCancelSelection,
    disabled,
    currentMana,
    selectedCard,
    gameMode = 'afterski',
    godMode = false,
    onGodModePick,
    cardReason,
}: ModernCardHandProps) {
    const [activeId, setActiveId] = useState('');
    const card = cards.find(c => c.id === activeId);
    const cup = gameMode === 'can-cup';
    const Cost = cup ? Beer : Droplet;
    const cost = (item: Card) => cup ? item.sipCost ?? item.manaCost : item.manaCost;
    const unavailable = !cup && card && currentMana < card.manaCost;
    const reason = disabled ? 'Vänta på din tur' : unavailable ? 'För lite mana' : card ? cardReason(card) : '';

    if (selectedCard) return <button className="arena-primary" onClick={onCancelSelection}>
      Avbryt · {selectedCard.name}
    </button>;

    return <>
      <section className="mx-auto flex w-full max-w-xl shrink-0 justify-center gap-1.5 px-2 pb-2 pt-3" aria-label="Din hand">
        {cards.map((item, index) => {
          const Icon = isChallengeCard(item) ? Swords : /Water|Shield|Potion|TopUp/.test(item.effect.type) ? Shield : Zap;
          return <motion.button key={item.id} className="playing-card hand-card" data-rarity={item.rarity}
            aria-label={item.name + ', ' + cost(item) + (cup ? cost(item) === 1 ? ' klunk' : ' klunkar' : ' mana')}
            whileTap={{ scale: .96 }} transition={{ duration: .22, ease: "easeOut" }}
            initial={{ y: 16, opacity: 0.6 }} animate={{ y: 0, opacity: 1, rotate: (index - (cards.length - 1) / 2) * 2 }}
            onClick={() => setActiveId(item.id)}>
            <span className="flex items-center gap-0.5 font-bold"><Icon size={16} className="mr-auto"/><Cost size={13}/>{cost(item)}</span>
            <strong>{handTitle(item.name)}</strong>
          </motion.button>;
        })}
      </section>
      {card && <ArenaDialog title={card.name} onDismiss={() => setActiveId('')}
        eyebrow={cost(card) + (cup ? cost(card) === 1 ? ' klunk' : ' klunkar' : ' mana')}>
        <p>{card.description}</p>
        <Button disabled={Boolean(reason)} onClick={() => {
          setActiveId('');
          onPlayCard(card);
        }}>{reason || (isChallengeCard(card) ? 'Utmana' : card.requiresTarget ? 'Välj mål' : 'Spela kort')}</Button>
        {godMode && <Button variant="secondary" onClick={() => {
          setActiveId('');
          onGodModePick?.(card);
        }}><Wrench size={17} className="inline mr-2"/>Byt testkort</Button>}
      </ArenaDialog>}
    </>;
}
