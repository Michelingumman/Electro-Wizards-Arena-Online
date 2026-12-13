import { useState, useRef, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Pixel } from '../components/ui/Pixel';
import type { Party } from '../types/game';
import { kind, target, type Bar } from './engine';
import { type SendAction } from './room';
import { type Power, cards } from './cards';
import { bank, difficulty, topics } from './bank';
import { who, howMany, challenges } from './social';

export default function Serve({ party, b, i, send }: { party: Party; b: Bar; i: number; send: SendAction }) {
  const [topic, setTopic] = useState<number>();
  const [choice, choose] = useState<number>();
  const [custom, setCustom] = useState('');
  const [writing, write] = useState(false);
  const [lines, setLines] = useState(['', '', '']);
  const [traps, setTraps] = useState<number[]>([]);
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
    k = kind(b),
    menu = t.menu.find((m) => m.topic === topic);
  const rival = party.seating!.teams[target(b, i)];
  const story = k === 'lie' && writing;
  const personal = k === 'who' || k === 'count';
  const allowed = story
    ? lines.every((v) => v.trim())
    : k === 'common' ||
      (choice !== undefined && (k !== 'active' || traps.length === 2)) ||
      (personal && writing && !!custom.trim());
  const pick = (v: number) => {
    choose(v);
    setCustom('');
    setTraps([]);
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
      card,
      solo,
      stories: story ? lines : undefined,
      traps,
    });
  return (
    <>
      {k === 'lie' && (
        <>
          <p>Skriv två sanningar och en lögn om er bar. Missar rivalen lögnen får ni 1 poäng extra.</p>
          <button className="bar-link" onClick={toggle}>
            {writing ? 'Ta en quizfråga i stället' : 'Skriv tre påståenden'}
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
          {!menu ? (
            <>
              <small>Välj kategori</small>
              <div className="bar-list">
                {t.menu.map((m) => (
                  <button key={m.topic} onClick={() => setTopic(m.topic)}>
                    {topics[m.topic]} <span>{difficulty[bank[m.items[0]].level]}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <button
                className="bar-link"
                onClick={() => {
                  setTopic(undefined);
                  choose(undefined);
                  setCustom('');
                }}
              >
                ‹ Byt kategori · {topics[menu.topic]}
              </button>
              <div className="bar-list">
                {menu.items.map((n) => (
                  <button key={n} aria-pressed={choice === n} onClick={() => pick(n)}>
                    {bank[n].text}
                  </button>
                ))}
              </div>
              {choice !== undefined && (
                <>
                  <p>
                    Facit · <b>{bank[choice].right}</b>
                  </p>
                  <label>
                    Egen bluff · +1 om den går hem
                    <input
                      maxLength={40}
                      className="bar-text"
                      value={custom}
                      placeholder="Valfritt, ett felaktigt svar"
                      onChange={(e) => setCustom(e.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          )}
        </>
      )}
      {personal && (
        <>
          <p>
            {k === 'who' ? 'Välj vem-fråga.' : 'Välj en ja- eller nej-fråga.'} Ni röstar först. Rivalen gissar
            resultatet.
          </p>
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
          <p>
            Deras kapten ska beskriva ett ord på 20 sekunder. Välj ord och två extra ord de måste undvika.
          </p>
          <div className="bar-list">
            {t.offers.map((n) => (
              <button key={n} onClick={() => pick(n)} aria-pressed={choice === n}>
                {challenges[n].word}
              </button>
            ))}
          </div>
          {choice !== undefined && (
            <>
              <small>Redan förbjudna · {challenges[choice].words.slice(0, 3).join(', ')}</small>
              <div className="bar-grid">
                {challenges[choice].words.map(
                  (word, j) =>
                    j >= 3 && (
                      <button
                        key={j}
                        aria-pressed={traps.includes(j)}
                        onClick={() =>
                          setTraps(traps.includes(j) ? traps.filter((n) => n !== j) : [...traps.slice(-1), j])
                        }
                      >
                        {word}
                      </button>
                    ),
                )}
              </div>
            </>
          )}
        </>
      )}
      {allowed && b.hand.length > 0 && (
        <div className="bar-hand" ref={hand}>
          <small>Välj ett kort · valfritt</small>
          {card && cards[card][1] === 'attack' && <small>Mot {rival.name}</small>}
          <div>
            {b.hand.map((c, index) => (
              <button
                key={c}
                aria-pressed={c === card}
                onClick={() => select(card === c ? undefined : c)}
                data-kind={cards[c][1]}
              >
                <Pixel name={(['flame', 'magic', 'shield'] as const)[index]} />
                {cards[c][0]}
              </button>
            ))}
          </div>
          {card && (
            <p>
              {cards[card][2]}{' '}
              {cards[card][1] === 'counter' && 'Vid attack · ' + t.shields + ' av 2 försvar kvar.'}
            </p>
          )}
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
          <Button
            disabled={card === 'solo' && !solo}
            onClick={() =>
              send({
                type: 'serve',
                choice,
                custom: custom.trim(),
                card: card && cards[card][1] !== 'counter' ? card : undefined,
                solo,
                stories: story ? lines : undefined,
                traps,
              })
            }
          >
            {card && cards[card][1] !== 'counter'
              ? 'Spela ' + cards[card][0]
              : k === 'common'
                ? 'Vi är redo'
                : 'Skicka frågan'}
          </Button>
        </div>
      )}
      {k === 'active' && (
        <Button disabled={!allowed} onClick={confirm}>
          Skicka utmaning
        </Button>
      )}
    </>
  );
}
