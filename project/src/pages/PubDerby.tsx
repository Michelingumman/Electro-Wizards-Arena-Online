import { useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableMark } from '../components/ui/TableMark';
import { ArrowLeft, ArrowRight, Check, Hand, RefreshCw, Undo2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const teams = ['Rävarna', 'Hajarna', 'Ugglorna', 'Getingarna', 'Vargarna', 'Björnarna'];
const colors = ['#ffc477', '#66dcff', '#d2b0ff', '#fff076', '#8af6c7', '#ff96aa'];
const prompts = [
  'har sagt ”jag är på väg” medan de fortfarande satt i soffan?',
  'skulle låta laget välja deras frisyr för 5 000 kronor?',
  'har missat sin hållplats för att de somnat?',
  'kan sjunga hela första versen av en låt av ABBA?',
  'skulle ställa upp i ett dejtingprogram om en kompis också var med?',
  'har vinkat tillbaka till någon som vinkade till personen bakom?',
  'skulle hellre ge upp kaffe än musik i en månad?',
  'har ätit kall pizza till frukost den senaste månaden?',
  'skulle byta mobil med personen till vänster i en timme?',
  'har spelat luftgitarr framför en spegel?',
  'har gått in i en glasdörr?',
  'skulle kunna namnge alla i rummet med efternamn?',
  'skulle boka en resa i morgon utan att veta destinationen?',
  'har råkat skicka en skärmdump till personen den handlade om?',
  'skulle välja en privat kock framför en egen chaufför?',
  'har en oläst notis som är över en vecka gammal?',
  'skulle ta mikrofonen först på en karaokekväll?',
  'har låtsats förstå reglerna till ett spel och chansat?',
  'har köpt en konsertbiljett utan att kunna en enda låt?',
  'skulle välja att kunna prata med djur framför att kunna flyga?',
];
const rounds = 5;
const sessionKey = 'pubderbyt-v1';

type Match = {
  count: number;
  deck: string[];
  awards: number[][];
  selected: number[];
  reveal: boolean;
};

function start(count: number): Match {
  const deck = [...prompts];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return { count, deck, awards: [], selected: [], reveal: false };
}

function resume(): Match | null {
  try { return JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null'); }
  catch { return null; }
}

export default function PubDerby() {
  const [match, setMatch] = useState<Match | null>(resume);
  const [confirmReset, setConfirmReset] = useState(false);
  const [count, setCount] = useState(match?.count ?? 3);
  useEffect(() => {
    if (match) sessionStorage.setItem(sessionKey, JSON.stringify(match));
    else sessionStorage.removeItem(sessionKey);
  }, [match]);
  const round = match?.awards.length ?? 0;
  const finished = round === rounds;
  const lineup = teams.slice(0, count).map((name, id) => ({
    name, id, score: match?.awards.filter(winners => winners.includes(id)).length ?? 0,
  }));
  const leaders = lineup.filter(team => team.score === Math.max(...lineup.map(t => t.score)));
  const canAward = match?.reveal && !finished;
  const selectTeam = (id: number) => {
    if (!match || !canAward) return;
    const selected = match.selected.includes(id) ? match.selected.filter(t => t !== id) : [...match.selected, id];
    setMatch({ ...match, selected });
  };

  return <main data-mode="derby" className="arena-night px-5 py-5">
    <section className="deal-in grid w-full max-w-md gap-5">
      <header className="flex items-center justify-between border-b border-white/15 pb-2 text-sm text-white/75">
        <Link className="flex min-h-11 items-center gap-1" to="/"><ArrowLeft size={17}/> Arenan</Link>
        <span>6–30 spelare · En mobil</span>
      </header>
      <div className="text-center">
        {(!match || finished) && <TableMark mode="derby"/>}
        <h1 className={match && !finished ? 'eyebrow' : 'display-text mt-4 text-4xl'}>Pubderbyt</h1>
      </div>
      {confirmReset ? <>
        <p className="text-center">Avsluta derbyt och rensa poängen?</p>
        <Button onClick={() => setConfirmReset(false)}>Fortsätt spela</Button>
        <button className="min-h-11 text-sm text-rose-200" onClick={() => { setMatch(null); setConfirmReset(false); }}>Avsluta derbyt</button>
      </> : !match ? <>
        <ol className="derby-rules">
          <li>Gissa hur många i gänget som svarar ja.</li>
          <li>Alla lag säger sin siffra på tre. Rösta sedan med handuppräckning.</li>
          <li>Alla lag som är närmast får en poäng. Flest poäng efter fem frågor vinner.</li>
        </ol>
        <fieldset>
          <legend className="mb-2 font-bold">Antal lag</legend>
          <div className="grid grid-cols-5 gap-2">
            {teams.slice(1).map((_, i) => <button key={i} aria-pressed={count === i + 2}
              onClick={() => setCount(i + 2)}
              className="choice">{i + 2}</button>)}
          </div>
        </fieldset>
        <p className="text-sm text-[var(--mode)]">Lag · {lineup.map(t => t.name).join(', ')}.</p>
        <Button onClick={() => setMatch(start(count))}>Starta derbyt <ArrowRight size={19}/></Button>
      </> : <>
        <div className="grid gap-4 text-center" aria-live="polite">
          {!finished && <div className="derby-progress" aria-hidden>{Array.from({ length: rounds }, (_, i) =>
            <span key={i} data-completed={round >= i}/>)}</div>}
          <span className="eyebrow">{finished ? 'Slutresultat' : 'Fråga ' + (round + 1) + ' av ' + rounds}</span>
          <h2 key={match.deck[round]} className="display-text deal-in text-[clamp(26px,7vw,34px)] text-balance">{finished
            ? leaders.length === 1 ? leaders[0].name + ' vann!' : 'Delad seger! ' + leaders.map(t => t.name).join(', ')
            : 'Hur många här ' + match.deck[round]}</h2>
          {!finished && <p className="text-sm text-white/80">{canAward
            ? 'Räkna händerna. Markera närmaste lag.'
            : 'Säg era gissningar på tre.'}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {lineup.map(({ id, name, score }) => {
            const picked = match.selected.includes(id);
            return <button key={name} onClick={() => selectTeam(id)} disabled={!canAward} aria-pressed={picked}
              className="choice flex items-center justify-between gap-1 !px-2.5">
              <span className="flex min-w-0 items-center gap-1.5"><i className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colors[id] }}/><span className="truncate">{name}</span></span>
              {picked ? <Check className="score-change shrink-0" size={18} aria-label="Valt lag"/> : <span key={score} className="score-change shrink-0 text-[var(--mode)]">{score} p</span>}
            </button>;
          })}
        </div>
        {finished ? <>
          <Button onClick={() => setMatch(start(count))}>Revansch <RefreshCw size={17}/></Button>
          <button className="min-h-11 text-sm" onClick={() => setMatch(null)}>Byt lag</button>
        </> : canAward ? <Button disabled={!match.selected.length}
          onClick={() => setMatch({ ...match, awards: [...match.awards, match.selected], reveal: false, selected: [] })}>
          {round === rounds - 1 ? 'Visa resultat' : 'Ge poäng och fortsätt'} <ArrowRight size={18}/>
        </Button> : <>
          <Button onClick={() => setMatch({ ...match, reveal: true })}>Upp med handen <Hand size={19}/></Button>
          <button className="flex min-h-11 items-center justify-center gap-2 text-sm text-white/75"
            onClick={() => {
              const deck = [...match.deck];
              deck.push(...deck.splice(round, 1));
              setMatch({ ...match, deck });
            }}><RefreshCw size={16}/> Byt fråga</button>
        </>}
        {round > 0 && !canAward && <button className="flex min-h-11 items-center justify-center gap-2 text-sm text-white/75"
          onClick={() => setMatch({ ...match, awards: match.awards.slice(0, -1), selected: match.awards[round - 1], reveal: true })}>
          <Undo2 size={16}/> Rätta senaste poängen
        </button>}
        {!finished && <button className="min-h-11 text-sm text-white/65" onClick={() => setConfirmReset(true)}>Börja om</button>}
      </>}
    </section>
  </main>;
}
