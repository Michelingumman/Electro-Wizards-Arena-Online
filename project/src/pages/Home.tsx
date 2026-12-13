import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { signInAnonymously } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ArrowRight, ChevronRight, Trophy } from 'lucide-react';
import { auth, db, localArena } from '../lib/firebase';
import { usePartyActions } from '../hooks/usePartyActions';
import { GameMode, Party } from '../types/game';
import { modes } from '../config/modes';
import { GAME_CONFIG } from '../config/gameConfig';

export function Home() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('kod') ?? '').replace(/\D/g, '').slice(0, GAME_CONFIG.PARTY_CODE_LENGTH));
  const [joining, setJoining] = useState(Boolean(code));
  const [name, setName] = useState(localStorage.getItem('playerName') ?? '');
  const [mode, setMode] = useState<GameMode>('classic');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { createParty, joinParty } = usePartyActions();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim()) return setError('Skriv ditt smeknamn.');
    if (joining && code.length < 2) return setError('Skriv rumskoden från värden.');
    setBusy(true);
    setError('');
    try {
      await auth.authStateReady();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      const player = { id: user.uid, name: name.trim() };
      let partyId: string;
      if (joining) {
        const matches = await getDocs(query(collection(db, 'parties'), where('code', '==', code.trim())));
        const room = matches.docs.find(d => (d.data() as Party).players.some(p => p.id === user.uid))
          ?? matches.docs.find(d => d.data().status === 'waiting') ?? matches.docs[0];
        if (!room) throw new Error('Hittade inget rum med den koden.');
        partyId = await joinParty(room.id, player);
      } else {
        partyId = await createParty(player, mode);
      }
      localStorage.setItem('playerName', player.name);
      navigate('/game/' + partyId);
    } catch (reason) {
      setError(reason instanceof Error && !('code' in reason) ? reason.message :
        'Kunde inte ansluta. Kontrollera uppkopplingen och försök igen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="arena-night home-screen">
      <section className="arena-home">
        <header className="arena-hero">
          <picture>
            <source media="(min-width: 840px)" srcSet="/arena.webp" />
            <img src="/mark.svg" width="60" height="44" alt="" />
          </picture>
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
            <Input inputMode="numeric" value={code}
              onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }}
              placeholder="Koden från värden" autoComplete="off" maxLength={GAME_CONFIG.PARTY_CODE_LENGTH} required />
          </label> : <fieldset>
            <legend className="mode-label">Kortspel <span>2–{GAME_CONFIG.MAX_PLAYERS} spelare · En mobil var</span></legend>
            <div className="mode-list">
              {modes.map(({ id, title, icon: Icon, description }) => (
                <button type="button" className="mode-choice" key={id}
                  aria-pressed={mode === id} onClick={() => setMode(id)}>
                  <Icon size={21} strokeWidth={1.5} aria-hidden/>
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
          {!joining && <Link to="/pubderbyt" className="derby-link">
            <Trophy size={21} strokeWidth={1.5} aria-hidden/>
            <span><strong>Pubderbyt</strong><small>6–30 spelare · En gemensam mobil</small></span>
            <ChevronRight size={18} aria-hidden/>
          </Link>}
          {localArena && <p className="local-arena">LOKAL TESTARENA</p>}
        </form>
      </section>
    </main>
  );
}
