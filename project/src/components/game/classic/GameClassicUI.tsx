import { TurnStatus } from '../../ui/TurnStatus';
import { TableMark } from '../../ui/TableMark';
import { Card, Party, Player } from '../../../types/game';
import { PlayerStats } from './PlayerStats';
import { ModernCardHand } from '../modern/ModernCardHand';
import { GameControls } from './GameControls';
import { ActionLog } from './ActionLog';
import { ChallengeModal } from './ChallengeModal';
import { GAME_CONFIG } from '../../../config/gameConfig';
import { isChallengeCard } from '../../../utils/challengeCard';

interface GameClassicUIProps {
  party: Party;
  currentPlayer: Player;
  isCurrentTurn: boolean;
  onPlayCard: (card: Card) => Promise<void>;
  onTargetSelect: (targetId: string) => Promise<void>;
  onChallengeResolve: (winnerId: string, loserId: string) => Promise<void>;
  onDrink: () => Promise<void>;
  selectedCard: Card | null;
  setSelectedCard: (card: Card | null) => void;
}

export function GameClassicUI({
  party, currentPlayer, isCurrentTurn, onPlayCard, onTargetSelect, onChallengeResolve,
  onDrink, selectedCard, setSelectedCard,
}: GameClassicUIProps) {
  const turn = party.players.find(p => p.id === party.currentTurn);
  const round = 1 + Math.floor((party.turnsPlayed ?? 0) / party.players.length);
  const targeting = selectedCard?.requiresTarget && !isChallengeCard(selectedCard);
  const manaLimit = party.settings?.maxMana ?? GAME_CONFIG.MAX_MANA;
  return (
    <main className="classic-board mx-auto grid w-full max-w-2xl gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="eyebrow mb-1">
            Runda {round} / {party.settings?.classicRounds ?? GAME_CONFIG.CLASSIC_ROUNDS}
          </p>
          <TurnStatus active={isCurrentTurn} label={isCurrentTurn ? 'Din tur' : turn?.name + ' spelar'} />
        </div>
        <GameControls onDrink={onDrink} disabled={!isCurrentTurn || currentPlayer.mana >= manaLimit}
          manaDrinkAmount={party.settings?.manaDrinkAmount ?? GAME_CONFIG.MANA_DRINK_AMOUNT} />
      </div>
      {targeting && <button className="arena-primary sticky top-0 z-10" onClick={() => setSelectedCard(null)}>
        Välj mål för {selectedCard.name} · Avbryt
      </button>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {party.players.map(player => <PlayerStats key={player.id} player={player}
          isCurrentPlayer={player.id === currentPlayer.id}
          isCurrentTurn={party.currentTurn === player.id}
          isTargetable={Boolean(targeting && player.id !== currentPlayer.id)}
          onSelect={() => onTargetSelect(player.id)} />)}
      </div>
      {party.lastAction ? <ActionLog lastAction={party.lastAction} players={party.players} /> : <TableMark/>}
      {!selectedCard && <ModernCardHand cards={currentPlayer.cards} gameMode="classic" cardReason={() => ''}
        onPlayCard={card => { onPlayCard(card); if (card.requiresTarget) window.scrollTo(0, 0); }}
        disabled={!isCurrentTurn} currentMana={currentPlayer.mana} selectedCard={null} />}
      {selectedCard && isChallengeCard(selectedCard) && <ChallengeModal
        card={selectedCard} players={party.players} currentPlayerId={currentPlayer.id}
        onConfirm={onChallengeResolve} onCancel={() => setSelectedCard(null)} />}
    </main>
  );
}
