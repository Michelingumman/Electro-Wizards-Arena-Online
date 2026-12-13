import type { CSSProperties } from 'react';

export function CupMeter({ left, capacity, small = false }: { left: number; capacity: number; small?: boolean }) {
  const ratio = Math.min(1, Math.max(0, left / capacity));
  return <span className="glass" data-small={small} data-low={ratio <= .25}
    style={{'--level': ratio * 100 + '%', '--step': 100 / Math.min(capacity, 10) + '%'} as CSSProperties}>
    <span className="liquid" aria-hidden="true"><i/><i/><i/></span>
    <span className="glass-value" key={left}>{left}<small>/{capacity}</small></span>
  </span>;
}
