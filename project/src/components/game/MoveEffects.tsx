import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';
import { serverNow } from '../../lib/firebase';
import type { GameAction } from '../../types/game';

import { magnitude } from '../../utils/magnitude';

type Trail = { style: CSSProperties; amount: string };

// Measure the actual buttons after the layout settles. This also covers
// compact tables, the Classic grid and separate legs of a relay.
export function MoveEffects({ action }: { action: GameAction }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [trails, setTrails] = useState<Trail[]>([]);
  const initial = useRef(action);
  useEffect(() => {
    const move = initial.current;
    const board = root.current?.closest('main');
    if (!board || reduced || (move.timestamp && serverNow() - move.timestamp > 5000)) return;
    const timer = setTimeout(() => {
      const seats = new Map(Array.from(board.querySelectorAll<HTMLElement>('[data-seat-id]'),
        el => [el.dataset.seatId, el.getBoundingClientRect()] as const));
      const shots: Trail[] = [];
      const segments = move.segments?.length ? move.segments : [move];
      segments.forEach((s,i) => {
        const from = seats.get(s.playerId);
        if (!from) return;
        const ids = s.cardType === 'roulette' && s.affectedPlayerIds ? s.affectedPlayerIds :
          s.targetId && s.targetId !== s.playerId ? [s.targetId] : s.affectedPlayerIds ?? [];
        for (const id of new Set(ids)) {
          const to = seats.get(id);
          if (!to || from === to) continue;
          const dx = to.x + to.width / 2 - from.x - from.width / 2;
          const dy = to.y + to.height / 2 - from.y - from.height / 2;
          const angle = Math.atan2(dy,dx);
          const edge = (r: DOMRect) => Math.min(r.width / Math.max(.01,Math.abs(Math.cos(angle))),
            r.height / Math.max(.01,Math.abs(Math.sin(angle)))) / 2;
          const distance = Math.hypot(dx,dy);
          const a = Math.min(edge(from), distance * .34);
          const b = Math.min(edge(to), distance * .34);
          shots.push({ amount: magnitude(s), style: {
            left: from.x + from.width/2 + Math.cos(angle)*a,
            top: from.y + from.height/2 + Math.sin(angle)*a,
            width: distance - a - b,
            '--angle': angle + 'rad', '--delay': i * 400 + 'ms',
          } as CSSProperties });
        }
      });
      setTrails(shots);
    }, 140);
    const clear = () => setTrails([]);
    const finish = setTimeout(clear, 1800 + (move.segments?.length ?? 0) * 400);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      clearTimeout(timer);
      clearTimeout(finish);
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [reduced]);
  return <div ref={root} aria-hidden="true" className="move-effects">
    {trails.map((shot,i) => <div key={i} style={shot.style} className="pixel-trail"><i/><b>{shot.amount}</b></div>)}
  </div>;
}
