import { useState } from 'react';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Button } from '../../ui/Button';
import { Settings } from 'lucide-react';
import { GameSettings as SettingsData, isAfterskiMode } from '../../../types/game';
import { useGameStore } from '../../../store/gameStore';
import { defaults } from '../../../hooks/usePartyActions';

interface GameSettingsProps {
  onSave: (settings: SettingsData) => Promise<void>;
  isLeader: boolean;
}

export function GameSettings({ onSave, isLeader }: GameSettingsProps) {
  const { party } = useGameStore();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  if (!isLeader || !party || party.status !== 'waiting') return null;
  const settings = { ...defaults, ...party.settings };
  const cup = party.gameMode === 'can-cup';
  const afterski = isAfterskiMode(party.gameMode);
  const fields: [Exclude<keyof SettingsData, 'godMode'>, string, number, number, number?][] = cup ? [
    ['canCupSipsPerCan', 'Klunkar per burk', 1, 30],
    ['canCupCansToWin', 'Tomma burkar för förlust', 1, 20],
  ] : [
    afterski ? ['drunkTimeLimitSeconds', 'Tidsgräns i minuter', 1, 120] : ['classicRounds', 'Antal rundor', 1, 20],
    ['initialMana', 'Startmana', 1, 100],
    ['maxMana', 'Maxmana', 10, 100],
    ['manaDrinkAmount', 'Mana per dryck', 1, 100],
    ['drunkThreshold', 'Berusning (aktiv vid 80 %)', 1, 100],
    ['manaIntakeDecayRate', 'Återhämtning per minut', 0.1, 20, 0.1],
  ];

  const fieldInputs = fields.map(([field, label, min, max, step]) => (
    <label key={field} className="setting">{label}
      <input type="number" name={field} required min={min} max={max} step={step ?? 1}
        className="w-20"
        defaultValue={(settings[field] ?? 0) / (field === 'drunkTimeLimitSeconds' ? 60 : 1)} />
    </label>
  ));

  return <>
    <button aria-label="Inställningar" className="arena-icon" onClick={() => { setOpen(true); setError(''); }}>
      <Settings size={19} />
    </button>
    {open && <ArenaDialog title="Spelinställningar" onDismiss={() => setOpen(false)}>
      <form className="grid gap-3"
        onSubmit={async e => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const next = { ...settings };
          for (const [field] of fields) {
            next[field] = Number(values.get(field)) * (field === 'drunkTimeLimitSeconds' ? 60 : 1);
          }
          if (!cup && next.initialMana > next.maxMana) return setError('Startmana måste rymmas inom maxmana.');
          if (cup) next.godMode = values.has('godMode');
          try {
            await onSave(next);
            setOpen(false);
          } catch { setError('Kunde inte spara inställningarna.'); }
        }}>
        {cup ? fieldInputs : fieldInputs[0]}
        <details className="arena-rules">
          <summary>Fler inställningar <span aria-hidden>+</span></summary>
          <div className="grid gap-3 pb-3">
            {cup ? <label className="setting">Testläge med valfria kort
              <input type="checkbox" name="godMode" defaultChecked={settings.godMode}/>
            </label> : fieldInputs.slice(1)}
          </div>
        </details>
        {error && <p role="alert" className="text-rose-300">{error}</p>}
        <Button>Spara inställningar</Button>
      </form>
    </ArenaDialog>}
  </>;
}
