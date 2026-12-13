import { useState } from 'react';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Button } from '../../ui/Button';
import { RuleList, RuleSummary } from './RoomRules';
import { LogOut, BookOpen } from 'lucide-react';
import { Pixel } from '../../ui/Pixel';
import { getMode } from '../../../config/modes';
import { GameSettings as SettingsData, Party } from '../../../types/game';
import { GameSettings } from './GameSettings';

interface GameHeaderProps {
  party: Party;
  currentPlayer: { id: string };
  isLeader: boolean;
  onLeaveParty: () => void;
  onUpdateSettings: (settings: SettingsData) => Promise<void>;
}

export function GameHeader({ party, currentPlayer, isLeader, onLeaveParty, onUpdateSettings }: GameHeaderProps) {
  const [reading, setReading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { title, id } = getMode(party.gameMode);
  return (
    <header className="game-nav flex shrink-0 items-center gap-2 pl-4 pr-2 py-1.5">
      <Pixel name={id}/>
      <h1 className="flex-1 truncate font-bold">{title}</h1>
      {party.status === 'playing' && <>
        <button className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--mode)]"
          onClick={() => setReading(true)}><BookOpen size={16}/> Regler</button>
        {reading && <ArenaDialog title={title} eyebrow={'Rum ' + party.code} onDismiss={() => setReading(false)}>
          <strong><RuleSummary party={party}/></strong>
          <RuleList party={party}/>
        </ArenaDialog>}
      </>}
      {party.gameMode !== 'derby' && party.gameMode !== 'bar' && <GameSettings isLeader={isLeader} onSave={onUpdateSettings} />}
      <button className="arena-icon" aria-label="Lämna rummet"
        onClick={() => party.status === 'playing' ? setLeaving(true) : onLeaveParty()}><LogOut size={18}/></button>
      {leaving && <ArenaDialog title="Lämna matchen?" onDismiss={() => setLeaving(false)}>
        <p>{party.gameMode === 'bar' && party.seating?.teams.some(t => t.ids.length === 2 && t.ids.includes(currentPlayer.id))
          ? 'Din bar får bara en spelare kvar. Alla går tillbaka till lobbyn och resultatet försvinner.'
          : 'Din plats försvinner när du lämnar.'}</p>
        <Button onClick={() => setLeaving(false)}>Spela vidare</Button>
        <Button variant="secondary" onClick={onLeaveParty}>Lämna matchen</Button>
      </ArenaDialog>}
    </header>
  );
}
