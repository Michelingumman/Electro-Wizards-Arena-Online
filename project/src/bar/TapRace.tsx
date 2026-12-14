import { useEffect, useRef, useState } from 'react';
import { Play, Square, Timer } from 'lucide-react';
import { Button } from '../components/ui/Button';
import type { Party } from '../types/game';
import { due, kind, token, type Bar } from './engine';
import { CHANT_MIN, LIMIT, seconds, raceTotals } from './race';
import { chants } from './social';
import type { SendAction } from './room';

type Attempt = { start: number; result?: number };
const time = () => performance.timeOrigin + performance.now();
const elapsed = (start: number) => Math.min(LIMIT, Math.max(1, Math.round((time() - start) / 10)));
function restore(key: string): Attempt | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

export function TapRace({
  party,
  b,
  i,
  me,
  send,
  now,
}: {
  party: Party;
  b: Bar;
  i: number;
  me: { id: string };
  send: SendAction;
  now: number;
}) {
  const pour = kind(b) === 'pour';
  const key = 'bar-run/' + token(b) + '/' + me.id;
  const [attempt, setAttempt] = useState<Attempt | null>(() => restore(key));
  const [clock, setClock] = useState(0);
  const own = b.teams[i].times![me.id];
  const result = own ?? attempt?.result;
  const left = Math.ceil((due(b, b.teams[i]) - now) / 1000);
  const pending = useRef(false);
  const save = (next: Attempt) => {
    setAttempt(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Memory-only game. */
    }
  };
  const submit = (value: number) => {
    pending.current = true;
    send({ type: 'time', value });
  };
  // The stopwatch never waits for a Firestore round trip. Only send the finish.
  const tap = () => {
    if (result !== undefined || left <= 0) return;
    if (!attempt) {
      save({ start: time() });
      return;
    }
    const value = elapsed(attempt.start);
    if (!pour && value < CHANT_MIN) return;
    save({ start: attempt.start, result: value });
    submit(value);
  };
  const start = attempt?.start;
  useEffect(() => {
    if (!start || result !== undefined) return;
    const id = setInterval(() => setClock(elapsed(start)), 32);
    return () => clearInterval(id);
  }, [start, result]);
  useEffect(() => {
    if (own === undefined) return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* No storage. */
    }
  }, [own, key]);
  useEffect(() => {
    if (start && clock >= LIMIT && !pending.current && result === undefined && left > 0) {
      save({ start, result: LIMIT });
      submit(LIMIT);
    }
  });
  const hidden = pour && clock >= b.pourTarget / 2 && result === undefined;
  const fill = Math.min((result ?? Math.min(clock, b.pourTarget / 2)) / b.pourTarget, 1);
  const action = pour ? (start ? 'Stäng kranen' : 'Öppna kranen') : start ? 'Stopp' : 'Start';
  const player = party.players.find((person) => person.id === me.id)?.name;
  return (
    <div className="bar-race">
      {pour ? (
        <>
          <h2>Pricka {seconds(b.pourTarget)}</h2>
          <p>Tryck för att börja och igen för att stoppa. Klockan försvinner halvvägs.</p>
        </>
      ) : (
        <>
          <p>{player} läser högt. En kompis tar tid. Fel ord? Börja om med klockan igång.</p>
          <h2 className="bar-chant">{b.chant ?? chants[0]}</h2>
        </>
      )}
      <button
        className="bar-tap"
        data-running={!pour && !!start && result === undefined}
        disabled={result !== undefined || left <= 0 || (!pour && !!start && clock < CHANT_MIN)}
        onClick={tap}
        aria-label={result === undefined ? action : 'Din tid ' + seconds(result)}
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault();
        }}
      >
        <span className="bar-stopwatch">{hidden ? '?,?? s' : seconds(result ?? clock)}</span>
        {pour ? (
          <span className="bar-pint" aria-hidden="true">
            <i style={{ height: fill * 100 + '%' }}>
              <em />
            </i>
          </span>
        ) : (
          <span className="bar-watch" aria-hidden="true">
            {result !== undefined ? (
              <Timer />
            ) : start ? (
              <Square fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
          </span>
        )}
        <strong>{result !== undefined ? (result === LIMIT ? 'Tiden ute' : 'I mål!') : action}</strong>
        <span>
          {pour
            ? hidden
              ? 'Gå på känsla!'
              : 'Mål · ' + seconds(b.pourTarget)
            : result !== undefined
              ? 'Din tid'
              : start
                ? 'Stoppa vid ”Skål!”'
                : 'Starta vid första ordet'}
        </span>
      </button>
      {own === undefined && result !== undefined && left > 0 && (
        <Button onClick={() => submit(result)}>Skicka tiden igen</Button>
      )}
      <div role="status" className="bar-race-progress">
        {b.teams.map((team, n) => {
          const squad = party.seating!.teams[n];
          const entries = Object.values(team.times!);
          const total = entries.reduce((a, t) => a + t, 0);
          return (
            <div key={n} className="bar-row">
              <span>{squad.name}</span>
              <b>
                {!pour && entries.length > 0 && seconds(total) + ' · '}
                {entries.length}/{squad.ids.length} klara
              </b>
            </div>
          );
        })}
      </div>
      <small>
        {pour ? 'Minst tidsfel vinner 4 klunkar' : 'Lägst lagtid vinner'} · {Math.max(0, left)} s kvar
      </small>
    </div>
  );
}

export function RaceResults({ party, b, i }: { party: Party; b: Bar; i: number }) {
  const pour = kind(b) === 'pour';
  const teams = party.seating!.teams;
  const ids = b.teams.map((t) => Object.keys(t.times!));
  const uneven = ids.some((t) => t.length !== ids[0].length);
  const unit = pour ? 'tidsfel' : 'lagtid';
  const won = b.teams[i].gain > 1;
  return (
    <>
      <h2>
        {won ? (pour ? 'Bäst på tappen!' : 'Snabbast i baren!') : b.teams[i].gain ? 'I mål!' : 'Tiden ute'} +
        {b.teams[i].gain} klunk{b.teams[i].gain === 1 ? '' : 'ar'}
      </h2>
      <div className="bar-result" data-right={won}>
        <small>{uneven ? 'Olika lagstorlek · snittet avgör' : 'Lägst ' + unit + ' vinner'}</small>
        {teams.map((team, n) => {
          const pub = b.teams[n];
          const stats = raceTotals(ids[n], pub.times!, pour ? b.pourTarget : undefined);
          return (
            <div key={n} className="bar-row">
              <span>
                {team.name} · +{pub.gain}
              </span>
              <b>
                {seconds(stats.total)} {uneven && ' · snitt ' + seconds(Math.round(stats.average))}
              </b>
            </div>
          );
        })}
      </div>
      <details>
        <summary>Alla tider {pour && 'och tidsfel'}</summary>
        {teams.map((team, n) => (
          <section key={n}>
            <h3>{team.name}</h3>
            {ids[n].map((id) => {
              const value = b.teams[n].times![id] ?? LIMIT;
              return (
                <p className="bar-row" key={id}>
                  <span>{party.players.find((p) => p.id === id)?.name ?? 'Lämnat'}</span>
                  <b>
                    {value === LIMIT ? 'Tiden ute · ' : ''}
                    {seconds(value)}
                    {pour && ' · ' + seconds(Math.abs(b.pourTarget - value)) + ' ifrån'}
                  </b>
                </p>
              );
            })}
          </section>
        ))}
      </details>
    </>
  );
}
