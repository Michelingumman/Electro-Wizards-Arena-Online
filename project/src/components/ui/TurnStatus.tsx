import { motion } from 'framer-motion';

export function TurnStatus({ label, active }: { label: string; active: boolean }) {
  return <div role="status" className="turn-status" data-active={active}>
    <motion.span key={label} initial={{ y: 4, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.18 }} className="truncate">{label}</motion.span>
  </div>;
}
