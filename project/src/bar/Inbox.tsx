import { useState } from 'react';
import { Check, Dices, Mail, Send } from 'lucide-react';
import { Button } from '../components/ui/Button';
import type { Party, Player } from '../types/game';
import { due, voted, type Bar } from './engine';
import { NOTE_LIMIT, hasWritten, validNote, cleanNote } from './notes';
import type { SendAction } from './room';
import { shuffle } from './cards';

type Props = { b: Bar; i: number; now: number; me: Player; party: Party; send: SendAction };

const ideas = [
  'Vilken låt skulle avslöja dig om du var utklädd på dansgolvet?',
  'Vad skulle vår gruppchatt heta om våra föräldrar döpte den?',
  'Vilket är det konstigaste stället du hamnat på efter en utekväll?',
  'Vem här skulle du välja som alibi och varför?',
  'Vilken drink påminner mest om ditt senaste ex?',
  'Vad skulle vi bli portade för om vi öppnade en egen bar?',
  'Vilken hemlighet får du veta om du bjuder mig på nattmat?',
  'Vilken av dina fylleidéer håller fortfarande dagen efter?',
  'Vem här hade du litat på med din dejtingprofil i en timme?',
  'Vilken regel borde vi införa på vår nästa förfest?',
  'Vilken mening skulle få dig att ta en taxi direkt till efterfesten?',
  'Vad hade du döpt en shot efter mig till?',
];

export function WriteNote({ b, me, i, send, party, now }: Props) {
  const [text, setText] = useState('');
  const [suggestions] = useState(() => {
    const seat = party.players.findIndex((player) => player.id === me.id);
    const first = (b.history.run + seat) % ideas.length;
    return [ideas[first], ...shuffle(ideas.filter((_, n) => n !== first))];
  });
  const [index, setIndex] = useState(0);
  const closed = now >= due(b, b.teams[i]);
  if (closed || hasWritten(b, me.id))
    return (
      <div className="bar-inbox">
        <Mail className="bar-mail" aria-hidden />
        <h2>{b.notes[me.id] ? 'Frågan ligger i lådan!' : closed ? 'Tiden är ute' : 'Du passade'}</h2>
        <p role="status">
          {Object.keys(b.notes).length} av {party.players.length} klara
        </p>
        <p>Första rundan börjar när alla är klara eller tiden är ute.</p>
      </div>
    );
  return (
    <div className="bar-inbox">
      <h2>Vad vill du fråga gänget?</h2>
      <p>Om din fråga dras får de andra lagen gissa vem som skrev den.</p>
      <label className="bar-letter">
        <span>
          Din fråga{' '}
          <span>
            {text.length}/{NOTE_LIMIT}
          </span>
        </span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={NOTE_LIMIT}
          rows={3}
          placeholder="Vem här skulle…"
          aria-label="Din fråga"
        />
      </label>
      <div className="bar-row">
        {(!text.trim() || text === suggestions[index - 1]) && (
          <button
            className="bar-idea"
            onClick={() => {
              setText(suggestions[index % suggestions.length]);
              setIndex((index % suggestions.length) + 1);
            }}
          >
            <Dices size={17} />
            {text.trim() ? 'Ny idé' : 'Ge mig en idé'}
          </button>
        )}
        <span className="bar-note">
          {text.trim() && !validNote(text)
            ? cleanNote(text).length < 5
              ? 'Minst 5 tecken'
              : 'Skriv med ord'
            : 'Skriv inget känsligt'}
        </span>
      </div>
      <Button
        disabled={!text.trim() || !validNote(text)}
        onClick={() => send({ type: 'write', value: cleanNote(text) })}
      >
        <Send size={17} /> Skicka frågan
      </Button>
      <Button variant="secondary" onClick={() => send({ type: 'write', value: '' })}>
        Passa
      </Button>
    </div>
  );
}

export function MysteryVote({ party, b, i, me, now, send }: Props) {
  const { text, team, options } = b.mystery!;
  const t = b.teams[i];
  const own = team === i;
  const locked = voted(t, me.id);
  return (
    <>
      <small>{own ? 'Från ert lag' : 'Från ' + party.seating!.teams[team].name}</small>
      <h2 className="bar-slip">”{text}”</h2>
      {own ? (
        <>
          <h2>Håll masken!</h2>
          <p>Försök se lika skyldiga ut allihop. Ni får en klunk per lag ni lurar, högst två.</p>
          <p className="bar-note" role="status">
            De andra lagen röstar
          </p>
        </>
      ) : (
        <>
          <p>Vem skrev frågan? Rätt namn ger 2 klunkar.</p>
          <div className="bar-grid">
            {options.map((person, value) => (
              <button
                key={person.id}
                disabled={locked || now >= due(b, t)}
                aria-pressed={t.votes[me.id] === value}
                onClick={() => send({ type: 'vote', value })}
              >
                {person.name} {t.votes[me.id] === value && <Check size={17} />}
              </button>
            ))}
          </div>
          <small role="status">
            {locked ? 'Rösten är låst · ' : ''}
            {Object.keys(t.votes).length} av {party.seating!.teams[i].ids.length} röster
          </small>
        </>
      )}
    </>
  );
}

export function MysteryResult({ party, b }: Props) {
  const { text, author, team, options } = b.mystery!;
  const writer = options.find((p) => p.id === author)!;
  return (
    <>
      <h2>{writer.name} skrev frågan!</h2>
      <div className="bar-slip">{text}</div>
      <p>
        {party.players.some((p) => p.id === author)
          ? writer.name + ' väljer vem som svarar högt.'
          : 'Välj någon vid bordet som svarar högt.'}
      </p>
      <div className="bar-result">
        {b.teams.map((pub, n) => (
          <div key={n} className="bar-row">
            <span>
              {party.seating!.teams[n].name} ·{' '}
              {team === n ? 'Skrev frågan' : (options[pub.locked ?? -1]?.name ?? 'Ingen gissning')}
            </span>
            <b>+{pub.gain}</b>
          </div>
        ))}
      </div>
    </>
  );
}
