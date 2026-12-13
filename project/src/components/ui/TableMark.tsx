import { motion, useReducedMotion } from 'framer-motion';
import { GameMode } from '../../types/game';

// Foil motifs for the four tables. No bitmap or text in the marks.
const marks = {
  classic: 'M26 30 80 4 134 30 80 56Z M45 30 80 13 115 30 80 47Z M80 9 Q80 30 58 30 Q80 30 80 51 Q80 30 102 30 Q80 30 80 9Z',
  afterski: 'M4 48 45 14 64 32 M31 48 81 4 126 48 M105 27 119 15 156 48 M61 22 75 19 81 28 87 18 98 21 M10 53 H150 M112 7a6 6 0 1 1-12 0a6 6 0 1 1 12 0',
  'can-cup': 'M80 5a25 25 0 1 1 0 50a25 25 0 1 1 0-50 M80 11a19 19 0 1 1 0 38a19 19 0 1 1 0-38 M84 16 70 33H80L76 44 90 27H80Z M47 24H23 M47 30H5 M47 36H23 M113 24H137 M113 30H155 M113 36H137',
  derby: 'M58 6H102Q102 36 80 39Q58 36 58 6Z M58 12H45Q45 30 66 31 M102 12H115Q115 30 94 31 M80 39V51 M66 52H94 M78 12L74 21H80L77 30 89 18H83L86 12Z',
};

export function TableMark({ mode = 'classic' }: { mode?: GameMode | 'derby' }) {
  const reduced = useReducedMotion();
  return <svg viewBox="0 0 160 60" fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round" className="table-mark" aria-hidden="true">
    <motion.path d={marks[mode === 'modern' ? 'afterski' : mode]}
      initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .68 }}/>
  </svg>;
}
