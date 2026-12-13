import { useState, useRef, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Pixel } from '../components/ui/Pixel';
import type { Party } from '../types/game';
import { DESCRIBE_SECONDS, kind, target, type Bar } from './engine';
import { type SendAction } from './room';
import { type Power, cards } from './cards';
import { bank } from './bank';
import { who, howMany, challenges } from './social';

export default function Serve({ party, b, i, send }: { party: Party; b: Bar; i: number; send: SendAction }) {
  const [choice, choose] = useState<number>();
  const [custom, setCustom] = useState('');
  const [writing, write] = useState(false);
  const [lines, setLines] = useState(['', '', '']);
  const [card, select] = useState<Power>();
  const [solo, setSolo] = useState<string>();
  const hand = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!hand.current?.contains(e.target as Node)) select(undefined);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(undefined);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, []);
  const t = b.teams[i],
    k = kind(b);
  const rival = party.seating!.teams[target(b, i)];
  const story = k === 'lie' && writing;
  const personal = k === 'who' || k === 'count';
  const allowed = story
    ? lines.every((v) => v.trim())
    : k === 'common' || choice !== undefined || (personal && writing && !!custom.trim());
  const pick = (v: number) => {
    choose(v);
    setCustom('');
    write(false);
  };
  const toggle = () => {
    write(!writing);
    choose(undefined);
    setCustom('');
  };
  const confirm = () =>
    send({
      type: 'serve',
      choice,
      custom: custom.trim(),
      card: card && cards[card][1] !== 'counter' ? card : undefined,
      solo,
      stories: story ? lines : undefined,
    });
  return (
    <>
      {k === 'lie' && choice === undefined && (
        <>
          <p>Lura dem med en drinkfråga eller två sanningar och en lögn. +1 klunk om de går på lögnen.</p>
          <button className="bar-link" onClick={toggle}>
            {writing ? 'Visa förslag' : 'Skriv tre påståenden'}
          </button>
          {story &&
            lines.map((v, n) => (
              <label key={n}>
                {n < 2 ? 'Sanning ' + (n + 1) : 'Lögn'}
                <input
                  className="bar-text"
                  maxLength={80}
                  value={v}
                  onChange={(e) => setLines(lines.map((x, j) => (n === j ? e.target.value : x)))}
                />
              </label>
            ))}
        </>
      )}
      {t.menu.length > 0 && !story && (
        <>
          {k === 'quiz' && choice === undefined && <p>Välj en fråga att sätta dit dem med.</p>}
          {choice === undefined ? (
            <div className="bar-list">
              {t.menu.map((n) => (
                <button key={n} aria-pressed={choice === n} onClick={() => pick(n)}>
                  {bank[n].text}
                </button>
              ))}
            </div>
          ) : (
            <>
              <p>{bank[choice].text}</p>
              <div className="bar-row">
                <span>
                  Facit · <b>{bank[choice].right}</b>
                </span>
                <button
                  className="bar-link"
                  onClick={() => {
                    choose(undefined);
                    setCustom('');
                  }}
                >
                  Byt fråga
                </button>
              </div>
              <label>
                Lägg in ett bluffsvar · +1 klunk
                <input
                  maxLength={40}
                  className="bar-text"
                  value={custom}
                  placeholder="Hitta på ett falskt svar"
                  onChange={(e) => setCustom(e.target.value)}
                />
              </label>
            </>
          )}
        </>
      )}
      {personal && (
        <>
          <p>Välj en fråga om er. Ni röstar, rivalen gissar.</p>
          {!writing && (
            <div className="bar-list">
              {t.offers.map((n) => (
                <button key={n} aria-pressed={choice === n} onClick={() => pick(n)}>
                  {(k === 'who' ? who : howMany)[n]}
                </button>
              ))}
            </div>
          )}
          <button className="bar-link" onClick={toggle}>
            {writing ? 'Visa förslag' : 'Skriv en egen fråga'}
          </button>
          {writing && (
            <input
              autoFocus
              aria-label="Egen fråga"
              maxLength={100}
              className="bar-text"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder={k === 'who' ? 'Vem i vår bar…?' : 'Hur många i vår bar…?'}
            />
          )}
        </>
      )}
      {(writing || custom) && <p className="bar-note">Rumsdata kan läsas av andra. Skriv inget känsligt.</p>}
      {k === 'active' && (
        <>
          <p>Välj ordet deras kapten ska beskriva på {DESCRIBE_SECONDS} sekunder.</p>
          <div className="bar-list">
            {t.offers.map((n) => (
              <button key={n} onClick={() => pick(n)} aria-pressed={choice === n}>
                {challenges[n].word}
              </button>
            ))}
          </div>
        </>
      )}
      {allowed && b.hand.length > 0 && (
        <div className="bar-hand" ref={hand}>
          <small>Spela ett kort eller kör direkt</small>
          {card && cards[card][1] === 'attack' && <small>Mot {rival.name}</small>}
          <div>
            {b.hand.slice(0, 2).map((c, index) => (
              <button
                key={c}
                aria-pressed={c === card}
                onClick={() => select(card === c ? undefined : c)}
                data-kind={cards[c][1]}
              >
                <Pixel name={(['flame', 'magic'] as const)[index]} />
                {cards[c][0]}
              </button>
            ))}
          </div>
          {card && <p>{cards[card][2]}</p>}
          {card === 'solo' && (
            <select value={solo ?? ''} aria-label="Välj rival" onChange={(e) => setSolo(e.target.value)}>
              <option value="">Välj rival</option>
              {rival.ids.map((id) => (
                <option key={id} value={id}>
                  {party.players.find((p) => p.id === id)?.name}
                </option>
              ))}
            </select>
          )}
          <Button disabled={card === 'solo' && !solo} onClick={confirm}>
            {card && cards[card][1] !== 'counter'
              ? 'Spela ' + cards[card][0]
              : k === 'common'
                ? 'Vi är redo'
                : 'Skicka frågan'}
          </Button>
        </div>
      )}
      {!b.hand.length && (
        <Button disabled={!allowed} onClick={confirm}>
          {personal ? 'Starta omröstning' : 'Skicka utmaning'}
        </Button>
      )}
    </>
  );
}
