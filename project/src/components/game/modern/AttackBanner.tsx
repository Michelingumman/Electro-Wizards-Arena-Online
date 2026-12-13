import { useState } from 'react';
import { GameMode, Party } from '../../../types/game';
import { magnitude } from '../../../utils/magnitude';
import { MoveEffects } from '../MoveEffects';
import { ChevronRight } from 'lucide-react';
import { ArenaDialog } from '../../ui/ArenaDialog';

interface AttackBannerProps {
    lastAction: Party['lastAction'];
    players: Party['players'];
    gameMode?: GameMode;
    pendingCanCupFollowUp?: Party['pendingCanCupFollowUp'];
}

export function AttackBanner({ lastAction, players, gameMode = 'afterski', pendingCanCupFollowUp }: AttackBannerProps) {
    const [expanded, setExpanded] = useState(false);

    if (!lastAction) return null;

    const actionSegments = lastAction.segments?.length ? lastAction.segments : [lastAction];
    const primaryAction = actionSegments[0] ?? lastAction;
    const attacker = players.find((player) => player.id === primaryAction.playerId);
    const target = primaryAction.targetId ? players.find((player) => player.id === primaryAction.targetId) : null;
    if (!attacker) return null;

    const isSelf = primaryAction.playerId === primaryAction.targetId;
    const affectedIds = primaryAction.affectedPlayerIds || [];

    const isCanCup = gameMode === 'can-cup';
    const affectedOthers = affectedIds.filter((id) => id !== attacker.id);
    const explicitGroupTypes = new Set([
        'aoeDamage',
        'aoeManaBurst',
        'manaStealAll',
        'manaIntakeOthers',
        'setAllToDrunk',
        'divineIntervention',
        'manaHurricane',
        'drunkTimerShift',
    ]);
    const affectedMany = affectedOthers.length > 1 || explicitGroupTypes.has(primaryAction.cardType);
    const includesAttacker = affectedIds.includes(attacker.id);

    let targetText = '';
    if (primaryAction.cardType === 'roulette' && affectedIds.length) {
        targetText = affectedIds.map(id => players.find(p => p.id === id)?.name ?? 'en spelare').join(' och ');
    } else if (affectedMany) {
        targetText = includesAttacker ? 'alla' : 'alla andra';
    } else if (target && !isSelf) {
        targetText = target.name;
    } else if (affectedOthers.length === 1) {
        targetText = players.find(p => p.id === affectedOthers[0])?.name ?? '';
    }
    const amount = magnitude(primaryAction);
    const hit = amount.startsWith('−') || ['roulette', 'aoeDamage'].includes(primaryAction.cardType);
    const actionPrefix = targetText ? attacker.name + (hit ? ' träffade ' : ' valde ') + targetText : attacker.name;
    const damageValue =
        typeof primaryAction.targetDamage === 'number'
            ? primaryAction.targetDamage
            : typeof primaryAction.targetManaDelta === 'number' && primaryAction.targetManaDelta < 0
                ? Math.abs(primaryAction.targetManaDelta)
                : null;
    const manaCost = typeof primaryAction.manaCost === 'number' ? primaryAction.manaCost : null;
    const damageLabel = isCanCup ? 'Klunkar' : 'Skada';
    const resourceLabel = isCanCup ? 'Kostnad' : 'Mana';
    const resourceValue = manaCost !== null
        ? (isCanCup ? `${manaCost} klunkar` : `${manaCost}`)
        : '--';
    const pendingFollowUpLabel = pendingCanCupFollowUp
        ? `${players.find((player) => player.id === pendingCanCupFollowUp.responderId)?.name ?? 'En spelare'} väljer nästa mål.`
        : '';
    const segmentRows = actionSegments.map((segment, index) => {
        const segmentAttacker = players.find((player) => player.id === segment.playerId)?.name ?? 'Spelare';
        const segmentTarget = segment.targetId
            ? players.find((player) => player.id === segment.targetId)?.name ?? 'målet'
            : 'målet';
        const segmentValue = typeof segment.targetDamage === 'number' && segment.targetDamage > 0
            ? segment.targetDamage
            : typeof segment.targetManaDelta === 'number' && segment.targetManaDelta < 0
                ? Math.abs(segment.targetManaDelta)
                : null;

        return {
            id: `${segment.cardId}-${segment.timestamp ?? index}-${index}`,
            label: segment.label ?? (index === 0 ? 'Första träffen' : `Fortsättning ${index}`),
            text: `${segmentAttacker} → ${segmentTarget}`,
            value: segmentValue,
        };
    });

    return <>
        <button key={lastAction.timestamp} type="button" className="last-action deal-in"
            aria-label="Senaste draget" onClick={() => setExpanded(true)}>
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{primaryAction.cardName}</strong>
              <span className="block truncate">{actionPrefix}</span>
            </span>
            {amount && <b className="hit-amount">{amount}{isCanCup ? '' : ' mana'}</b>}
            <ChevronRight className="ml-auto" size={16} aria-hidden/>
        </button>
        <MoveEffects key={'trail-' + (lastAction.timestamp ?? lastAction.cardId)} action={lastAction}/>
        {expanded && <ArenaDialog title={primaryAction.cardName} eyebrow="Senaste draget"
            onDismiss={() => setExpanded(false)}>
            <p className="font-semibold">{actionPrefix}</p>
            <p className="text-sm text-white/80">{primaryAction.cardDescription}</p>
            <div className="flex gap-4 text-sm text-[var(--mode)]">
                {amount && damageValue !== null && <span>{damageLabel} {damageValue}</span>}
                {manaCost !== null && <span>{resourceLabel} {resourceValue}</span>}
            </div>
            {segmentRows.length > 1 && segmentRows.map(row => <div key={row.id} className="text-sm">
                {row.label} · {row.text} {row.value !== null && ' · ' + row.value + ' ' + damageLabel.toLowerCase()}
            </div>)}
            {pendingFollowUpLabel && <p>{pendingFollowUpLabel}</p>}
        </ArenaDialog>}
    </>;
}
