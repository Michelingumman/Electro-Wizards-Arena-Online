import { useState } from 'react';
import type { Bar } from './engine';

// The personal tab stays on this phone. It is never a ballot, a score or
// a condition for another player to proceed.
const storageKey = 'bar:personal-tab';
type Tab = { match: string; rounds: number[] };
function read(match: string): number[] {
  try {
    const saved: Tab | null = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (saved?.match === match && Array.isArray(saved.rounds)) return saved.rounds;
  } catch {
    /* Continue without session storage. */
  }
  return [];
}

export function usePersonalTab(b: Bar, uid: string) {
  const match = b.id + '/' + uid;
  const [confirmed, setConfirmed] = useState(() => read(match));
  const checked = confirmed.includes(b.round);
  const toggle = () => {
    const rounds = checked ? confirmed.filter((n) => n !== b.round) : [...confirmed, b.round];
    setConfirmed(rounds);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ match, rounds }));
    } catch {
      /* The current screen still acknowledges the tap. */
    }
  };
  return { checked, toggle, total: confirmed.length };
}
