import { Droplet, Shield, Wine } from 'lucide-react';
import { Player } from '../../../types/game';

interface PlayerStatsProps {
  player: Player;
  isCurrentPlayer: boolean;
  isCurrentTurn: boolean;
  isTargetable: boolean;
  onSelect?: () => void;
}

export function PlayerStats({ player, isCurrentPlayer, isCurrentTurn, isTargetable, onSelect }: PlayerStatsProps) {
  return <button type="button" data-seat-id={player.id} disabled={!isTargetable} onClick={onSelect}
    className="choice min-w-0 text-left" data-current={isCurrentTurn} data-target={isTargetable}>
    <span className="flex items-center justify-between gap-2">
      <strong className="truncate">{isCurrentPlayer && 'Du · '}{player.name}</strong>
      <b key={player.score} className="score-change shrink-0 text-[var(--mode)]">{player.score ?? 0} p</b>
    </span>
    <span className="mt-1 flex items-center gap-1 text-sky-200">
      <Droplet size={14} aria-label="Mana"/>{player.mana}
      <Wine size={14} aria-label="Berusning" className="ml-1 text-[var(--mode)]"/>
      <span className="text-[var(--mode)]">{player.manaIntake.toFixed(1)}</span>
      {player.effects?.some(e => e.stackId === 'manaShield') && <Shield size={14}/>}
    </span>
  </button>;
}
