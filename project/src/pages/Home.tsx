import { FormEvent, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { signInAnonymously } from 'firebase/auth';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { ArenaDialog } from '../components/ui/ArenaDialog';
import { Input } from '../components/ui/Input';
import { ArrowRight } from 'lucide-react';
import { auth, localArena } from '../lib/firebase';
import { usePartyActions } from '../hooks/usePartyActions';
import { GameMode } from '../types/game';
import { isRoomCode } from '../utils/party';
import { Skyline } from '../components/ui/Skyline';
import { Pixel } from '../components/ui/Pixel';
import { modes, roomLimit } from '../config/modes';
import { GAME_CONFIG } from '../config/gameConfig';

export function Home() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inviteCode = params.get('kod') ?? '';
  const [code, setCode] = useState(isRoomCode(inviteCode) ? inviteCode : '');
  const [inviteId, setInviteId] = useState(params.get('r'));
  const [joining, setJoining] = useState(params.has('kod'));
  const [name, setName] = useState(localStorage.getItem('playerName') ?? '');
  const [mode, setMode] = useState<GameMode>(params.get('spel') === 'bar' ? 'bar' : params.get('spel') === 'gissa' ? 'derby' : 'classic');
  const [busy, setBusy] = useState(false);
  const [barEntry, setBarEntry] = useState<{ inviteId?: string | null } | null>(null);
  const [error, setError] = useState(joining && !code ? 'Ogiltig länk. Skriv två siffror.' : '');
  const { createParty, joinParty } = usePartyActions();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || barEntry) return;
    if (!name.trim()) return setError('Skriv ditt smeknamn.');
    if (joining && !isRoomCode(code)) return setError('Skriv två siffror.');
    if (!joining && mode === 'bar') return setBarEntry({});
    void enter();
  }

  async function enter() {
    if (busy) return;
    setBarEntry(null);
    setBusy(true);
    setError('');
    try {
      await auth.authStateReady();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const player = { id: user.uid, name: name.trim() };
      const room = joining
        ? await joinParty(code, player, barEntry?.inviteId ?? inviteId, !!barEntry)
        : await createParty(player, mode);
      if ('confirmBar' in room) return setBarEntry({ inviteId: room.inviteId });
      localStorage.setItem('playerName', player.name);
      navigate('/game/' + room.partyId + (room.inviteId ? '?r=' + encodeURIComponent(room.inviteId) : ''));
    } catch (reason) {
      setError(reason instanceof Error && !('code' in reason) ? reason.message :
        'Kunde inte ansluta. Kontrollera uppkopplingen och försök igen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="arena-night home-screen" data-mode={mode}>
      <section className="arena-home">
        <header className="arena-hero">
          <Skyline/>
          <Pixel name="wizard" className="hero-wizard"/>
          <h1 className="arena-title">Electro <em>Arena</em></h1>
        </header>
        <form className="arena-form" onSubmit={submit} noValidate>
          <div className="room-actions" role="group" aria-label="Spelrum">
            {['Skapa rum', 'Gå med'].map((tab, index) => (
              <button type="button" key={tab} aria-pressed={joining === Boolean(index)}
                onClick={() => { setJoining(Boolean(index)); setError(''); }}>{tab}
                {joining === Boolean(index) && <motion.span aria-hidden layoutId="tab-line" transition={{ duration: 0.2 }}/>}
              </button>
            ))}
          </div>
          <label className="arena-label">Ditt smeknamn
            <Input autoComplete="nickname" value={name} onChange={e => { setName(e.target.value); setError(''); }}
              placeholder="T.ex. Alex" maxLength={18} required />
          </label>
          {joining ? <label className="arena-label">Rumskod
            <Input inputMode="numeric" value={code} onFocus={e => e.currentTarget.select()}
              onChange={e => {
                const digits = e.target.value.replace(/\D/g, '');
                setCode(digits.length > GAME_CONFIG.PARTY_CODE_LENGTH ? '' : digits);
                setInviteId(null);
                setError('');
              }}
              onPaste={e => {
                e.preventDefault();
                const value = e.clipboardData.getData('text').trim();
                const valid = isRoomCode(value) && value.length === GAME_CONFIG.PARTY_CODE_LENGTH;
                setCode(valid ? value : '');
                setInviteId(null);
                setError(valid ? '' : 'Skriv två siffror.');
              }}
              placeholder="Två siffror" autoComplete="off" maxLength={GAME_CONFIG.PARTY_CODE_LENGTH} required />
          </label> : <fieldset>
            <legend className="mode-label">Välj spel <span>{mode === 'bar' ? 4 : 2}–{roomLimit(mode)} spelare · En mobil var</span></legend>
            <div className="mode-list">
              {modes.map(({ id, title, description }) => (
                <button type="button" className="mode-choice" data-mode={id} key={id}
                  aria-pressed={mode === id} onClick={() => setMode(id)}>
                  <Pixel name={id}/>
                  <span><strong>{title}</strong><small>{description}</small></span>
                  <span className="mode-dot" aria-hidden>{mode === id &&
                    <motion.span layoutId="choice-dot" transition={{ duration: 0.18 }}/>}</span>
                </button>
              ))}
            </div>
          </fieldset>}
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <Button disabled={busy}>
            {busy ? 'Ansluter…' : joining ? 'Gå med i rummet' : 'Skapa spelrum'}
            <ArrowRight size={18} aria-hidden/>
          </Button>
          {localArena && <p className="local-arena">LOKAL TESTARENA</p>}
        </form>
        {barEntry && (
          <ArenaDialog mode="bar" eyebrow="Kårens finstilta"
            title="Vågar du ta risken?" onDismiss={() => setBarEntry(null)}>
            <div className="bar-welcome" aria-hidden="true">
              <Pixel name="magic"/><Pixel name="bar"/><Pixel name="magic"/>
            </div>
            <p className="text-center">Bar mot bar kan orsaka falsksång, långa skåltal och nachspiel med hela kåren i din etta.</p>
            <Button onClick={enter}>Jag tar risken</Button>
            <Button variant="secondary" onClick={() => setBarEntry(null)}>Tillbaka</Button>
          </ArenaDialog>
        )}
      </section>
    </main>
  );
}
