import { useMemo, useState } from 'react';
import { ArenaDialog } from '../../ui/ArenaDialog';
import { Button } from '../../ui/Button';
import { Card, Player } from '../../../types/game';

interface ChallengeParticipantsModalProps {
    card: Card;
    players: Player[];
    currentPlayerId: string;
    onConfirm: (duelistOneId: string, duelistTwoId: string) => Promise<void>;
    onCancel: () => void;
}

export function ChallengeParticipantsModal({
    card,
    players,
    currentPlayerId,
    onConfirm,
    onCancel,
}: ChallengeParticipantsModalProps) {
    const usesOwnerTargetSetup = card.challengeParticipantMode === 'owner-target';
    const selectablePlayers = useMemo(
        () => players.filter((player) =>
            player.id === currentPlayerId ||
            !player.effects?.some((effect) => effect.type === 'untargetable' && effect.duration > 0)
        ),
        [currentPlayerId, players]
    );

    // Owner-target challenges always lock the caster as Spelare 1.
    const [duelistOneId, setDuelistOneId] = useState(() => usesOwnerTargetSetup ? currentPlayerId : '');
    const [duelistTwoId, setDuelistTwoId] = useState(() => usesOwnerTargetSetup && selectablePlayers.length === 2
        ? selectablePlayers.find(p => p.id !== currentPlayerId)?.id ?? '' : '');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);


    const valid = duelistOneId !== duelistTwoId && [duelistOneId, duelistTwoId].every(id =>
        selectablePlayers.some(p => p.id === id));
    return <ArenaDialog title={card.name} eyebrow="Utmaning" onDismiss={onCancel}>
        <p className="text-sm text-white/80">{card.description}</p>
        {!usesOwnerTargetSetup && <label>Spelare 1
            <select value={duelistOneId} onChange={event => {
                setDuelistOneId(event.target.value);
                if (duelistTwoId === event.target.value) setDuelistTwoId('');
            }}>
                <option value="">Välj spelare…</option>
                {selectablePlayers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
        </label>}
        <label>{usesOwnerTargetSetup ? 'Motståndare' : 'Spelare 2'}
            <select value={duelistTwoId} onChange={event => setDuelistTwoId(event.target.value)}>
                <option value="">Välj spelare…</option>
                {selectablePlayers.filter(p => p.id !== duelistOneId).map(p =>
                    <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <Button disabled={!valid || saving} onClick={async () => {
            setSaving(true);
            try { await onConfirm(duelistOneId, duelistTwoId); }
            catch { setError('Kunde inte starta utmaningen. Försök igen.'); }
            finally { setSaving(false); }
        }}>{saving ? 'Startar…' : 'Starta utmaning'}</Button>
    </ArenaDialog>;
}
