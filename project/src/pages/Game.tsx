import { useState, useEffect, lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { Card, Party, PendingCanCupFollowUp, PendingCanCupReplacementChoice, PendingCanCupSipResolution, GameSettings } from '../types/game';
import { useGameActions } from '../hooks/useGameActions';
import { useGameState } from '../hooks/useGameState';
import { usePartyActions } from '../hooks/usePartyActions';
import { getMode } from '../config/modes';
import { clockUpdate } from '../utils/matchRules';
import { doc, runTransaction } from 'firebase/firestore';
import { db, serverNow } from '../lib/firebase';
import { GAME_CONFIG } from '../config/gameConfig';
import clsx from 'clsx';
import { Skyline } from '../components/ui/Skyline';
import { QuizBoard } from '../components/game/QuizBoard';
import { GameHeader } from '../components/game/classic/GameHeader';
import { GameStatus } from '../components/game/classic/GameStatus';
import { GameClassicUI } from '../components/game/classic/GameClassicUI';
import { GameModernUI } from '../components/game/modern/GameModernUI';
import { isCanCupNoSetupChallengeCard, isCanCupReactionChallengeCard } from '../utils/canCupChallengeHelpers';
import { isChallengeCard } from '../utils/challengeCard';

const BarRoom = lazy(() => import('../bar/BarRoom'));

export function Game() {
  const { partyId = '' } = useParams<{ partyId: string }>();
  const navigate = useNavigate();
  const { party, currentPlayer, loading, error } = useGameStore();
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [challengeSetupCard, setChallengeSetupCard] = useState<Card | null>(null);
  const {
    applyCardEffect,
    refreshBlockedHand,
    startChallengeCard,
    setReactionChallengeReady,
    pressReactionChallenge,
    dismissReactionChallengeResults,
    drinkMana,
    resolveChallengeCard,
    resolveCanCupReplacementChoice,
    resolveCanCupFollowUpTarget,
    resolveCanCupSips,
    godModeSwapCard,
  } = useGameActions(partyId);
  const { leaveParty, startGame, updateGameSettings } = usePartyActions();

  useGameState(partyId);

  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const hasIntake = party?.players.some(player => player.manaIntake > 0);
  useEffect(() => {
    if (!hasIntake || party?.status !== 'playing' || party.gameMode === 'can-cup') return;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      // Let the host sync normally. Stagger backups when their phone is asleep.
      const latest = useGameStore.getState();
      if (latest.party?.id !== partyId || !latest.currentPlayer) return;
      const { players, leaderId, drunkTimerLastSyncedAt } = latest.party;
      const slot = latest.currentPlayer.id === leaderId ? 0 : 1 + players.findIndex(p => p.id === latest.currentPlayer?.id);
      if (serverNow() - (drunkTimerLastSyncedAt ?? 0) < 4000 + slot * 2000) return;
      const ref = doc(db, 'parties', partyId);
      try {
        await runTransaction(db, async transaction => {
          const snapshot = await transaction.get(ref);
          const data = snapshot.data() as Party | undefined;
          const now = serverNow();
          if (!data || data.status !== 'playing' || now - (data.drunkTimerLastSyncedAt ?? 0) < 4000) return;
          transaction.update(ref, clockUpdate(data, now));
        });
      } catch {
        setNotice('Väntar på anslutning för att synka tiden.');
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [hasIntake, partyId, party?.status, party?.gameMode]);

  const isCurrentTurn = Boolean(party?.currentTurn === currentPlayer?.id);
  const isLeader = Boolean(currentPlayer?.isLeader);
  const gameMode = party?.gameMode || 'classic';
  const usesArenaLayout = gameMode !== 'classic' && gameMode !== 'derby' && gameMode !== 'bar';
  const pendingCanCupSipForCurrentPlayer: PendingCanCupSipResolution | null = currentPlayer
    ? party?.pendingCanCupSips?.[currentPlayer.id] ?? null
    : null;
  const pendingCanCupFollowUpForCurrentPlayer: PendingCanCupFollowUp | null = currentPlayer && party?.pendingCanCupFollowUp?.responderId === currentPlayer.id
    ? party.pendingCanCupFollowUp
    : null;
  const pendingCanCupReplacementChoiceForCurrentPlayer: PendingCanCupReplacementChoice | null = currentPlayer && party?.pendingCanCupReplacementChoice?.playerId === currentPlayer.id
    ? party.pendingCanCupReplacementChoice
    : null;
  const hasPendingCanCupSipForCurrentPlayer = Boolean(pendingCanCupSipForCurrentPlayer);
  const hasPendingCanCupFollowUp = Boolean(party?.pendingCanCupFollowUp);
  const hasPendingCanCupReplacementChoice = Boolean(party?.pendingCanCupReplacementChoice);
  const canStart = Boolean(party && party.status !== 'playing' && isLeader &&
    party.players.length >= GAME_CONFIG.MIN_PLAYERS_TO_START);
  const isUntargetablePlayer = (player?: Party['players'][number] | null) =>
    Boolean(player?.effects?.some((effect) => effect.type === 'untargetable' && effect.duration > 0));

  useEffect(() => {
    if (!usesArenaLayout || party?.status !== 'playing') return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    // Force scroll to top - crucial for fixing "missing header" on mobile
    window.scrollTo(0, 0);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [usesArenaLayout, party?.status]);

  useEffect(() => {
    if (party?.status !== 'playing' || !isCurrentTurn) {
      setSelectedCard(null);
      setChallengeSetupCard(null);
    }
  }, [party?.status, isCurrentTurn]);

  const handlePlayCard = async (card: Card) => {
    if (!currentPlayer || !isCurrentTurn) return;
    if (party?.pendingChallenge) return;
    if (hasPendingCanCupFollowUp) return;
    if (hasPendingCanCupReplacementChoice) return;
    if (hasPendingCanCupSipForCurrentPlayer) return;

    const isChallenge = isChallengeCard(card);

    if (isChallenge) {
      const isChallengeWithoutParticipantSetup =
        gameMode === 'can-cup' &&
        isCanCupNoSetupChallengeCard(card);

      if (usesArenaLayout) {
        if (isChallengeWithoutParticipantSetup) {
          try {
            await startChallengeCard(currentPlayer.id, card);
            setSelectedCard(null);
            setChallengeSetupCard(null);
          } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Försök igen.');
            console.error('Error starting challenge:', error);
          }
        } else {
          setSelectedCard(null);
          setChallengeSetupCard(card);
        }
      } else {
        setSelectedCard(card);
      }
    } else if (card.requiresTarget) {
      setSelectedCard(card);
    } else {
      try {
        await applyCardEffect(currentPlayer.id, currentPlayer.id, card);
        setSelectedCard(null);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Försök igen.');
        console.error('Error playing card:', error);
      }
    }
  };

  const handleTargetSelect = async (targetId: string) => {
    const targetPlayer = party?.players.find(p => p.id === targetId);
    if (!targetPlayer || !currentPlayer) return;

    const isUntargetable = isUntargetablePlayer(targetPlayer);
    const allowsSelfTarget = Boolean(selectedCard?.canTargetSelf && currentPlayer?.id === targetId);
    if (isUntargetable && !allowsSelfTarget) return;
    if (hasPendingCanCupReplacementChoice) return;

    if (pendingCanCupFollowUpForCurrentPlayer) {
      if (targetId === currentPlayer?.id) return;
      try {
        await resolveCanCupFollowUpTarget(currentPlayer.id, targetId);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Försök igen.');
        console.error('Error resolving Can Cup pass-along target:', error);
      }
      return;
    }

    if (!currentPlayer || !selectedCard || !isCurrentTurn) return;
    if (hasPendingCanCupSipForCurrentPlayer) return;

    try {
      await applyCardEffect(currentPlayer.id, targetId, selectedCard);
      setSelectedCard(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error applying card effect:', error);
    }
  };

  const handleChallengeResolve = async (winnerId: string, loserId: string) => {
    const challengeCard = party?.pendingChallenge?.card || selectedCard;
    if (!currentPlayer || !challengeCard || !isCurrentTurn) return;
    if (hasPendingCanCupFollowUp) return;
    if (hasPendingCanCupReplacementChoice) return;
    if (hasPendingCanCupSipForCurrentPlayer && !party?.pendingChallenge) return;

    try {
      await resolveChallengeCard(currentPlayer.id, winnerId, loserId, challengeCard);
      setSelectedCard(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error resolving challenge:', error);
    }
  };

  const handleChallengeSetupConfirm = async (duelistOneId: string, duelistTwoId: string) => {
    if (!currentPlayer || !challengeSetupCard) return;
    if (hasPendingCanCupReplacementChoice) return;

    try {
      await startChallengeCard(currentPlayer.id, challengeSetupCard, duelistOneId, duelistTwoId);
      setChallengeSetupCard(null);
      setSelectedCard(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error starting challenge:', error);
    }
  };

  const handleChallengeSetupCancel = () => {
    setChallengeSetupCard(null);
  };

  const handleOpenPendingChallenge = () => {
    if (!party?.pendingChallenge || !currentPlayer) return;
    if (hasPendingCanCupFollowUp) return;
    if (hasPendingCanCupReplacementChoice) return;
    if (party.pendingChallenge.playerId !== currentPlayer.id) return;
    if (isCanCupReactionChallengeCard(party.pendingChallenge.card)) return;
    setSelectedCard(party.pendingChallenge.card);
  };

  const handleSetReactionChallengeReady = async () => {
    if (!currentPlayer) return;
    if (hasPendingCanCupReplacementChoice) return;
    try {
      await setReactionChallengeReady(currentPlayer.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error setting reaction ready state:', error);
    }
  };

  const handlePressReactionChallenge = async (reactionTimeMs: number) => {
    if (!currentPlayer) return;
    if (hasPendingCanCupReplacementChoice) return;
    try {
      await pressReactionChallenge(currentPlayer.id, reactionTimeMs);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error pressing reaction challenge:', error);
    }
  };

  const handleDismissReactionChallengeResults = async () => {
    if (!currentPlayer) return;
    if (hasPendingCanCupReplacementChoice) return;
    try {
      await dismissReactionChallengeResults(currentPlayer.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error dismissing reaction challenge results:', error);
    }
  };

  const handleDrink = async () => {
    if (!currentPlayer) return;
    if (hasPendingCanCupFollowUp) return;
    if (hasPendingCanCupReplacementChoice) return;
    try {
      await drinkMana(currentPlayer.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error drinking mana:', error);
    }
  };

  const handleResolvePendingCanCupSips = async () => {
    if (!currentPlayer || !pendingCanCupSipForCurrentPlayer) return;
    if (hasPendingCanCupFollowUp) return;
    if (hasPendingCanCupReplacementChoice) return;
    try {
      await resolveCanCupSips(currentPlayer.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error resolving pending Can Cup sips:', error);
    }
  };

  const handleResolveCanCupReplacementChoice = async (chosenCardId: string) => {
    if (!currentPlayer || !pendingCanCupReplacementChoiceForCurrentPlayer) return;
    try {
      await resolveCanCupReplacementChoice(currentPlayer.id, chosenCardId);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error resolving Can Cup replacement choice:', error);
    }
  };

  const handleStartGame = async () => {
    if (!canStart) return;
    try {
      await startGame(partyId, party?.status === 'finished');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error starting game:', error);
    }
  };

  const handleLeaveParty = async () => {
    if (!party || !currentPlayer) return;
    try {
      await leaveParty(party.id, currentPlayer.id);
      navigate('/');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Försök igen.');
      console.error('Error leaving party:', error);
    }
  };

  const handleUpdateSettings = async (settings: GameSettings) => {
    await updateGameSettings(settings, partyId);
  };

  if (loading) {
    return (
      <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-[var(--felt)]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--gold)] mx-auto mb-4"></div>
          <p className="text-xl text-purple-100">Hämtar rummet…</p>
        </div>
      </div>
    );
  }

  if (error || !party || !currentPlayer) {
    return (
      <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-[var(--felt)]">
        <div className="text-center">
          <p className="text-xl text-red-400 mb-4">{error || 'Rummet hittades inte.'}</p>
          <button onClick={() => navigate('/')} className="text-purple-400 hover:text-[var(--gold)]">
            Till startsidan
          </button>
        </div>
      </div>
    );
  }

  const props = {
    party,
    currentPlayer,
    isLeader,
    canStart,
    isCurrentTurn,
    onRefreshHand: async () => {
      try { await refreshBlockedHand(currentPlayer.id); }
      catch { setNotice('Kunde inte byta hand. Försök igen.'); }
    },
    onPlayCard: handlePlayCard,
    onTargetSelect: handleTargetSelect,
    onChallengeResolve: handleChallengeResolve,
    onStartGame: handleStartGame,
    onLeaveParty: handleLeaveParty,
    onUpdateSettings: handleUpdateSettings,
    onDrink: handleDrink,
    onOpenPendingChallenge: handleOpenPendingChallenge,
    pendingCanCupSipForCurrentPlayer,
    onResolvePendingCanCupSips: handleResolvePendingCanCupSips,
    onSetReactionChallengeReady: handleSetReactionChallengeReady,
    onPressReactionChallenge: handlePressReactionChallenge,
    onDismissReactionChallengeResults: handleDismissReactionChallengeResults,
    challengeSetupCard,
    onChallengeSetupConfirm: handleChallengeSetupConfirm,
    onChallengeSetupCancel: handleChallengeSetupCancel,
    selectedCard,
    setSelectedCard,
    onGodModeSwapCard: godModeSwapCard,
    pendingCanCupFollowUp: party?.pendingCanCupFollowUp ?? null,
    pendingCanCupReplacementChoice: party?.pendingCanCupReplacementChoice ?? null,
    onResolveCanCupReplacementChoice: handleResolveCanCupReplacementChoice,
  };

  return (
    <div
      data-mode={getMode(gameMode).id}
      className={clsx(
        "game-shell relative",
        "flex flex-col",
        usesArenaLayout && party.status === 'playing' ? "overflow-hidden" : "min-h-[calc(100dvh-var(--sat)-var(--sab))]",
      )}
      style={usesArenaLayout && party.status === 'playing' ? { height: 'calc(var(--app-height, 100dvh) - var(--sat, 0px) - var(--sab, 0px))' } : undefined}
    >
      <Skyline/>
      {notice && <div role="alert" className="fixed inset-x-4 top-14 z-[210] mx-auto max-w-md rounded-xl bg-rose-950 p-3 text-center text-white">{notice}</div>}

      <GameHeader {...props} />
      {gameMode === 'bar'
        ? <Suspense fallback={<p className="text-center p-8">Öppnar baren…</p>}>
            <BarRoom party={party} me={currentPlayer}/>
          </Suspense>
        : gameMode === 'derby' && party.quiz && party.status !== 'waiting'
        ? <QuizBoard key={party.quiz.id} party={party} me={currentPlayer} onRematch={handleStartGame} />
        : party.status !== 'playing' ? <GameStatus {...props} /> : gameMode === 'classic' ? (
        <GameClassicUI {...props} />
      ) : (
        <GameModernUI {...props} />
      )}
    </div>
  );
}
