import { useState, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { WriteNote, MysteryVote, MysteryResult } from './Inbox';
import { allWritten, bonusNext } from './notes';
import { keepHistory, ritual } from './replay';
import { readVotes } from './ballots';
import { allVoted, raceComplete, REVEAL_MS, serving, VOTE_SECONDS } from './engine';
import { RaceResults, TapRace } from './TapRace';
import { TableToast } from './TableToast';
import { usePersonalTab } from './usePersonalTab';
import { barPrompt } from '../utils/gameSignals';
import { Copy, Check, PencilLine, Crown, Hourglass, ChevronRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ArenaDialog } from '../components/ui/ArenaDialog';
import { Pixel } from '../components/ui/Pixel';
import { RuleList } from '../components/game/classic/RoomRules';
import { inviteUrl } from '../utils/party';
import type { Party, Player } from '../types/game';
import { serverNow, syncBarClock } from '../lib/firebase';
import { colors, mascots, canPlay, type Squad } from './teams';
import { dispatch, version, type Action, type SendAction } from './room';
import { rounds, kind, final, answerer, voted, source, target, whoCanVote, due, type Bar } from './engine';
import { cards, isAttack } from './cards';
import Serve from './Serve';
import backdrop from './pub.png';
import './bar.css';

type Props = { party: Party; me: Player; send: SendAction; i: number };
type GameProps = Props & { b: Bar; now: number };
const who = (p: Party, id: string) => p.players.find((u) => u.id === id)?.name ?? 'Lämnat';
const sips = (n: number) => n + (Math.abs(n) === 1 ? ' klunk' : ' klunkar');
const tint = (team: Squad) => ({ '--team': colors[team.color] }) as CSSProperties;

function Tavern() {
  return (
    <div className="tavern">
      <img src={backdrop} alt="" />
      <i />
      <i />
      <i />
    </div>
  );
}
function Style({ team, save, close }: { team: Squad; save: SendAction; close: () => void }) {
  const [name, setName] = useState(team.name);
  const [color, setColor] = useState(team.color);
  const [icon, setIcon] = useState(team.icon);
  return (
    <ArenaDialog title="Er egen bar" onDismiss={close}>
      <label>
        Namn
        <input className="bar-text" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="bar-palette">
        {colors.map((c, k) => (
          <button
            key={c}
            aria-label={'Färg ' + (k + 1)}
            style={{ background: c }}
            aria-pressed={color === k}
            onClick={() => setColor(k)}
          >
            {color === k && <Check />}
          </button>
        ))}
      </div>
      <div className="bar-palette mascots">
        {mascots.map((m, k) => (
          <button
            key={m}
            aria-label={'Maskot ' + (k + 1)}
            aria-pressed={icon === k}
            onClick={() => setIcon(k)}
          >
            <Pixel name={m} />
          </button>
        ))}
      </div>
      <Button
        disabled={!name.trim()}
        onClick={() => {
          save({ type: 'style', name, icon, color });
          close();
        }}
      >
        Spara bar
      </Button>
    </ArenaDialog>
  );
}
function Lobby({ party: p, me, i, send }: Props) {
  const [edit, setEdit] = useState(false);
  const [copy, setCopy] = useState('Kopiera inbjudan');
  const s = p.seating!,
    host = me.id === p.leaderId;
  return (
    <>
      <Tavern />
      <div className="bar-invite">
        <div>
          <small>Rumskod</small>
          <strong data-testid="room-code">{p.code}</strong>
        </div>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(inviteUrl(location.origin, p.code, p.inviteId));
              setCopy('Kopierad!');
            } catch {
              setCopy('Dela kod ' + p.code);
            }
          }}
        >
          <Copy size={17} />
          {copy}
        </button>
      </div>
      <div className="bar-row">
        <h2>{p.players.length} av 30 inne</h2>
        {host ? (
          <label>
            <select
              aria-label="Antal barer"
              value={s.teams.length}
              onChange={(e) => send({ type: 'teams', count: +e.target.value })}
            >
              {[2, 3, 4, 5, 6].map((n) => (
                <option value={n} key={n}>
                  {n} lag
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span>{s.teams.length} lag</span>
        )}
      </div>
      {s.teams.map((team, j) => (
        <section key={j} className="bar-team" style={tint(team)} data-own={i === j}>
          <div className="bar-row">
            <Pixel name={mascots[team.icon]} />
            <h3>{team.name}</h3>
            {i === j ? (
              <button onClick={() => setEdit(true)}>
                <PencilLine size={15} />
                Ändra
              </button>
            ) : (
              <button aria-label={'Byt till ' + team.name} onClick={() => send({ type: 'join', team: j })}>
                Byt lag <ChevronRight size={16} />
              </button>
            )}
          </div>
          <p>
            {i === j && <b>Mitt lag · </b>}
            {team.ids.length
              ? team.ids.map((id) => who(p, id) + (id === me.id ? ' (du)' : '')).join(' · ')
              : 'Lediga platser'}
          </p>
        </section>
      ))}
      {edit && <Style team={s.teams[i]} save={send} close={() => setEdit(false)} />}
      <details>
        <summary>Så spelar ni · 8 rundor + bonus</summary>
        <RuleList party={p} />
      </details>
      <p className="bar-note">Rumsdata är offentligt läsbara. Använd smeknamn och skriv inget känsligt.</p>
      {host ? (
        <Button disabled={!canPlay(s)} onClick={() => send({ type: 'start' })}>
          {canPlay(s) ? 'Starta match' : 'Minst två i varje bar'}
        </Button>
      ) : (
        <Wait text="Värden startar matchen" />
      )}
    </>
  );
}

function Wait({ text }: { text: string }) {
  return (
    <p className="bar-wait" role="status">
      <Hourglass size={18} />
      {text}
    </p>
  );
}
function Scores({ party, b, i }: GameProps) {
  const teams = party.seating!.teams;
  const max = Math.max(20, ...b.teams.map((team) => team.score));
  return (
    <div className="bar-scores" aria-label="Lagställning">
      {teams.map((team, n) => {
        const t = b.teams[n];
        return (
          <div
            key={n}
            style={tint(team)}
            data-own={i === n}
            data-gain={(b.stage === 'result' || b.stage === 'unmask') && t.gain > 0}
          >
            <div className="bar-pint" aria-hidden>
              <i
                style={
                  {
                    height: Math.max(0, (100 * t.score) / max) + '%',
                    '--before': Math.max(0, ((t.score - t.gain) * 100) / max) + '%',
                  } as CSSProperties
                }
              />
            </div>
            <div>
              <small>{team.name}</small>
              <strong>{sips(t.score)}</strong>
            </div>
          </div>
        );
      })}
    </div>
  );
}
function Order({ party: p, b, i, send, me }: GameProps) {
  const t = b.teams[i],
    s = p.seating!,
    cap = t.captain === me.id;
  const dest = target(b, i);
  if (t.served)
    return (
      <>
        <h2>Baren är redo!</h2>
        <Wait text={b.teams.filter((x) => x.served).length + ' av ' + b.teams.length + ' barer klara'} />
      </>
    );
  if (!cap)
    return (
      <>
        <Tavern />
        <h2>{who(p, t.captain)} är kapten</h2>
        <p>
          {kind(b) === 'common'
            ? 'Alla får samma drinkgåta. Gissa själv, snacka sedan ihop er.'
            : serving(b)
              ? 'Snart röstar ni om ert eget lag. Rivalerna får gissa resultatet.'
              : kind(b) === 'active'
                ? 'Snart beskriver er kapten ett hemligt ord. Gissa på din mobil.'
                : 'Hjälp kaptenen välja vad ni ska skicka till ' + s.teams[dest].name + '.'}
        </p>
        <Wait text="Kaptenen gör valet på sin mobil" />
      </>
    );
  return (
    <>
      {kind(b) === 'common' ? (
        <>
          <Tavern />
          <h2>Alla får samma fråga</h2>
          <p>Gissa drinken på {VOTE_SECONDS} sekunder. Sedan snackar ni ihop er.</p>
        </>
      ) : (
        <h2>{serving(b) ? 'Fråga ditt lag' : 'Servera ' + s.teams[dest].name}</h2>
      )}
      <Serve b={b} i={i} party={p} send={send} />
    </>
  );
}
function Poll({ party: p, b, i, send, me }: GameProps) {
  const t = b.teams[i],
    ids = p.seating!.teams[i].ids;
  const poll =
    kind(b) === 'count'
      ? t.poll?.replace(
          /^Hur många i vår bar (\S+) (.*)\?$/,
          (_, verb, rest) => verb[0].toUpperCase() + verb.slice(1) + ' du ' + rest + '?',
        )
      : t.poll;
  return (
    <>
      <small>Rösta om er egen bar</small>
      <h2>{poll}</h2>
      {t.ballots.includes(me.id) ? (
        <Wait text={'Rösten är låst · ' + t.ballots.length + ' av ' + ids.length} />
      ) : (
        <>
          <p>Rivalerna får gissa ert resultat.</p>
          <div className="bar-grid">
            {(kind(b) === 'count' ? ['Ja', 'Nej'] : ids.map((id) => who(p, id))).map((option, value) => (
              <button key={value} onClick={() => send({ type: 'poll', value })}>
                {option}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
// Explain the effect from the receiving team's perspective.
function incoming(card: keyof typeof cards, p: Party, solo?: string) {
  switch (card) {
    case 'shot':
      return 'Ni får 20 sekunder att diskutera.';
    case 'mute':
      return 'Ingen i er bar får prata.';
    case 'solo':
      return who(p, solo ?? '') + ' svarar ensam.';
    case 'peek':
      return 'Rivalen ser era röster.';
    case 'fog':
      return 'Kaptenen kan inte se era röster.';
    case 'short':
      return 'Ni har 18 sekunder på er att rösta.';
    case 'tip':
      return 'Rivalen får 1 klunk om ni missar.';
    case 'crowd':
      return 'Era röster avgör direkt. Kaptenen kan inte ändra.';
    default:
      return cards[card][2];
  }
}
function ReactCard({ party: p, b, i, send, me }: GameProps) {
  const t = b.teams[i],
    from = source(b, i),
    card = b.teams[from].play;
  if (!card || !isAttack(card) || t.decision || !t.shields) return <Wait text="Barerna försvarar sig" />;
  const counter = b.hand[2];
  return (
    <>
      <div className="bar-duel" aria-hidden>
        <Pixel name={mascots[p.seating!.teams[from].icon]} />
        <Pixel name="flame" />
        <Pixel name={mascots[p.seating!.teams[i].icon]} />
      </div>
      <small>{p.seating!.teams[from].name} spelar</small>
      <h2>{cards[card][0]}</h2>
      <p>{incoming(card, p, t.solo)}</p>
      {t.captain === me.id ? (
        <>
          <p>
            {cards[counter][2]} Ni har {t.shields} av 2 försvar kvar.
          </p>
          <Button onClick={() => send({ type: 'counter', use: true })}>Spela {cards[counter][0]}</Button>
          <Button variant="secondary" onClick={() => send({ type: 'counter', use: false })}>
            Spara försvaret
          </Button>
        </>
      ) : (
        <Wait text="Kaptenen väljer försvar" />
      )}
    </>
  );
}
function Answer({ party: p, b, i, me, send, now }: GameProps) {
  const t = b.teams[i],
    q = t.question!,
    own = me.id,
    team = p.seating!.teams[i];
  const vote = b.stage === 'guess',
    active = kind(b) === 'active',
    cap = t.captain === own;
  const [choice, setChoice] = useState<number>();
  const eligible = whoCanVote(b, t, own);
  const ready = vote ? voted(t, own) : t.locked !== undefined;
  const canAct = !ready && now < due(b, t) && (vote ? eligible : cap);
  const selected = vote ? t.votes[own] : (t.locked ?? choice ?? t.votes[own]);
  const rival = b.teams[target(b, i)];
  const peek =
    t.play === 'peek' && !rival.counter
      ? rival
      : t.counter === 'mirror' && b.teams[source(b, i)].play === 'peek'
        ? b.teams[source(b, i)]
        : null;
  const count = Object.keys(t.votes).length;
  if (active && cap)
    return (
      <>
        <small>Bara du ser ordet · Beskriv högt</small>
        <h2 className="bar-word">{q.options[q.correct[0]]}</h2>
        <p>{b.style}</p>
        <div className="bar-bans">
          {q.ban?.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <Wait text={count + ' har gissat'} />
      </>
    );
  if (!eligible)
    return (
      <>
        <h2>{who(p, answerer(t))} svarar solo</h2>
        <p>Håll svaret för dig själv.</p>
      </>
    );
  return (
    <>
      {rival.counter && isAttack(t.play) && (
        <small>
          {p.seating!.teams[target(b, i)].name} {rival.counter === 'mirror' ? 'vände' : 'stoppade'} ert
          sabotage
        </small>
      )}
      {t.attacks.map((card, index) => (
        <div key={index} className="bar-effect">
          {cards[card][0]} · {incoming(card, p, t.solo)}
        </div>
      ))}
      {t.play && !isAttack(t.play) && (
        <p className="bar-note">
          {cards[t.play][0]} · {cards[t.play][2]}
        </p>
      )}
      <small>
        {active
          ? 'Lyssna på ' + who(p, t.captain)
          : serving(b)
            ? 'Gissa vad ' + p.seating!.teams[source(b, i)].name + ' svarade · flest röster avgör'
            : vote
              ? 'Gissa själv'
              : cap
                ? 'Snacka ihop er · du låser'
                : 'Snacka ihop er · ' + who(p, t.captain) + ' låser'}
      </small>
      <h2>{serving(b) ? q.text.replace('i vår bar', 'i deras bar') : q.text}</h2>
      <div className={'bar-answers' + (q.options.length > 5 ? ' bar-many' : '')}>
        {q.options.map((o, v) => {
          const n = Object.values(t.votes).filter((x) => x === v).length;
          return (
            <button
              key={v}
              disabled={!canAct || q.excluded?.includes(v)}
              aria-pressed={selected === v}
              onClick={() => (vote ? send({ type: 'vote', value: v }) : setChoice(v))}
            >
              <i>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[v]}</i>
              <span>{q.excluded?.includes(v) ? 'Struken' : o}</span>
              {!vote && !t.attacks.includes('fog') && (
                <small>
                  {n} {n === 1 ? 'röst' : 'röster'}
                </small>
              )}
              {selected === v && <Check size={18} />}
            </button>
          );
        })}
      </div>
      {vote ? (
        <p role="status">
          {ready ? 'Ditt svar är låst · ' : ''}
          {count} av {team.ids.filter((id) => whoCanVote(b, t, id)).length} svar
        </p>
      ) : canAct ? (
        <Button
          disabled={selected === undefined}
          onClick={() => selected !== undefined && send({ type: 'lock', value: selected })}
        >
          Lås lagets svar
        </Button>
      ) : (
        <Wait
          text={
            ready
              ? 'Svaret är låst'
              : now >= due(b, t)
                ? 'Tiden ute · väntar på övriga barer'
                : 'Väntar på kaptenen'
          }
        />
      )}
      {peek && (
        <div className="bar-list">
          <b>Tjuvkik</b>
          {Object.entries(peek.votes).map(([id, k]) => (
            <p key={id}>
              {who(p, id)} · {peek.question?.options[k]}
            </p>
          ))}
        </div>
      )}
    </>
  );
}

function winningNames(p: Party, b: Bar) {
  const best = Math.max(...b.teams.map((t) => t.score));
  return p.seating!.teams.filter((_, idx) => b.teams[idx].score === best).map((t) => t.name);
}
function Receipt({ party: p, b, send, me, confirmed }: GameProps & { confirmed: number }) {
  const host = p.leaderId === me.id,
    teams = p.seating!.teams;
  const winners = winningNames(p, b);
  const awards = [
    ['Bäst i baren', 'hits'],
    ['Kvällens chansning', 'misses'],
    ['Största förrädaren', 'attacks'],
    ['Kvällens bartender', 'served'],
    ['Bästa bluffaren', 'tricks'],
    ['Lagets sänke', 'errors'],
  ] as const;
  return (
    <>
      <Tavern />
      <h2>
        {winners.join(' & ')} {winners.length > 1 ? 'delar segern' : 'vinner'}!
      </h2>
      <div className="bar-receipt">
        <strong>Kvällens nota</strong>
        {teams.map((team, i) => (
          <div className="bar-row" key={i}>
            <b>{team.name}</b>
            <b>{sips(b.teams[i].score)}</b>
          </div>
        ))}
        <hr />
        <div className="bar-row" data-testid="personal-tab">
          <span>Du har bekräftat</span>
          <b>{sips(confirmed)}</b>
        </div>
        <hr />
        {awards.map(([name, field]) => {
          const top = Math.max(...p.players.map((u) => b.stats[u.id][field]));
          if (!top) return null;
          const names = p.players.filter((u) => b.stats[u.id][field] === top);
          if (names.length > p.players.length / 2) return null;
          return (
            <p key={name}>
              {name} · {top}
              <b>{names.map((u) => u.name).join(', ')}</b>
            </p>
          );
        })}
      </div>
      <details>
        <summary>Klunkar per runda</summary>
        {b.log.map((row, index) => (
          <p key={index}>
            {row.title} · {row.points.join(' / ')}
          </p>
        ))}
      </details>
      {host ? (
        <>
          <Button onClick={() => send({ type: 'start' })}>Spela igen</Button>
          <Button variant="secondary" onClick={() => send({ type: 'lobby' })}>
            Byt lag
          </Button>
        </>
      ) : (
        <Wait text="Värden kan starta en ny match" />
      )}
    </>
  );
}
function QuestionResult({ party: p, b, i }: GameProps) {
  const t = b.teams[i],
    q = t.question!,
    right = q.correct.includes(t.locked!);
  const rival = target(b, i);
  const theirGuess = b.teams[rival];
  const ourPoll = serving(b) && theirGuess.question;
  return (
    <>
      {!final(b) && (
        <>
          {right ? (
            <div className="bar-cheers" aria-hidden="true">
              <Pixel name="can-cup" />
              <Pixel name="magic" />
              <Pixel name="can-cup" />
            </div>
          ) : (
            <Pixel name="flame" className="big-sprite" />
          )}
          <h2>
            {right ? 'Rätt!' : t.locked === -1 ? 'Tiden ute' : 'Aj då!'} {t.gain >= 0 ? '+' : ''}
            {sips(t.gain)}
          </h2>
        </>
      )}
      <div className="bar-result" data-right={right}>
        <small>{ourPoll ? q.text.replace('i vår bar', 'i deras bar') : q.text}</small>
        <h3>{q.correct.map((k) => q.options[k]).join(' / ')}</h3>
        {!right && <p>Ert svar · {q.options[t.locked!] ?? 'Inget svar'}</p>}
        {q.bluff !== undefined && <p>Bluffen · {q.options[q.bluff]}</p>}
        {ourPoll && (
          <div className="bar-own-poll">
            <small>{ourPoll.text}</small>
            <h3>{ourPoll.correct.map((n) => ourPoll.options[n]).join(' / ')}</h3>
            <p>
              {p.seating!.teams[rival].name} gissade {ourPoll.options[theirGuess.locked!] ?? 'inte'}
            </p>
          </div>
        )}
        {b.teams.map((pub, k) => (
          <p key={k}>
            {p.seating!.teams[k].name} · {pub.gain >= 0 ? '+' : ''}
            {sips(pub.gain)}
            {pub.trap && <small className="block">Lyckad bluff +1 klunk</small>}
            {pub.bonus?.map(({ card, points }, n) => (
              <small key={n} className="block">
                {cards[card][0]} {points > 0 ? '+' : ''}
                {sips(points)}
              </small>
            ))}
          </p>
        ))}
      </div>
      <details>
        <summary>Vem svarade vad?</summary>
        {b.teams.map((pub, n) => (
          <section key={n}>
            <h3>{p.seating!.teams[n].name}</h3>
            <p>{pub.question!.text}</p>
            {Object.entries(pub.votes).map(([id, k]) => (
              <p key={id}>
                {who(p, id)} · {pub.question!.options[k]} {pub.question!.correct.includes(k) ? '✓' : '×'}
              </p>
            ))}
          </section>
        ))}
      </details>
    </>
  );
}
function Reveal(props: GameProps) {
  const { b, party, me, send, now, i } = props;
  const tab = usePersonalTab(b, me.id);
  const revealed = b.stage === 'unmask';
  const toast = revealed
    ? null
    : final(b)
      ? ritual('win', b.rituals.win, winningNames(party, b).join(' och '))
      : kind(b) === 'active'
        ? ritual('team', b.rituals.team, who(party, b.teams[i].captain))
        : kind(b) === 'chant'
          ? ritual('host', b.rituals.host, who(party, party.leaderId))
          : null;
  const delay = Math.max(0, Math.ceil((b.since + REVEAL_MS - now) / 1000));
  return (
    <>
      {revealed ? (
        <MysteryResult {...props} />
      ) : b.teams[i].times ? (
        <RaceResults {...props} />
      ) : (
        <QuestionResult {...props} />
      )}
      {toast && <TableToast {...toast} tab={tab} />}
      {final(b) ? (
        <Receipt {...props} confirmed={tab.total} />
      ) : (
        <>
          <small>Härnäst · {bonusNext(b) ? 'Bonus · Vem skrev?' : rounds[b.round + 1].title}</small>
          {me.id === party.leaderId || now - b.since > 45000 ? (
            <Button disabled={delay > 0} onClick={() => send({ type: 'next' })} aria-label="Nästa runda">
              {delay > 0 && !toast ? 'Nästa runda om ' + delay + ' s' : 'Nästa runda'}{' '}
              <ChevronRight size={20} />
            </Button>
          ) : (
            <Wait text="Värden går vidare" />
          )}
        </>
      )}
    </>
  );
}

const screens = {
  write: WriteNote,
  mystery: MysteryVote,
  unmask: Reveal,
  race: TapRace,
  serve: Order,
  poll: Poll,
  react: ReactCard,
  guess: Answer,
  talk: Answer,
  result: Reveal,
};
function Match(props: GameProps) {
  const { b, party, me, send, i, now } = props,
    t = b.teams[i];
  const View = screens[b.stage],
    timed = ['write', 'mystery', 'guess', 'talk', 'react'].includes(b.stage);
  const left = Math.max(0, Math.ceil((due(b, t) - now) / 1000));
  const force =
    ['serve', 'poll'].includes(b.stage) &&
    (now - b.since > 60000 || (party.leaderId === me.id && now - b.since > 30000));
  return (
    <>
      <div className="bar-round">
        <span>
          {b.stage === 'write'
            ? 'Frågelådan'
            : b.mystery
              ? 'Bonus · Vem skrev?'
              : b.round + 1 + '/8 · ' + rounds[b.round].title}
        </span>
        {timed ? (
          <b className={left <= 4 ? 'urgent' : ''}>{left} s</b>
        ) : t.times || b.mystery ? (
          <span>Hela laget</span>
        ) : (
          <span>
            <Crown size={15} />
            {t.captain === me.id ? 'Du' : who(party, t.captain)}
          </span>
        )}
      </div>
      {timed ? (
        <div className="bar-clock">
          <i
            style={{
              transform:
                'scaleX(' + Math.min(1, Math.max(0, (due(b, t) - now) / (due(b, t) - b.since))) + ')',
            }}
          />
        </div>
      ) : (
        <Scores {...props} />
      )}
      <div className="bar-scene" key={version(party)}>
        <View {...props} />
        {force && (
          <button className="bar-link" onClick={() => send({ type: 'force' })}>
            {b.stage === 'poll' ? 'Använd inkomna röster' : 'Fyll i saknade val automatiskt'}
          </button>
        )}
      </div>
    </>
  );
}

export default function BarRoom({ party, me }: Pick<Props, 'party' | 'me'>) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    void syncBarClock();
  }, []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const s = party.seating;
  const b = useMemo(() => {
    if (!party.bar || !party.seating || (party.bar.history && !party.barVotes?.length)) return party.bar;
    const copy = structuredClone(party.bar);
    readVotes(copy, party.seating, party.barVotes);
    return copy;
  }, [party]);
  const i = s?.teams.findIndex((t) => t.ids.includes(me.id)) ?? -1;
  const key = version(party);
  const history = party.bar?.history;
  useEffect(() => {
    if (history && party.leaderId === me.id) keepHistory(history);
  }, [history, party.leaderId, me.id]);
  const send = (a: Action) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    dispatch(party, a)
      .catch((e) => setError(e.code ? 'Kontrollera anslutningen och försök igen.' : e.message))
      .finally(() => {
        pending.current = false;
        setBusy(false);
      });
  };
  useEffect(() => {
    window.scrollTo(0, 0);
    setNow(serverNow());
    setError('');
  }, [key]);
  useEffect(() => {
    if (!b || party.status !== 'playing') return;
    const clock = setInterval(() => setNow(serverNow()), 250);
    const timed = ['write', 'mystery', 'react', 'guess', 'talk', 'race'].includes(b.stage);
    const deadline =
      s &&
      ((b.stage === 'write' && allWritten(b, s)) ||
        (['mystery', 'guess'].includes(b.stage) && allVoted(b, s)) ||
        (b.stage === 'race' && raceComplete(b, s)))
        ? 0
        : Math.max(...b.teams.map((t) => due(b, t)));
    const slot = me.id === party.leaderId ? 0 : 1 + party.players.findIndex((u) => u.id === me.id);
    let retry: ReturnType<typeof setTimeout>;
    let active = true;
    const tick = async () => {
      try {
        await dispatch(party, { type: 'tick' });
      } catch {
        if (active) retry = setTimeout(tick, 1800);
      }
    };
    if (timed) retry = setTimeout(tick, Math.max(0, deadline - serverNow()) + 80 + slot * 125);
    return () => {
      active = false;
      clearInterval(clock);
      clearTimeout(retry);
    };
  }, [b, party, me.id, s]);
  if (!s || i < 0) return <p>Hämtar barerna…</p>;
  const cue = b && barPrompt(b, i, me.id, now);
  const props = { party, me, i, send };
  return (
    <main className="bar-room" style={tint(s.teams[i])} aria-busy={busy}>
      {error && (
        <button role="alert" className="bar-error" onClick={() => setError('')}>
          {error}
        </button>
      )}
      {b && (
        <div className="bar-cue" aria-live="polite">
          {cue ? <strong key={key}>Din tur · {cue}</strong> : s.teams[i].name}
        </div>
      )}
      {b ? <Match {...props} b={b} now={now} /> : <Lobby {...props} />}
    </main>
  );
}
