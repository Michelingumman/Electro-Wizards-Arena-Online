import { GameMode, PendingCanCupSipResolution, Player } from '../../../types/game';
import { motion } from 'framer-motion';
import { Droplets, ShieldCheck, Wine } from 'lucide-react';

interface ModernPlayerAvatarProps {
    player: Player;
    isCurrentTurn: boolean;
    isTargetable: boolean;
    isDrunk?: boolean;
    drunkThreshold?: number;
    projectedManaIntake?: number;
    drunkSeconds?: number;
    drunkTimeLimitSeconds?: number;
    maxMana?: number;
    onSelect?: () => void;
    isYou?: boolean;
    compact?: boolean;
    gameMode?: GameMode;
    canCupSipsPerCan?: number;
    pendingCanCupSip?: PendingCanCupSipResolution;
}

function formatClock(seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ModernPlayerAvatar({
    player,
    isCurrentTurn,
    isTargetable,
    isDrunk = false,
    drunkThreshold = 20,
    projectedManaIntake,
    drunkSeconds,
    drunkTimeLimitSeconds,
    onSelect,
    isYou = false,
    compact = false,
    gameMode = 'afterski',
    canCupSipsPerCan = 10,
    pendingCanCupSip,
}: ModernPlayerAvatarProps) {
    const intake = projectedManaIntake ?? player.manaIntake;
    const time = drunkSeconds ?? player.drunkSeconds ?? 0;
    const progress = Math.min(1, time / Math.max(1, drunkTimeLimitSeconds ?? 600));
    const cup = gameMode === 'can-cup';
    const capacity = Math.max(1, canCupSipsPerCan);
    const left = player.canCup?.sipsLeft ?? capacity;
    const water = player.canCup?.waterSips ?? 0;
    const protectedNow = player.effects?.some(e => e.type === 'untargetable' && e.duration > 0);
    return <button className="seat" data-active={isCurrentTurn} data-compact={compact}
        disabled={!isTargetable} onClick={onSelect}>
        <strong className="block w-full truncate">{isYou ? 'Du · ' : ''}{player.name}</strong>
        {cup ? <>
            <span className="cup-meter">
                <motion.span className="cup-level" initial={false}
                    animate={{ height: Math.min(100, 100 * left / capacity) + '%' }}
                    transition={{ duration: .48, ease: 'easeOut' }}/>
                <span key={left} className="score-change relative text-lg font-bold">{left}</span>
            </span>
            <span className="flex items-center justify-center gap-1">
                {player.canCup?.emptyCans ?? 0} tomma · <Droplets size={13} aria-label="Vatten"/>{water}
                {protectedNow && <ShieldCheck size={14} aria-label="Skyddad"/>}
            </span>
            {pendingCanCupSip && <span className="absolute -right-1 top-8 rounded-md bg-rose-950 px-1.5 py-1 text-rose-100">
                −{pendingCanCupSip.totalSips}
            </span>}
        </> : <>
            <span className="time-meter" data-running={isDrunk || intake >= drunkThreshold * .8}>
                <svg viewBox="0 0 64 64" fill="none" strokeWidth="2.5" aria-hidden="true">
                    <circle cx="32" cy="32" r="30" stroke="currentColor" opacity=".28"/>
                    <motion.circle cx="32" cy="32" r="30" stroke="currentColor" strokeLinecap="round"
                        initial={false} animate={{ pathLength: progress }} transition={{ duration: .35 }}/>
                </svg>
                {formatClock(time)}
            </span>
            <span className="flex items-center justify-center gap-1">
                {player.mana} mana · <Wine size={13} aria-label="Berusning"/>{intake.toFixed(1)}
            </span>
        </>}
    </button>;
}
