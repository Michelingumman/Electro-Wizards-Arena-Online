import { useEffect, useRef, useState } from 'react';
import { serverNow } from '../lib/firebase';
import { gameSignal, type Cue, type Signal } from '../utils/gameSignals';
import type { Party } from '../types/game';

const signals: Record<Signal, { buzz: number[]; notes: number[] }> = {
  turn: { buzz: [65], notes: [880, 1320] },
  challenge: { buzz: [70, 55, 100], notes: [740, 740] },
  hit: { buzz: [140], notes: [440, 294] },
  result: { buzz: [35, 50, 35, 50, 85], notes: [659, 830, 988] },
};
const clips: Record<string, string[]> = {
  oskar: ['oskar2', 'oskar'],
  jesper: ['jesper', 'jesper2'],
  markus: ['hub', 'vafangorumannen'],
  adam: ['meow'],
};
function read(key: string, fallback: boolean) {
  try {
    const value = localStorage.getItem('arena:' + key);
    return value === null ? fallback : value === 'on';
  } catch {
    return fallback;
  }
}
function remember(key: string, on: boolean) {
  try {
    localStorage.setItem('arena:' + key, on ? 'on' : 'off');
  } catch {
    /* Per-session preference. */
  }
}
function vibrate(pattern: number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* Browser settings may block haptics. */
  }
}
function play(ctx: AudioContext, kind: Signal) {
  signals[kind].notes.forEach((hz, index) => {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain();
    const start = ctx.currentTime + index * 0.085;
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.29);
    tone.connect(gain).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + 0.3);
  });
}

export function useGameFeedback(party: Party | undefined, uid: string, event?: Cue) {
  const hasAudio = typeof AudioContext === 'function';
  const hasHaptics = typeof navigator.vibrate === 'function';
  const [sound, setSound] = useState(() => hasAudio && read('sound', false));
  const [haptics, setHaptics] = useState(() => hasHaptics && read('vibration', true));
  const ctx = useRef<AudioContext>();
  const playing = useRef(new Set<HTMLAudioElement>());
  const [failed, setFailed] = useState(false);
  const recent = useRef(new Set<string>());
  const lastStatus = useRef(party?.status);
  const previousAction = useRef(party?.lastAction?.timestamp);
  const latest = useRef(party);
  const cue = party ? gameSignal(party, uid, serverNow()) : event;
  const kind = cue?.kind,
    key = cue?.key;

  const toggleHaptics = () => {
    vibrate(haptics ? [] : signals.turn.buzz);
    remember('vibration', !haptics);
    setHaptics(!haptics);
  };
  const enableAudio = async (preview: boolean) => {
    try {
      const audio = (ctx.current ??= new AudioContext());
      await audio.resume();
      if (preview) play(audio, 'turn');
      setFailed(false);
    } catch {
      setFailed(true);
      setSound(false);
    }
  };
  const toggleSound = () => {
    if (!sound) void enableAudio(true);
    remember('sound', !sound);
    setSound(!sound);
  };
  useEffect(() => {
    // Unlock a saved sound preference on a real gesture, including after reload.
    if (!sound) return;
    const wake = () => {
      if (ctx.current?.state !== 'running') void enableAudio(false);
    };
    const clipsPlaying = playing.current;
    window.addEventListener('pointerup', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('pointerup', wake);
      window.removeEventListener('keydown', wake);
      void ctx.current?.close();
      ctx.current = undefined;
      clipsPlaying.forEach((c) => c.pause());
      clipsPlaying.clear();
    };
  }, [sound]);

  useEffect(() => {
    latest.current = party;
    if (!party) return;
    if (party.status === 'waiting' || (lastStatus.current === 'finished' && party.status === 'playing'))
      recent.current.clear();
    lastStatus.current = party.status;
    const a = party.lastAction;
    const previous = previousAction.current;
    previousAction.current = a?.timestamp;
    if (
      !sound ||
      document.hidden ||
      !a ||
      a.timestamp === previous ||
      a.playerId !== uid ||
      !Object.prototype.hasOwnProperty.call(clips, a.cardType)
    )
      return;
    // Play legacy card clips after the committed action, never on a transaction retry.
    for (const name of clips[a.cardType]) {
      const audio = new Audio('/audio/' + name + '.mp3');
      playing.current.add(audio);
      const done = () => {
        playing.current.delete(audio);
      };
      audio.onended = done;
      void audio.play().catch(done);
    }
  }, [party, uid, sound]);

  useEffect(() => {
    if (!key || !kind) return;
    const signal = () => {
      if (
        document.hidden ||
        recent.current.has(key) ||
        (latest.current && gameSignal(latest.current, uid, serverNow())?.key !== key)
      )
        return;
      recent.current.add(key);
      if (haptics) vibrate(signals[kind].buzz);
      if (sound && ctx.current?.state === 'running') play(ctx.current, kind);
    };
    signal();
    document.addEventListener('visibilitychange', signal);
    return () => document.removeEventListener('visibilitychange', signal);
  }, [key, kind, sound, haptics, uid]);
  return { hasAudio, hasHaptics, sound, haptics, toggleHaptics, toggleSound, failed };
}
