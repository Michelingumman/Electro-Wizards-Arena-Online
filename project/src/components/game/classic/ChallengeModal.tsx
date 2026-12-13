import { useState, useEffect } from 'react';
import { Card, Player } from '../../../types/game';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Button } from '../../ui/Button';
import { isNamingChallengeCard } from '../../../utils/challengeCard';

interface ChallengeModalProps {
  card: Card;
  players: Player[];
  currentPlayerId: string;
  eligiblePlayerIds?: string[];
  onConfirm: (winnerId: string, loserId: string) => void;
  onCancel: () => void;
}

export function ChallengeModal({
  card,
  players,
  currentPlayerId,
  eligiblePlayerIds,
  onConfirm,
  onCancel
}: ChallengeModalProps) {
  const [winnerId, setWinnerId] = useState<string>('');
  const [loserId, setLoserId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Reset error when selections change
  useEffect(() => {
    setError(null);
  }, [winnerId, loserId]);

  const eligiblePlayers = eligiblePlayerIds && eligiblePlayerIds.length > 0
    ? eligiblePlayerIds.flatMap(id => players.filter(player => player.id === id))
    : players;
  const currentPlayerName = players.find((player) => player.id === currentPlayerId)?.name ?? 'Värden';

  const isEffectObject = (effect: unknown): effect is { type: string; value: number } => {
    if (!effect || typeof effect !== 'object') return false;
    const maybeEffect = effect as { type?: unknown; value?: unknown };
    return typeof maybeEffect.type === 'string' && typeof maybeEffect.value === 'number';
  };

  const getChallengeEffects = () => {
    try {
      const winnerEffect = card.effect.winnerEffect
        ?? card.effect.challenge?.winnerEffect
        ?? (isEffectObject((card.effect.challengeEffects as { winner?: unknown } | undefined)?.winner)
          ? (card.effect.challengeEffects as { winner: { type: string; value: number } }).winner
          : null);
      const loserEffect = card.effect.loserEffect
        ?? card.effect.challenge?.loserEffect
        ?? (isEffectObject((card.effect.challengeEffects as { loser?: unknown } | undefined)?.loser)
          ? (card.effect.challengeEffects as { loser: { type: string; value: number } }).loser
          : null);

      if (winnerEffect && loserEffect) {
        return {
          winEffect: getEffectDescription(winnerEffect),
          loseEffect: getEffectDescription(loserEffect),
        };
      }

      // Legacy fallback for old cards that might miss explicit loser effect in DB snapshots.
      if (card.id === 'ol-havf') {
        return {
          winEffect: '+5 Mana',
          loseEffect: '+10 i berusning',
        };
      }
      if (card.id === 'got-big-muscles') {
        return {
          winEffect: '+3 Mana',
          loseEffect: '-4 Mana',
        };
      }
      if (card.id === 'shot-contest') {
        return {
          winEffect: '+2 Mana',
          loseEffect: '+6 i berusning',
        };
      }
      if (card.id === 'shot-master') {
        return {
          winEffect: 'Nykter',
          loseEffect: 'Dubbel berusning',
        };
      }
      if (isNamingChallengeCard(card)) {
        const value = card.effect.winnerEffect?.value || card.effect.challenge?.winnerEffect?.value || 4;
        return {
          winEffect: `Stjäl ${value} mana`,
          loseEffect: `Förlora ${value} mana`,
        };
      }

      return {
        winEffect: 'Värden avgör',
        loseEffect: 'Värden avgör',
      };
    } catch (error) {
      console.error('Error determining challenge effects:', error);
      return {
        winEffect: 'Se korttexten',
        loseEffect: 'Se korttexten'
      };
    }
  };

  // Helper to get human-readable description of an effect
  const getEffectDescription = (effect: { type: string; value: number } | null) => {
    if (!effect) return 'Ingen effekt';

    try {
      switch (effect.type) {
        case 'mana':
          return `${effect.value > 0 ? '+' : ''}${effect.value} Mana`;
        case 'manaIntake':
          return `${effect.value > 0 ? '+' : ''}${effect.value} i berusning`;
        case 'manaBurn':
          return `${effect.value > 0 ? '-' : ''}${effect.value} Mana`;
        case 'manaStealer':
          return `Stjäl ${effect.value} mana`;
        case 'resetIntake':
        case 'resetManaIntake':
          return 'Nykter';
        case 'manaIntakeMultiplier':
        case 'manaIntakeMultiply':
          return `Berusning ×${effect.value}`;
        case 'fellan_won':
          return 'Full mana';
        case 'fellan_lost':
          return 'Förlora all mana';
        case 'heal':
          return `${effect.value > 0 ? '+' : ''}${effect.value} Mana`;
        case 'damage':
          return `${effect.value > 0 ? '-' : ''}${effect.value} Mana`;
        case 'manaRefill':
          return `${effect.value > 0 ? '+' : ''}${effect.value} Mana`;
        case 'canCupSip':
          return `−${effect.value} klunkar`;
        case 'canCupWater':
          return `+${effect.value} vatten`;
        case 'canCupDeflect':
          return `+${effect.value} vatten`;
        case 'canCupTopUp':
          return `Fyll på ${effect.value} klunkar`;
        case 'null':
          return 'Ingen direkt effekt';
        default:
          return `${effect.type}: ${effect.value}`;
      }
    } catch (err) {
      console.error('Error parsing effect description:', err, effect);
      return 'Se korttexten';
    }
  };

  const handleConfirm = () => {
    if (!winnerId || !loserId) {
      setError('Välj vinnare och förlorare.');
      return;
    }

    if (winnerId === loserId) {
      setError('Välj två olika spelare.');
      return;
    }

    try {
      onConfirm(winnerId, loserId);
    } catch (error) {
      console.error('Error confirming challenge:', error);
      setError('Kunde inte avgöra utmaningen. Försök igen.');
    }
  };

  const canConfirm = winnerId && loserId && winnerId !== loserId;
  const effects = getChallengeEffects();
  if (card.challengeOutcomeRule === 'owner-safe' && loserId === currentPlayerId) {
    effects.loseEffect = 'Ingen extra kostnad';
  }

  const group = card.name === 'Flamingon' || card.name.startsWith('Kategori');
  const tongue = card.name === 'Tungvrickaren' && eligiblePlayers.length === 2;
  const chooseLoser = (id: string) => {
    setLoserId(id);
    setWinnerId(eligiblePlayers.find(p => p.id !== id)?.id ?? '');
  };

  return <ArenaDialog title={card.name} eyebrow={'Avgör duellen · ' + currentPlayerName} onDismiss={onCancel}>
    <p className="text-sm text-white/80">{card.description}</p>
    {tongue ? <>
      <p>Lyckades {eligiblePlayers[1].name}?</p>
      <div className="grid grid-cols-2 gap-2">
        {eligiblePlayers.map((p, index) => <button key={p.id} className="choice"
          aria-pressed={loserId === p.id} onClick={() => chooseLoser(p.id)}>
          {index === 0 ? 'Godkänd' : 'Underkänd'}
        </button>)}
      </div>
    </> : group ? <>
      <p>{card.name === 'Flamingon' ? 'Vem satte ner foten först?' : 'Vem missade kategorin?'}</p>
      <div className="grid grid-cols-2 gap-2">
        {eligiblePlayers.map(p => <button key={p.id} className="choice truncate"
          aria-pressed={loserId === p.id} onClick={() => chooseLoser(p.id)}>{p.name}</button>)}
      </div>
    </> : <>
      <label>Vinnare
        <select value={winnerId} aria-label="Vinnare" onChange={e => {
          setWinnerId(e.target.value);
          if (eligiblePlayers.length === 2) setLoserId(eligiblePlayers.find(p => p.id !== e.target.value)?.id ?? '');
          else if (loserId === e.target.value) setLoserId('');
        }}>
          <option value="">Välj vinnare…</option>
          {eligiblePlayers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      {eligiblePlayers.length > 2 && <label>Förlorare
        <select value={loserId} aria-label="Förlorare" onChange={e => setLoserId(e.target.value)}>
          <option value="">Välj förlorare…</option>
          {eligiblePlayers.filter(p => p.id !== winnerId).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>}
      {canConfirm && <div className="deal-in grid gap-2 text-sm text-white/80">
        <p>{eligiblePlayers.find(p => p.id === winnerId)?.name} · {effects.winEffect}</p>
        <p>{eligiblePlayers.find(p => p.id === loserId)?.name} · {effects.loseEffect}</p>
      </div>}
    </>}
    {error && <p role="alert">{error}</p>}
    <Button onClick={handleConfirm} disabled={!canConfirm}>Bekräfta resultat</Button>
  </ArenaDialog>;
}
