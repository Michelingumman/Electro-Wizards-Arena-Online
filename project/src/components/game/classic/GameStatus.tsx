import { TableMark } from '../../ui/TableMark';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { Copy, Crown, ChevronDown, Play, RotateCcw, Trophy } from 'lucide-react';
import { getMode } from '../../../config/modes';
import { Party, Player } from '../../../types/game';
import { RuleList, RuleSummary } from './RoomRules';
import { afterskiStandings, classicStandings } from '../../../utils/matchRules';
import { invitePath } from '../../../utils/party';
import { CanCupEndScreen } from '../modern/CanCupEndScreen';

interface Props {
  party: Party;
  currentPlayer: Player;
  canStart: boolean;
  onStartGame: () => Promise<void>;
}

export function GameStatus({ party, currentPlayer, canStart, onStartGame }: Props) {
  const [copy, setCopy] = useState('Kopiera inbjudan');
  const [starting, setStarting] = useState(false);
  const finished = party.status === 'finished';
  const { id } = getMode(party.gameMode);
  const winner = party.players.find(player => player.id === party.winner);
  const players = !finished ? party.players : id === 'classic' ? classicStandings(party.players)
    : afterskiStandings(party.players);
  return <section key={party.status} className="deal-in mx-auto grid w-full max-w-md gap-5 p-5 text-center">
    {!finished ? <>
      <div className="room-invite">
        <TableMark mode={id}/>
        <h2 className="eyebrow">Rumskod</h2>
        <p data-testid="room-code" className="my-3 text-5xl font-semibold tabular-nums tracking-[.14em] pl-[.14em]">{party.code}</p>
        <button className="inline-flex min-h-11 items-center gap-2 text-sm text-[var(--mode)]" onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.origin + invitePath(party.code, party.inviteId));
            setCopy('Länk kopierad!');
          } catch { setCopy('Dela koden ' + party.code); }
        }}><Copy size={16}/>{copy}</button>
      </div>
      <details className="arena-rules text-left">
        <summary>
          <RuleSummary party={party}/>
          <span className="inline-flex items-center gap-1 text-[var(--mode)]">Regler <ChevronDown size={16}/></span>
        </summary>
        <div className="pb-4"><RuleList party={party}/></div>
      </details>
      {party.settings?.godMode && <strong className="text-amber-300">Testläge är på</strong>}
    </> : id === 'can-cup' ? <CanCupEndScreen party={party} currentPlayer={currentPlayer}/> :
      <div className="room-invite">
        <Trophy className="mx-auto mb-4 text-[var(--mode)]" size={32} strokeWidth={1.5} />
        <h2 className="display-text break-words text-4xl">{winner ? winner.name + ' vann!' : 'Oavgjort!'}</h2>
      </div>}
    {(!finished || id !== 'can-cup') && <div className="text-left">
      <h3 className="eyebrow mb-3">{finished ? 'Resultat' : 'I rummet · ' + players.length}</h3>
      <div className={!finished && players.length > 6 ? 'grid grid-cols-2 gap-x-4' : ''}>
      {players.map(p => <div key={p.id} className="deal-in flex min-w-0 items-center gap-2 border-t border-white/10 py-2.5 text-sm">
        {p.isLeader && <Crown size={16} className="text-[var(--mode)]" aria-label="Värd"/>}
        <span className="flex-1 truncate">{p.name}{p.id === currentPlayer.id && ' (du)'}</span>
        {finished && <b>{id === 'classic' ? (p.score ?? 0) + ' p' : (p.drunkSeconds ?? 0).toFixed(1) + ' s'}</b>}
      </div>)}
      </div>
    </div>}
    <div className="pb-2">
      {canStart ? <Button disabled={starting} onClick={async () => {
        setStarting(true);
        try { await onStartGame(); } finally { setStarting(false); }
      }}>{finished ? <><RotateCcw size={19}/> Revansch</> : <><Play size={19}/> Starta match</>}</Button> :
        <p className="rounded-xl bg-[var(--surface)] p-3 text-sm">{players.length < 2 ? 'Väntar på en spelare till…' : 'Väntar på värden…'}</p>}
    </div>
  </section>;
}
