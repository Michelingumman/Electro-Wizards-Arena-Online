import { useState } from 'react';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Button } from '../../ui/Button';
import { RuleList, RuleSummary } from './RoomRules';
import { BookOpen, LogOut, Settings, Vibrate, Volume2, VolumeX } from 'lucide-react';
import { Pixel } from '../../ui/Pixel';
import { getMode } from '../../../config/modes';
import { GameSettings as SettingsData, Party } from '../../../types/game';
import { GameSettings } from './GameSettings';
import { useGameFeedback } from '../../../hooks/useGameFeedback';

interface GameHeaderProps {
  party: Party;
  currentPlayer: { id: string };
  isLeader: boolean;
  onLeaveParty: () => void;
  onUpdateSettings: (settings: SettingsData) => Promise<void>;
}

export function GameHeader({
  party,
  currentPlayer,
  isLeader,
  onLeaveParty,
  onUpdateSettings,
}: GameHeaderProps) {
  const [dialog, show] = useState<'rules' | 'settings' | 'leave'>();
  const { title, id } = getMode(party.gameMode);
  const local = useGameFeedback(party, currentPlayer.id);
  const close = () => show(undefined);
  const playing = party.status === 'playing';
  const configure = isLeader && party.status === 'waiting' && id !== 'bar' && id !== 'derby';
  return (
    <header className="game-nav flex shrink-0 items-center gap-2 pl-4 pr-2 py-1.5">
      <Pixel name={id} />
      <h1 className="flex-1 truncate font-bold">{title}</h1>
      {playing && (
        <button
          className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--mode)]"
          onClick={() => show('rules')}
        >
          <BookOpen size={16} /> Regler
        </button>
      )}
      <button
        className="arena-icon game-gear"
        aria-label="Inställningar"
        aria-haspopup="dialog"
        aria-expanded={dialog === 'settings'}
        onClick={() => show('settings')}
      >
        <Settings size={20} />
      </button>
      {dialog === 'rules' && (
        <ArenaDialog title={title} eyebrow={'Rum ' + party.code} onDismiss={close}>
          <strong>
            <RuleSummary party={party} />
          </strong>
          <RuleList party={party} />
        </ArenaDialog>
      )}
      {dialog === 'settings' && (
        <ArenaDialog title="Inställningar" eyebrow={'Rum ' + party.code} onDismiss={close}>
          {(local.hasAudio || local.hasHaptics) && (
            <div className="device-settings">
              {local.hasAudio && (
                <button type="button" role="switch" aria-checked={local.sound} onClick={local.toggleSound}>
                  {local.sound ? <Volume2 size={19} /> : <VolumeX size={19} />} Ljud{' '}
                  <span aria-hidden="true" />
                </button>
              )}
              {local.hasHaptics && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={local.haptics}
                  onClick={local.toggleHaptics}
                >
                  <Vibrate size={19} /> Vibration <span aria-hidden="true" />
                </button>
              )}
              {local.failed && <p role="alert">Ljudet kunde inte starta. Tryck igen.</p>}
            </div>
          )}
          {configure && <GameSettings onSave={onUpdateSettings} close={close} party={party} />}
          <button
            type="button"
            className="room-leave"
            onClick={() => (playing ? show('leave') : onLeaveParty())}
          >
            <LogOut size={18} /> Lämna rummet
          </button>
        </ArenaDialog>
      )}
      {dialog === 'leave' && (
        <ArenaDialog title="Lämna matchen?" onDismiss={close}>
          <p>
            {party.gameMode === 'bar' &&
            party.seating?.teams.some((t) => t.ids.length === 2 && t.ids.includes(currentPlayer.id))
              ? 'Din bar får bara en spelare kvar. Alla går tillbaka till lobbyn och resultatet försvinner.'
              : 'Din plats försvinner när du lämnar.'}
          </p>
          <Button onClick={close}>Spela vidare</Button>
          <Button variant="secondary" onClick={onLeaveParty}>
            Lämna matchen
          </Button>
        </ArenaDialog>
      )}
    </header>
  );
}
