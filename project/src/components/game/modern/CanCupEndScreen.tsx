import { motion } from 'framer-motion';
import { TableMark } from '../../ui/TableMark';
import { AlertTriangle, Beer, Droplets } from 'lucide-react';
import { Party, Player } from '../../../types/game';

interface CanCupEndScreenProps {
  party: Party;
  currentPlayer: Player;
}

export function CanCupEndScreen({ party, currentPlayer }: CanCupEndScreenProps) {
  const losingPlayer = party.players.find((player) => player.id === party.winner);
  const isLoser = currentPlayer.id === party.winner;
  const cansToLose = party.settings?.canCupCansToWin ?? 5;

  const sorted = [...party.players].sort(
    (left, right) => (left.canCup?.emptyCans ?? 0) - (right.canCup?.emptyCans ?? 0) || (right.canCup?.sipsLeft ?? 0) - (left.canCup?.sipsLeft ?? 0)
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center py-2 text-center"
    >
      <TableMark mode="can-cup"/>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <h2 className="display-text mt-4 mb-2 text-3xl break-words">
          {isLoser ? 'Du f\u00f6rlorade!' : `${losingPlayer?.name ?? 'N\u00e5gon'} f\u00f6rlorade f\u00f6rst!`}
        </h2>
        <p className="mb-6 text-sm text-[var(--mode)]">
          {cansToLose} {cansToLose === 1 ? 'tom burk' : 'tomma burkar'}
        </p>
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm"
      >
        <div className="border-b border-white/10 bg-white/5 px-4 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/60">Resultat</p>
        </div>
        <div className="divide-y divide-white/5">
          {sorted.map((player, index) => {
            const cans = player.canCup?.emptyCans ?? 0;
            const sipsLeft = player.canCup?.sipsLeft ?? 0;
            const water = (player.canCup?.waterSips ?? 0) + Math.max(
              0,
              Math.round(((player.canCup as (Player['canCup'] & { deflectCharges?: number }) | undefined)?.deflectCharges ?? 0))
            );
            const isMe = player.id === currentPlayer.id;
            const isFirstOut = player.id === party.winner;

            return (
              <div
                key={player.id}
                className={`flex items-center gap-3 px-4 py-3 ${isFirstOut ? 'bg-rose-950/40' : ''}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                    isFirstOut
                      ? 'bg-rose-500 text-white'
                      : index === 1
                        ? 'bg-gray-400 text-white'
                        : index === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-white/10 text-white/50'
                  }`}
                >
                  {isFirstOut ? <AlertTriangle className="h-3.5 w-3.5" /> : index + 1}
                </div>

                <div className="min-w-0 flex-1 text-left">
                  <p className={`truncate text-sm font-semibold ${isMe ? 'text-rose-200' : 'text-white/90'}`}>
                    {player.name} {isMe && '(du)'}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="flex items-center gap-0.5 text-xs text-white/75">
                      <Beer className="h-3 w-3" /> {isFirstOut ? 'Ute' : sipsLeft + ' kvar'}
                    </span>
                    {water > 0 && (
                      <span className="flex items-center gap-0.5 text-[10px] text-cyan-300/60">
                        <Droplets className="h-3 w-3" /> {water}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className={`text-lg font-black ${isFirstOut ? 'text-rose-300' : 'text-white/80'}`}>{cans}</p>
                  <p className="text-[11px] text-white/70">{cans === 1 ? 'burk' : 'burkar'}</p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>


    </motion.div>
  );
}
