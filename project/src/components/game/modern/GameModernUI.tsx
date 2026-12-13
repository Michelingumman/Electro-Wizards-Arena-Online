import { TurnStatus } from '../../ui/TurnStatus';
import { useEffect, useState } from 'react';
import { clockUpdate } from '../../../utils/matchRules';
import { serverNow } from '../../../lib/firebase';
import { Card, Party, PendingCanCupFollowUp, PendingCanCupReplacementChoice, PendingCanCupSipResolution, Player, isAfterskiMode } from '../../../types/game';
import { GAME_CONFIG } from '../../../config/gameConfig';
import { ChallengeModal } from '../classic/ChallengeModal';
import { blockedCupCard } from '../../../utils/canCupMechanics';
import { GameControls } from '../classic/GameControls';
import { ModernCardHand } from './ModernCardHand';
import { ArenaCircle } from './ArenaCircle';
import { AttackBanner } from './AttackBanner';
import { ChallengeParticipantsModal } from './ChallengeParticipantsModal';
import { GodModeCardPicker } from './GodModeCardPicker';
import { CanCupReplacementChoiceModal } from './CanCupReplacementChoiceModal';
import { CardBase } from '../../../types/cards';
import { isCanCupReactionChallengeCard } from '../../../utils/canCupChallengeHelpers';
import { isChallengeCard } from '../../../utils/challengeCard';

interface GameModernUIProps {
    party: Party;
    currentPlayer: Player;
    isLeader: boolean;
    isCurrentTurn: boolean;
    onRefreshHand: () => Promise<void>;
    onPlayCard: (card: Card) => Promise<void>;
    onTargetSelect: (targetId: string) => Promise<void>;
    onChallengeResolve: (winnerId: string, loserId: string) => Promise<void>;
    onDrink: () => Promise<void>;
    onOpenPendingChallenge: () => void;
    pendingCanCupSipForCurrentPlayer?: PendingCanCupSipResolution | null;
    pendingCanCupFollowUp?: PendingCanCupFollowUp | null;
    pendingCanCupReplacementChoice?: PendingCanCupReplacementChoice | null;
    onResolvePendingCanCupSips?: () => Promise<void>;
    onSetReactionChallengeReady?: () => Promise<void>;
    onPressReactionChallenge?: (reactionTimeMs: number) => Promise<void>;
    onDismissReactionChallengeResults?: () => Promise<void>;
    onResolveCanCupReplacementChoice?: (cardId: string) => Promise<void>;
    challengeSetupCard: Card | null;
    onChallengeSetupConfirm: (duelistOneId: string, duelistTwoId: string) => Promise<void>;
    onChallengeSetupCancel: () => void;
    selectedCard: Card | null;
    setSelectedCard: (card: Card | null) => void;
    onGodModeSwapCard?: (playerId: string, oldCardId: string, newCardBase: CardBase) => Promise<boolean>;
}

export function GameModernUI({
    party,
    currentPlayer,
    isLeader,
    isCurrentTurn,
    onRefreshHand,
    onPlayCard,
    onTargetSelect,
    onChallengeResolve,
    onDrink,
    onOpenPendingChallenge,
    pendingCanCupSipForCurrentPlayer,
    pendingCanCupFollowUp,
    pendingCanCupReplacementChoice,
    onResolvePendingCanCupSips,
    onSetReactionChallengeReady,
    onPressReactionChallenge,
    onDismissReactionChallengeResults,
    onResolveCanCupReplacementChoice,
    challengeSetupCard,
    onChallengeSetupConfirm,
    onChallengeSetupCancel,
    selectedCard,
    setSelectedCard,
    onGodModeSwapCard,
}: GameModernUIProps) {
    const formatClock = (seconds: number) => {
        const safeSeconds = Math.max(0, Math.floor(seconds));
        const mins = Math.floor(safeSeconds / 60);
        const secs = safeSeconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const [godModePickingCard, setGodModePickingCard] = useState<Card | null>(null);
    const gameMode = party.gameMode ?? 'afterski';
    const isCanCup = gameMode === 'can-cup';
    const isAfterski = isAfterskiMode(gameMode);
    const [now, setNow] = useState(serverNow);
    useEffect(() => {
        if (!isAfterski) return;
        const timer = setInterval(() => setNow(serverNow()), 1000);
        return () => clearInterval(timer);
    }, [isAfterski]);
    const visiblePlayers = isAfterski ? clockUpdate(party, now).players ?? party.players : party.players;
    const me = visiblePlayers.find(p => p.id === currentPlayer.id) ?? currentPlayer;
    const drunkThreshold = party.settings?.drunkThreshold ?? GAME_CONFIG.DRUNK_THRESHOLD;
    const drunkTimeLimitSeconds = party.settings?.drunkTimeLimitSeconds ?? GAME_CONFIG.DRUNK_TIME_LIMIT_SECONDS;
    const manaDrinkAmount = party.settings?.manaDrinkAmount ?? GAME_CONFIG.MANA_DRINK_AMOUNT;
    const pendingChallenge = party.pendingChallenge;
    const canResolvePendingChallenge = Boolean(
        pendingChallenge &&
        pendingChallenge.playerId === currentPlayer.id &&
        party.status === 'playing'
    );
    const canResolvePendingReplacementChoice = Boolean(
        pendingCanCupReplacementChoice &&
        pendingCanCupReplacementChoice.playerId === currentPlayer.id &&
        party.status === 'playing'
    );
    const activeName = party.players.find(p => p.id === party.currentTurn)?.name;
    const responder = party.players.find(p => p.id === pendingCanCupFollowUp?.responderId);
    const pending = pendingCanCupSipForCurrentPlayer;
    const choosing = party.players.find(p => p.id === pendingCanCupReplacementChoice?.playerId);
    const label = pendingChallenge ? 'Utmaning pågår'
        : responder ? responder.id === currentPlayer.id ? 'Välj vem du passar till' : responder.name + ' passar vidare'
        : choosing ? choosing.name + ' väljer kort'
        : pending && isCurrentTurn ? 'Bekräfta först'
        : selectedCard ? 'Välj mål'
        : isCurrentTurn ? 'Din tur' : activeName + ' spelar';
    const cardReason = (card: Card) => isCanCup ? blockedCupCard(card, currentPlayer, party) : '';
    const stuck = isCanCup && isCurrentTurn && !pending && currentPlayer.cards.every(cardReason);
    const blocked = Boolean(pendingChallenge || pendingCanCupFollowUp || pendingCanCupReplacementChoice);

    return (
        <main className="min-h-0 flex flex-1 flex-col relative">
            <div className="flex items-center justify-between gap-2 bg-black/15 px-4 py-2.5">
                <TurnStatus label={label} active={isCurrentTurn || Boolean(pending)} />
                <span className="shrink-0 text-xs font-medium tabular-nums text-white/80">
                    {isCanCup
                      ? `${currentPlayer.canCup?.sipsLeft} kvar · ${currentPlayer.canCup?.waterSips} vatten · ${currentPlayer.canCup?.emptyCans}/${party.settings?.canCupCansToWin ?? 5} tomma`
                      : `${currentPlayer.mana} mana · ${formatClock(me.drunkSeconds ?? 0)} / ${formatClock(drunkTimeLimitSeconds)}`}
                </span>
            </div>
            {party.lastAction && !pendingChallenge && <div className="z-20 mx-auto w-full max-w-xl px-2 pt-1">
                <AttackBanner lastAction={party.lastAction} players={party.players}
                    gameMode={gameMode} pendingCanCupFollowUp={pendingCanCupFollowUp} />
            </div>}
            <div className="arena-table relative min-h-0 flex-1">
                <ArenaCircle
                    players={visiblePlayers}
                    currentPlayer={me}
                    currentTurn={party.currentTurn}
                    selectedCard={selectedCard}
                    showCardPrompt={isCurrentTurn && !pending && !blocked && !stuck && !selectedCard}
                    isCurrentTurn={isCurrentTurn}
                    drunkThreshold={drunkThreshold}
                    drunkTimeLimitSeconds={drunkTimeLimitSeconds}
                    onTargetSelect={onTargetSelect}
                    settings={party.settings}
                    pendingChallenge={pendingChallenge}
                    pendingCanCupFollowUp={pendingCanCupFollowUp}
                    pendingCanCupSips={party.pendingCanCupSips}
                    canResolvePendingChallenge={canResolvePendingChallenge}
                    onChallengeCardClick={onOpenPendingChallenge}
                    onReactionReady={onSetReactionChallengeReady}
                    onReactionPress={onPressReactionChallenge}
                    onReactionResultsDismiss={onDismissReactionChallengeResults}
                    gameMode={gameMode}
                />
            </div>
            {isAfterski && !pendingChallenge &&
                <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-2 px-3 text-xs text-[var(--mode)]">
                    <span>Berusning {me.manaIntake.toFixed(1)} · Gräns {+(drunkThreshold * 0.8).toFixed(2)}</span>
                    <GameControls onDrink={onDrink} manaDrinkAmount={manaDrinkAmount}
                        disabled={!isCurrentTurn || currentPlayer.mana >= (party.settings?.maxMana ?? GAME_CONFIG.MAX_MANA)} />
                </div>}
            {pending && !blocked && onResolvePendingCanCupSips &&
              <div className="deal-in mx-auto w-full max-w-sm px-3">
                <button className="arena-primary" onClick={onResolvePendingCanCupSips}>
                  Bekräfta
                  {pending.beerSipsToConsume > 0 && ' · ' + pending.beerSipsToConsume + (pending.beerSipsToConsume === 1 ? ' klunk' : ' klunkar')}
                  {pending.waterSipsToConsume > 0 && ' · −' + pending.waterSipsToConsume + ' vatten'}
                </button>
              </div>}
            {!blocked && stuck && <button className="arena-primary" onClick={onRefreshHand}>Alla kort låsta · Byt hand och passa</button>}
            {!blocked && <ModernCardHand
                cards={currentPlayer.cards}
                onPlayCard={onPlayCard}
                onCancelSelection={() => setSelectedCard(null)}
                disabled={!isCurrentTurn || Boolean(pending)}
                pending={Boolean(pending)}
                currentMana={currentPlayer.mana}
                selectedCard={selectedCard}
                gameMode={gameMode}
                godMode={isCanCup && isLeader && Boolean(party.settings?.godMode)}
                onGodModePick={(card) => setGodModePickingCard(card)}
                cardReason={cardReason}
            />}
            <GodModeCardPicker
                isOpen={Boolean(godModePickingCard)}
                onClose={() => setGodModePickingCard(null)}
                replacingCard={godModePickingCard}
                onPickCard={async (cardBase) => {
                    if (godModePickingCard && onGodModeSwapCard) {
                        await onGodModeSwapCard(currentPlayer.id, godModePickingCard.id, cardBase);
                    }
                    setGodModePickingCard(null);
                }}
            />

            {challengeSetupCard && (
                <ChallengeParticipantsModal
                    card={challengeSetupCard}
                    players={party.players}
                    currentPlayerId={currentPlayer.id}
                    onConfirm={onChallengeSetupConfirm}
                    onCancel={onChallengeSetupCancel}
                />
            )}

            {/* ─── Challenge Modal ─── */}
            {canResolvePendingReplacementChoice && pendingCanCupReplacementChoice && onResolveCanCupReplacementChoice && (
                <CanCupReplacementChoiceModal
                    choice={pendingCanCupReplacementChoice}
                    onChoose={onResolveCanCupReplacementChoice}
                />
            )}

            {selectedCard && !isCanCupReactionChallengeCard(selectedCard) && (
                party.pendingChallenge?.card.id === selectedCard.id || isChallengeCard(selectedCard)
            ) && (
                    <ChallengeModal
                        card={selectedCard}
                        players={party.players}
                        currentPlayerId={currentPlayer.id}
                        eligiblePlayerIds={
                            party.pendingChallenge?.card.id === selectedCard.id
                                ? [party.pendingChallenge?.duelistOneId, party.pendingChallenge?.duelistTwoId].filter(Boolean) as string[]
                                : undefined
                        }
                        onConfirm={onChallengeResolve}
                        onCancel={() => setSelectedCard(null)}
                    />
                )}
        </main>
    );
}
