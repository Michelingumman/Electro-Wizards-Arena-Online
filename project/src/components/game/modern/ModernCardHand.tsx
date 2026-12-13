import { useEffect, useRef, useState, type CSSProperties, type ComponentProps } from 'react';
import { AnimatePresence, motion, useReducedMotion, useIsPresent } from 'framer-motion';
import { Button } from '../../ui/Button';
import { Pixel } from '../../ui/Pixel';
import { cardTile } from '../../../utils/cardTile';
import { Beer, Droplet, Wrench, X } from 'lucide-react';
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
    pending?: boolean;
    currentMana: number;
    selectedCard: Card | null;
    gameMode?: GameMode;
    godMode?: boolean;
    onGodModePick?: (card: Card) => void;
    cardReason: (card: Card) => string;
}

function Preview(props: ComponentProps<typeof motion.div>) {
    const present = useIsPresent();
    return <motion.div {...props} aria-hidden={!present} ref={node => { if (node) node.inert = !present; }}/>;
}

export function ModernCardHand({
    cards,
    onPlayCard,
    onCancelSelection,
    disabled,
    pending,
    currentMana,
    selectedCard,
    gameMode = 'afterski',
    godMode = false,
    onGodModePick,
    cardReason,
}: ModernCardHandProps) {
    const [activeId, setActiveId] = useState('');
    const hand = useRef<HTMLElement>(null);
    const reduced = useReducedMotion();
    useEffect(() => {
      if (!activeId) return;
      function outside(e: PointerEvent) {
        const target = e.target as HTMLElement;
        if (!hand.current?.contains(target) || !target.closest('.hand-card,.card-peek')) setActiveId('');
      }
      function escape(e: KeyboardEvent) {
        if (e.key !== 'Escape') return;
        hand.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
        setActiveId('');
      }
      document.addEventListener('pointerdown', outside);
      document.addEventListener('keydown', escape);
      return () => {
        document.removeEventListener('pointerdown', outside);
        document.removeEventListener('keydown', escape);
      };
    }, [activeId]);
    useEffect(() => { if (pending) setActiveId(''); }, [pending]);
    const card = cards.find(c => c.id === activeId);
    const cup = gameMode === 'can-cup';
    const Cost = cup ? Beer : Droplet;
    const cost = (item: Card) => cup ? item.sipCost ?? item.manaCost : item.manaCost;
    const unavailable = !cup && card && currentMana < card.manaCost;
    const reason = pending ? 'Bekräfta först' : disabled ? 'Vänta på din tur' : unavailable ? 'För lite mana' : card ? cardReason(card) : '';

    if (selectedCard) return <button className="arena-primary" onClick={onCancelSelection}>
      Avbryt · {selectedCard.name}
    </button>;

    const indexOf = (item: Card) => cards.indexOf(item) - (cards.length - 1) / 2;
    const label = (item: Card) => cost(item) + (cup ? cost(item) === 1 ? ' klunk' : ' klunkar' : ' mana');
    const offset = card ? indexOf(card) : 0;
    return <section ref={hand} className="card-fan" aria-label="Din hand" data-open={!!card}>
      {cards.map(item => {
        const open = item === card;
        return <button key={item.id} className="playing-card hand-card" data-rarity={item.rarity}
          style={{ '--offset': indexOf(item), '--drop': Math.abs(indexOf(item)) } as CSSProperties}
          aria-label={item.name + ', ' + label(item)} aria-pressed={open}
          onClick={() => setActiveId(open ? '' : item.id)}>
          <span className="card-price"><Cost size={13}/>{cost(item)}</span>
          <Pixel name={cardTile(item)}/>
          <strong>{handTitle(item.name)}</strong>
        </button>;
      })}
      <AnimatePresence>
        {card && <Preview key={card.id} role="dialog" aria-label={card.name}
          className="playing-card card-peek" data-rarity={card.rarity}
          initial={reduced ? false : { opacity: 0, y: 120, x: offset * 74, scale: .48, rotate: offset * 10 }}
          animate={{ opacity: 1, y: 0, x: 0, scale: 1, rotate: 0 }}
          exit={reduced ? {opacity:0} : { opacity: 0, y: 100, x: offset * 74, scale: .48, rotate: offset * 10 }}
          transition={{ duration: reduced ? 0 : .18, ease: 'easeOut' }}>
          <div className="flex items-center gap-3">
            <Pixel name={cardTile(card)}/>
            <div className="min-w-0 flex-1">
              <span className="eyebrow">{label(card)}</span>
              <h2 className="display-text break-words text-[28px]">{card.name}</h2>
            </div>
            <button type="button" className="arena-icon" aria-label="Stäng" onClick={()=>setActiveId('')}><X size={20}/></button>
          </div>
          <p>{card.description}</p>
          <Button disabled={Boolean(reason)} onClick={() => {
            setActiveId('');
            onPlayCard(card);
          }}>{reason || (isChallengeCard(card) ? 'Utmana' : card.requiresTarget ? 'Välj mål' : 'Spela kort')}</Button>
          {godMode && <Button variant="secondary" onClick={() => {
            setActiveId('');
            onGodModePick?.(card);
          }}><Wrench size={17} className="inline mr-2"/>Byt testkort</Button>}
        </Preview>}
      </AnimatePresence>
    </section>;
}
