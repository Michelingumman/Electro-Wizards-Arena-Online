import { useState } from 'react';
import { Party, Player } from '../../types/game';
import { usePartyActions } from '../../hooks/usePartyActions';
import { prompts, questionId, quizRounds, type QuizMove } from '../../utils/quiz';
import { Button } from '../ui/Button';
import { TableMark } from '../ui/TableMark';
import { Check, Minus, Plus } from 'lucide-react';

interface Props {
  party: Party;
  me: Player;
  onRematch: () => Promise<void>;
}

export function QuizBoard({ party, me, onRematch }: Props) {
  const { playQuiz } = usePartyActions();
  const [yes, setYes] = useState<boolean>();
  const [guess, setGuess] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const q = party.quiz!;
  const voted = me.id in q.guesses;
  const count = Object.keys(q.guesses).length;
  const team = q.teams[me.id];
  const finished = party.status === 'finished';
  const question = 'Hur många här ' + prompts[q.deck[0]];
  const rows = [...new Set(party.players.map(p => q.teams[p.id] ?? p.id))].map(id => ({
    id, name: party.players.find(p => p.id === id)?.name ?? id, score: q.scores[id] ?? 0,
  })).sort((a,b) => b.score - a.score);
  const leaders = rows.filter(r => r.score === rows[0].score);
  async function send(move: QuizMove) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await playQuiz(party.id, questionId(q), move); }
    catch (e) { setError(e instanceof Error && !('code' in e) ? e.message : 'Kontrollera anslutningen och försök igen.'); }
    finally { setBusy(false); }
  }
  return <main className="quiz-board mx-auto grid w-full max-w-md gap-5 p-5 text-center">
    <div className="derby-progress" aria-hidden>{Array.from({ length: quizRounds }, (_, i) =>
      <span key={i} data-completed={q.round > i}/>)}</div>
    <div>
      <p className="eyebrow">{finished ? 'Slutresultat' : 'Fråga ' + q.round + ' av ' + quizRounds}
        {team && ' · ' + team}</p>
      {finished && <TableMark mode="derby"/>}
      <h2 className="display-text mt-3 text-balance break-words text-4xl">{finished ?
        leaders.length > 1 ? 'Delad seger!' : leaders[0].name + ' vann!' : question}</h2>
      {finished && <p className="mt-3 text-sm text-white/80">{question}</p>}
    </div>
    {q.result ? <>
      <p className="reveal-count score-change" role="status">{q.yes} av {count} svarade ja</p>
      <div className="text-left">
        <p className="mb-2 flex justify-between text-xs text-white/75"><span>{team ? 'Lag' : 'Spelare'}</span>{team ? 'Lagsnitt' : 'Gissning'} · Poäng</p>
        {rows.map(r => <div key={r.id} className="flex items-center gap-3 border-t border-white/15 py-2">
          <strong className="flex-1 truncate">{r.name}{r.id === me.id && ' (du)'}</strong>
          {q.result?.winners.includes(r.id) && <span className="score-change text-lime-300">+1</span>}
          <span>{q.result?.guesses[r.id]?.toLocaleString('sv-SE', { maximumFractionDigits: 2 }) ?? '–'}</span><b className="w-12 text-right text-[var(--mode)]">{r.score} p</b>
        </div>)}
      </div>
      {me.isLeader ? <Button disabled={busy} onClick={() => finished ? onRematch() : send({ type: 'next' })}>
        {finished ? 'Revansch' : 'Nästa fråga'}
      </Button> : <p>Väntar på värden…</p>}
    </> : <>
      {!voted ? <>
        <fieldset>
          <legend className="mb-2 w-full text-sm">Ditt svar</legend>
          <div className="grid grid-cols-2 gap-3">{[true,false].map(v =>
            <button key={String(v)} className="choice" aria-pressed={yes === v} onClick={() => setYes(v)}>{v ? 'Ja' : 'Nej'}</button>)}</div>
        </fieldset>
        <label className="grid gap-1 text-sm">Antal ja, inklusive dig
          <span className="flex items-center gap-3">
            <button type="button" className="arena-icon" aria-label="Minska" onClick={() => setGuess(Math.max(0,guess-1))}><Minus/></button>
            <input type="range" min="0" max={q.size} value={guess} onChange={e => setGuess(+e.target.value)}
              className="h-11 min-w-0 flex-1 accent-[var(--mode)]"/>
            <button type="button" className="arena-icon" aria-label="Öka" onClick={() => setGuess(Math.min(q.size,guess+1))}><Plus/></button>
          </span>
        </label>
        <Button disabled={busy || yes === undefined} onClick={() => send({type:'vote', yes: !!yes, guess})}>
          Lås gissning · {guess} av {q.size}
        </Button>
      </> : <p className="choice flex items-center justify-center gap-2"><Check size={18}/>Du gissade {q.guesses[me.id]} av {q.size}</p>}
      <p role="status" className="text-sm text-white/80">{count} av {q.size} har svarat</p>
      {me.isLeader && count === 0 && <button className="min-h-11" disabled={busy} onClick={()=>send({type:'skip'})}>Byt fråga</button>}
      {me.isLeader && count >= 2 && <button className="min-h-11" disabled={busy} onClick={()=>send({type:'show'})}>
        Visa resultat med {count} svar
      </button>}
    </>}
    {error && <p role="alert" className="text-rose-300">{error}</p>}
  </main>;
}
