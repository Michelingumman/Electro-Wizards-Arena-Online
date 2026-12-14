import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Camera,
  Check,
  ChevronRight,
  Copy,
  Dices,
  Flame,
  Heart,
  Images,
  Info,
  LogOut,
  Settings,
  Trash2,
  Trophy,
  X,
  Eye,
  EyeOff,
  KeyRound,
  Share2,
  NotebookPen,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ArenaDialog } from '../components/ui/ArenaDialog';
import { Pixel } from '../components/ui/Pixel';
import { useGameFeedback } from '../hooks/useGameFeedback';
import { Fjord } from './Fjord';
import {
  demoNight,
  heat,
  move,
  points,
  types,
  missions,
  rituals,
  milestones,
  type Move,
  type Night,
  type Guest,
  type Proof,
} from './game';
import { connect, create, picture, save, subscribe, thumbnail, type Session } from './store';
import './sauna.css';

type Page = 'missions' | 'album' | 'scores';
type Dialog = 'settings' | 'rules' | 'finish' | 'leave' | 'post' | 'remove' | 'change' | 'toast';
type Submit = (a: Move) => Promise<boolean>;
const errorText = (err: unknown) =>
  err instanceof Error && !('code' in err) ? err.message : 'Kontrollera anslutningen och försök igen.';
function Header({ title, open }: { title: string; open: (d: Dialog) => void }) {
  return (
    <header className="hut-heading">
      <Flame fill="currentColor" />
      <b>{title}</b>
      <button aria-label="Spelregler" onClick={() => open('rules')}>
        <Info size={20} />
      </button>
      <button aria-label="Inställningar" onClick={() => open('settings')}>
        <Settings size={21} />
      </button>
    </header>
  );
}
function Door({
  join,
  busy,
  submit,
  practice,
}: {
  join: boolean;
  busy: boolean;
  submit: (v: string) => void;
  practice: () => void;
}) {
  const [name, set] = useState('');
  return (
    <>
      <Fjord warm={82} />
      <div className="hut-panel hut-start">
        <small>3–12 spelare · en mobil var</small>
        <h1>
          BASTU<span>LIGAN</span>
        </h1>
        <p>
          Gör tre hemliga uppdrag under festen. Lämna spår i albumet och lista ut vad kompisarna håller på
          med.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(name.trim());
          }}
        >
          <label>
            Ditt smeknamn
            <input
              className="arena-field"
              value={name}
              onChange={(e) => set(e.target.value)}
              maxLength={18}
              placeholder="T.ex. Håkon"
              required
            />
          </label>
          <Button disabled={busy || !name.trim()}>
            {join ? 'Gå in i stugan' : 'Skapa kväll'}
            <ChevronRight size={20} />
          </Button>
        </form>
        {!join && (
          <Button variant="secondary" onClick={practice} disabled={busy}>
            <Dices size={19} /> Provspela själv
          </Button>
        )}
        <div className="hut-note">
          <KeyRound size={15} /> Alla med länken kan öppna albumet. Dela den bara med gänget.
        </div>
      </div>
    </>
  );
}

function Invite() {
  const [copy, set] = useState(false);
  const [fallback, show] = useState(false);
  return (
    <>
      <Button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href);
            set(true);
          } catch {
            show(true);
          }
        }}
      >
        <Copy size={19} />
        {copy ? 'Länken kopierad!' : 'Kopiera inbjudan'}
      </Button>
      {fallback && (
        <input
          className="arena-field"
          aria-label="Inbjudningslänk"
          readOnly
          onFocus={(e) => e.target.select()}
          value={location.href}
        />
      )}
      {typeof navigator.share === 'function' && (
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.share({ title: 'Bastuligan', url: location.href });
            } catch {
              /* Sheet dismissed. */
            }
          }}
        >
          <Share2 size={17} />
          Dela med gänget
        </Button>
      )}
    </>
  );
}
function Lobby({ n, host, submit }: { n: Night; host: boolean; submit: Submit }) {
  return (
    <>
      <Fjord />
      <div className="hut-panel">
        <small>I stugan · {n.players.length} av 12</small>
        <h2>Samla ligan</h2>
        <div className="hut-players">
          {n.players.map((p, i) => (
            <span key={p.id}>
              <Pixel name={i % 2 ? 'can-cup' : 'wizard'} />
              {p.name}
              {i === 0 ? ' · värd' : ''}
            </span>
          ))}
        </div>
        <p className="hut-note">
          Dela länken i gruppchatten. Den innehåller nyckeln till kvällens album. Alla behöver vara inne vid
          start. Värden raderar kvällen via kugghjulet efteråt.
        </p>
        <Invite />
        {host ? (
          <Button
            variant="secondary"
            disabled={n.players.length < 3}
            onClick={() => submit({ type: 'start' })}
          >
            {n.players.length < 3 ? 'Minst tre i stugan' : 'Tänd bastun'} <Flame size={18} />
          </Button>
        ) : (
          <p>Väntar på att värden tänder bastun…</p>
        )}
      </div>
    </>
  );
}
function Capture({
  card,
  send,
  preview,
  busy,
}: {
  card: number;
  send: Submit;
  preview: boolean;
  busy: boolean;
}) {
  const [image, setImage] = useState('');
  const [clue, set] = useState('');
  const [loading, load] = useState(false);
  const [problem, warn] = useState('');
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <p>{missions[card]}</p>
      <input
        hidden
        ref={input}
        aria-label="Välj bild"
        type="file"
        accept="image/*"
        disabled={loading}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          e.target.value = '';
          warn('');
          load(true);
          try {
            setImage(await thumbnail(file));
          } catch {
            warn('Kunde inte läsa bilden. Prova en mindre bild eller skriv ett spår.');
          } finally {
            load(false);
          }
        }}
      />
      {image ? (
        <div className="hut-photo">
          <img src={image} alt="Förhandsvisning" />
          <button aria-label="Ta bort bilden" onClick={() => setImage('')}>
            <X />
          </button>
        </div>
      ) : (
        <Button variant="secondary" onClick={() => input.current?.click()} disabled={loading}>
          <Camera size={19} /> {loading ? 'Läser bild…' : 'Ta eller välj bild'}
        </Button>
      )}
      <label>
        Kort ledtråd
        <input
          className="arena-field"
          value={clue}
          maxLength={85}
          placeholder="Avslöja lagom mycket…"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <span className="hut-note">
        {preview
          ? 'Provspel. Allt stannar på din mobil.'
          : 'Alla med länken kan se bilden. Fråga först. Fota prylar, aldrig i bastun eller omklädningsrummet.'}
      </span>
      {problem && <span role="alert">{problem}</span>}
      <Button
        disabled={loading || busy || (!image && !clue.trim())}
        onClick={() => send({ type: 'post', card, clue, image, id: crypto.randomUUID() })}
      >
        Lägg i albumet
      </Button>
    </>
  );
}

function Picture({ session, id, local }: { session?: Session; id: string; local?: string }) {
  const [src, set] = useState(local);
  const [missing, fail] = useState(false);
  useEffect(() => {
    if (!session) return;
    let active = true;
    picture(session, id)
      .then((url) => {
        if (active) set(url);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [session, id]);
  return src ? (
    <img className="hut-evidence" src={src} alt="Fotospår" />
  ) : (
    <span>{missing ? 'Bilden kunde inte hämtas.' : 'Hämtar bild…'}</span>
  );
}
function Evidence({
  n,
  me,
  p,
  send,
  remove,
  session,
  local,
}: {
  n: Night;
  me: Guest;
  p: Proof;
  send: Submit;
  remove: () => void;
  session?: Session;
  local?: string;
}) {
  const mine = p.owner === me.id;
  const star = n.stars[me.id] === p.id;
  const guess = p.guesses[me.id];
  const final = n.stage === 'final';
  const player = n.players.find((u) => u.id === p.owner)!;
  const votes = Object.values(p.guesses);
  return (
    <article className="hut-proof">
      <div className="hut-line">
        <h3>
          {player.name}
          {mine ? ' · du' : ''}
        </h3>
        {!mine && !final && (
          <button
            aria-label="Min favorit"
            aria-pressed={star}
            onClick={() => send({ type: 'star', id: p.id })}
          >
            <Heart size={20} fill={star ? 'currentColor' : 'none'} />
          </button>
        )}
        {(mine || n.host === me.id) && (
          <button aria-label="Radera spår" onClick={remove}>
            <Trash2 size={17} />
          </button>
        )}
      </div>
      {p.photo && <Picture id={p.id} session={session} local={local} />}
      {p.clue && <div className="hut-clue">”{p.clue}”</div>}
      {final || mine ? (
        <>
          <small>{final ? 'Uppdraget var' : 'Ditt uppdrag'}</small>
          <p>{missions[p.card]}</p>
          {final && (
            <b>
              {votes.filter((v) => v === p.card).length} av {votes.length} gissade rätt{' '}
              {guess === p.card ? '· Du fick +1' : ''}
            </b>
          )}
        </>
      ) : guess !== undefined ? (
        <>
          <small>
            <Check size={14} /> Din gissning
          </small>
          <p>{missions[guess]}</p>
        </>
      ) : (
        <>
          <small>Vilket var uppdraget?</small>
          {p.options.map((choice, j) => (
            <button
              className="hut-option"
              key={choice}
              onClick={() => send({ type: 'guess', id: p.id, choice })}
            >
              <b>{'ABC'[j]}</b>
              {missions[choice]}
            </button>
          ))}
        </>
      )}
    </article>
  );
}

function Board({
  n,
  host,
  finish,
  showAlbum,
}: {
  n: Night;
  host: boolean;
  finish: () => void;
  showAlbum: () => void;
}) {
  const final = n.stage === 'final';
  const rows = n.players
    .map((p) => ({ ...p, ...points(n, p.id) }))
    .sort((a, b) => (final ? b.total - a.total : b.jobs - a.jobs));
  if (final && n.album.length === 0) {
    return (
      <>
        <small>Final</small>
        <h2>Alla spår har raderats</h2>
        <p>Det finns inga poäng kvar att dela ut.</p>
      </>
    );
  }
  const best = Math.max(...rows.map((p) => p.hearts));
  return (
    <>
      <small>{final ? 'Kvällens bastuboss' : 'Ligan · ' + n.album.length + ' spår'}</small>
      <h2>
        {final
          ? rows
              .filter((p) => p.total === rows[0].total)
              .map((p) => p.name)
              .join(' & ') + '!'
          : 'Vem håller grytan varm?'}
      </h2>
      <div className="hut-board">
        {rows.map((p, i) => (
          <div key={p.id} className="hut-line">
            <Pixel name={i === 0 ? 'flame' : 'can-cup'} />
            <div>
              <h3>{p.name}</h3>
              {final && (
                <span>
                  {p.jobs} uppdrag · {p.hits} rätt
                </span>
              )}
            </div>
            <b>{final ? p.total + ' p' : p.jobs + ' / 3'}</b>
          </div>
        ))}
      </div>
      {final ? (
        <>
          {best > 0 && (
            <div className="hut-award">
              <Heart fill="currentColor" size={18} />
              Guldsleven ·{' '}
              {rows
                .filter((p) => p.hearts === best)
                .map((p) => p.name)
                .join(' & ')}
            </div>
          )}
          <Button onClick={showAlbum}>
            Se alla avslöjanden <Images size={18} />
          </Button>
        </>
      ) : (
        <>
          <p className="hut-note">
            2 poäng per uppdrag. 1 för varje rätt gissning. Resultatet är hemligt fram till finalen.
          </p>
          {host ? (
            <Button disabled={!n.album.length} onClick={finish}>
              Dags för final <Trophy size={18} />
            </Button>
          ) : (
            <p>Värden öppnar finalen när ni är redo.</p>
          )}
        </>
      )}
    </>
  );
}

export default function Sauna() {
  const token = useLocation().hash.slice(1);
  useEffect(() => {
    const original = document.title;
    document.title = 'Bastuligan · Electro Wizards Arena';
    return () => {
      document.title = original;
    };
  }, []);
  return <NightScreen key={token} token={token} />;
}
function NightScreen({ token }: { token: string }) {
  const nav = useNavigate();
  const [session, setSession] = useState<Session>();
  const [night, update] = useState<Night>();
  const [failed, stop] = useState('');
  const [message, warn] = useState('');
  const [busy, lock] = useState(false);
  const [tab, go] = useState<Page>('missions');
  const [modal, open] = useState<Dialog>();
  const [index, select] = useState(0);
  const [hidden, hide] = useState(false);
  const [deleting, trash] = useState('');
  const photos = useRef<Record<string, string>>({});
  const demo = !token && !!night;
  const uid = demo ? 'demo' : (session?.uid ?? '');
  const me = night?.players.find((p) => p.id === uid);
  const host = night?.host === uid;
  const final = night?.stage === 'final';
  const cue =
    night && me && night.stage !== 'lobby'
      ? {
          key: night.stage + '/' + night.album.map((p) => p.id).join('/'),
          kind: final ? ('result' as const) : night.album.length ? ('challenge' as const) : ('turn' as const),
        }
      : undefined;
  const feedback = useGameFeedback(undefined, uid, cue);
  const back = () => {
    if (token) nav('/bastuligan', { replace: true });
    else {
      open(undefined);
      update(undefined);
      photos.current = {};
      go('missions');
      select(0);
      hide(false);
    }
  };
  useEffect(() => {
    if (!token) return;
    let active = true;
    let off: (() => void) | undefined;
    connect(token)
      .then((s) => {
        if (!active) return;
        setSession(s);
        off = subscribe(s, update, (msg) => {
          open(undefined);
          update(undefined);
          stop(msg);
        });
      })
      .catch((err) => {
        if (active) stop(errorText(err));
      });
    return () => {
      active = false;
      off?.();
    };
  }, [token]);
  useEffect(() => {
    if (final) {
      go('scores');
      open(undefined);
    }
    window.scrollTo(0, 0);
  }, [final, night?.stage]);
  const send: Submit = async (a) => {
    if (busy || !night) return false;
    lock(true);
    warn('');
    try {
      if (demo) {
        const copy = structuredClone(night);
        move(copy, uid, a);
        if (a.type === 'post' && a.image) photos.current[a.id] = a.image;
        if (a.type === 'remove') delete photos.current[a.id];
        if (a.type === 'post') {
          const post = copy.album[0];
          copy.players.slice(1).forEach((bot, i) => {
            post.guesses[bot.id] = post.options[i];
          });
        }
        update(copy);
      } else await save(session!, a);
      open(undefined);
      if (a.type === 'post') {
        go('album');
        window.scrollTo(0, 0);
      }
      if (a.type === 'close' || a.type === 'leave') back();
      return true;
    } catch (err) {
      warn(errorText(err));
      return false;
    } finally {
      lock(false);
    }
  };
  const submit = async (name: string) => {
    if (token) return send({ type: 'join', name });
    lock(true);
    warn('');
    try {
      nav('/bastuligan#' + (await create(name)), { replace: true });
    } catch (err) {
      warn(errorText(err));
    } finally {
      lock(false);
    }
  };
  const card = me?.cards[index];
  const done = night?.album.some((p) => p.owner === uid && p.card === card);
  const temperature = night ? heat(night) : 20;
  const unlocked = milestones.filter((t) => t <= temperature).length;
  const count = night?.album.filter((p) => p.owner !== uid && p.guesses[uid] === undefined).length ?? 0;
  const dismiss = () => {
    open(undefined);
    warn('');
  };
  const moveTab = (to: Page) => {
    go(to);
    window.scrollTo(0, 0);
  };
  const alert = message && (
    <button role="alert" onClick={() => warn('')}>
      {message}
    </button>
  );
  const dialog = (title: string, body: React.ReactNode) => (
    <ArenaDialog mode="bar" title={title} onDismiss={busy ? undefined : dismiss}>
      <div className="hut-dialog">
        {body}
        {alert}
      </div>
    </ArenaDialog>
  );
  return (
    <main className="hut" data-mode="bar" aria-busy={busy}>
      <Header title={demo ? 'Bastuligan · provspel' : 'Bastuligan'} open={open} />
      {!modal && alert}
      {failed ? (
        <div className="hut-panel">
          <p>{failed}</p>
          <Button onClick={back}>Till start</Button>
        </div>
      ) : token && !night ? (
        <div role="status" className="hut-panel">
          Hämtar stugan…
        </div>
      ) : !me || !night ? (
        token && night?.stage !== 'lobby' ? (
          <div className="hut-panel">
            <h2>Stugan är stängd</h2>
            <p>Den här kvällen har redan startat.</p>
            <Button onClick={back}>Till start</Button>
          </div>
        ) : (
          <Door join={!!token} busy={busy} submit={submit} practice={() => update(demoNight())} />
        )
      ) : night.stage === 'lobby' ? (
        <Lobby n={night} submit={send} host={host} />
      ) : (
        <>
          {tab !== 'album' && (
            <div className="hut-view">
              <Fjord warm={temperature} />
              <span>
                <Flame size={17} fill="currentColor" />
                {temperature}°
              </span>
              {!final && (
                <button className="hut-toasts" aria-label="Gemensamma skålar" onClick={() => open('toast')}>
                  {unlocked ? <>Skålar · {unlocked}/3</> : 'Skål vid 40°'} <ChevronRight size={17} />
                </button>
              )}
            </div>
          )}
          <div className="hut-panel hut-play">
            {tab === 'missions' && !final && (
              <>
                <div className="hut-line">
                  <h2>Dina uppdrag</h2>
                  <button className="hut-hide" onClick={() => hide(!hidden)}>
                    {hidden ? <Eye size={16} /> : <EyeOff size={16} />}
                    {hidden ? 'Visa' : 'Dölj'}
                  </button>
                </div>
                <div className="hut-tabs">
                  {me.cards.map((id, j) => (
                    <button
                      key={j}
                      aria-pressed={index === j}
                      onClick={() => {
                        select(j);
                        hide(false);
                      }}
                    >
                      {night.album.some((p) => p.owner === uid && p.card === id) ? (
                        <Check size={17} />
                      ) : (
                        <span>0{j + 1}</span>
                      )}
                      {types[j]}
                    </button>
                  ))}
                </div>
                <div key={card} className="hut-card">
                  <Pixel name={(['can-cup', 'magic', 'wizard'] as const)[index]} />
                  <small>
                    {done
                      ? 'Uppdrag klart · +2'
                      : hidden
                        ? 'Hemligt'
                        : demo
                          ? 'Bara för dig'
                          : 'Bara för ' + me.name}
                  </small>
                  <h3>{hidden ? 'Håll masken…' : missions[me.cards[index]]}</h3>
                </div>
                {!hidden &&
                  (done ? (
                    <Button variant="secondary" onClick={() => moveTab('album')}>
                      Öppna albumet
                    </Button>
                  ) : (
                    <>
                      <Button onClick={() => open('post')}>
                        <Camera size={21} /> Lämna ett spår
                      </Button>
                      {!me.swapped && (
                        <button className="hut-swap" onClick={() => open('change')}>
                          <Dices size={17} /> Byt uppdrag · 1 kvar
                        </button>
                      )}
                    </>
                  ))}
              </>
            )}
            {tab === 'album' && (
              <>
                <small>{final ? 'Facit' : 'Gissa vilket uppdrag de hade'}</small>
                <h2>Kvällens album</h2>
                {!night.album.length ? (
                  <p>{final ? 'Alla spår har raderats.' : 'Här hamnar kvällens första spår.'}</p>
                ) : (
                  !final && <p className="hut-note">Rösta med hjärtat på din favorit till Guldsleven.</p>
                )}
                {night.album.map((p) => (
                  <Evidence
                    key={p.id}
                    p={p}
                    me={me}
                    n={night}
                    session={session}
                    local={photos.current[p.id]}
                    send={send}
                    remove={() => {
                      trash(p.id);
                      open('remove');
                    }}
                  />
                ))}
              </>
            )}
            {(tab === 'scores' || (final && tab === 'missions')) && (
              <Board n={night} host={host} finish={() => open('finish')} showAlbum={() => moveTab('album')} />
            )}
          </div>
          <nav aria-label="Stugan">
            {!final && (
              <button aria-pressed={tab === 'missions'} onClick={() => moveTab('missions')}>
                <NotebookPen />
                Uppdrag
              </button>
            )}
            <button aria-pressed={tab === 'album'} onClick={() => moveTab('album')}>
              <Images />
              Album {!final && count > 0 && <b>{count}</b>}
            </button>
            <button aria-pressed={tab === 'scores'} onClick={() => moveTab('scores')}>
              <Trophy />
              {final ? 'Resultat' : 'Ligan'}
            </button>
          </nav>
        </>
      )}
      {modal === 'toast' &&
        night &&
        dialog(
          'Ligans skålar',
          <>
            {unlocked === 0 && (
              <p>Lämna fler spår så stiger värmen. Läs den nya skålen högt för ligan när ni är samlade.</p>
            )}
            {night.toasts
              .map((id, i) => (
                <div className="hut-ritual" key={id}>
                  <b>
                    {milestones[i]}° · {i < unlocked ? rituals[id][0] : 'Låst'}
                  </b>
                  {i < unlocked && <p>{rituals[id][1]}</p>}
                </div>
              ))
              .reverse()}
            <Button onClick={dismiss}>Tillbaka</Button>
          </>,
        )}
      {modal === 'rules' &&
        dialog(
          'Så spelar ni',
          <>
            <p>
              Ta ett uppdrag i taget under festen. Ingen klocka. Gör det diskret och lämna en bild eller en
              kort ledtråd i albumet.
            </p>
            <p>
              Alla spår värmer bastun. Vid 40°, 70° och 100° får ni en ny skål att göra ihop. Tryck på
              skålknappen vid stugan.
            </p>
            <p>
              Gissa andras uppdrag bland tre alternativ. Varje eget spår ger 2 poäng, rätt gissning ger 1. Ett
              hjärta per person avgör vem som får Guldsleven.
            </p>
            <p>Värden öppnar finalen under Ligan. Då ser ni facit i albumet.</p>
            <Button onClick={dismiss}>Jag fattar</Button>
          </>,
        )}
      {modal === 'settings' &&
        dialog(
          'Inställningar',
          <>
            <div className="device-settings">
              {feedback.hasAudio && (
                <button role="switch" aria-checked={feedback.sound} onClick={feedback.toggleSound}>
                  Ljud
                  <span />
                </button>
              )}
              {feedback.hasHaptics && (
                <button role="switch" aria-checked={feedback.haptics} onClick={feedback.toggleHaptics}>
                  Vibration
                  <span />
                </button>
              )}
            </div>
            {feedback.failed && <p>Kunde inte spela upp ljud.</p>}
            {me && !demo && (
              <>
                <p>Hela länken öppnar albumet. Värden måste radera kvällen när ni är klara.</p>
                <Invite />
              </>
            )}
            {demo ? (
              <Button onClick={back}>Avsluta provspel</Button>
            ) : me ? (
              <Button variant="secondary" onClick={() => open('leave')}>
                <LogOut size={18} />
                {host ? 'Radera kvällen' : 'Lämna kvällen'}
              </Button>
            ) : token ? (
              <Button onClick={back}>Till start</Button>
            ) : null}
          </>,
        )}
      {modal === 'finish' &&
        dialog(
          'Öppna finalen?',
          <>
            <p>Alla uppdrag och gissningar låses. Albumet visar vad alla egentligen höll på med.</p>
            <Button disabled={busy} onClick={() => send({ type: 'finish' })}>
              Avslöja ligan
            </Button>
          </>,
        )}
      {modal === 'post' &&
        card !== undefined &&
        dialog('Lämna ett spår', <Capture card={card} busy={busy} send={send} preview={demo} />)}
      {modal === 'change' &&
        card !== undefined &&
        dialog(
          'Byta uppdrag?',
          <>
            <p>Du har ett byte under hela kvällen.</p>
            <Button disabled={busy} onClick={() => send({ type: 'change', card })}>
              Dra ett nytt
            </Button>
          </>,
        )}
      {modal === 'remove' &&
        dialog(
          'Radera spåret?',
          <>
            <p>Bilden, ledtråden och poängen försvinner för alla.</p>
            <Button disabled={busy} onClick={() => send({ type: 'remove', id: deleting })}>
              Radera spår
            </Button>
          </>,
        )}
      {modal === 'leave' &&
        dialog(
          host ? 'Radera hela kvällen?' : 'Lämna kvällen?',
          <>
            <p>
              {host
                ? 'Alla bilder, spår och poäng raderas för hela gänget.'
                : 'Dina spår och poäng försvinner. Du kan inte gå med igen efter start.'}
            </p>
            <Button disabled={busy} onClick={() => send({ type: host ? 'close' : 'leave' })}>
              {host ? 'Radera allt' : 'Lämna nu'}
            </Button>
          </>,
        )}
    </main>
  );
}
