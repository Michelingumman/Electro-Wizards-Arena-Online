import { useEffect, useRef, useCallback } from 'react';
import { doc, onSnapshot, DocumentSnapshot } from 'firebase/firestore';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { db, serverNow } from '../lib/firebase';
import { invitePath, isRoomCode } from '../utils/party';
import { useGameStore } from '../store/gameStore';
import { Party } from '../types/game';
import { useAuth } from './useAuth';

export function useGameState(partyId: string) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inviteId = params.get('r');
  const code = partyId.replace(/^room-/, '');
  const joinPath = isRoomCode(code) ? invitePath(code, inviteId) : '/';
  const { user, loading: authLoading } = useAuth();
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const {
    setParty,
    setCurrentPlayer,
    setLoading,
    setError,
    reset,
  } = useGameStore();

  const cleanup = useCallback(() => {
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }
  }, []);

  const handlePartyUpdate = useCallback((doc: DocumentSnapshot) => {
    if (!doc.exists() || !user) {
      cleanup();
      navigate(joinPath, { replace: true });
      return;
    }

    const partyData = { ...doc.data(), id: doc.id } as Party;
    if ((inviteId && inviteId !== partyData.inviteId) ||
        (partyData.expiresAt !== undefined && partyData.expiresAt <= serverNow())) {
      cleanup();
      setError('Inbjudan har gått ut. Be värden om en ny länk.');
      setLoading(false);
      return;
    }

    const player = partyData.players.find(p => p.id === user.uid);
    if (!player) {
      cleanup();
      navigate(joinPath, { replace: true });
      return;
    }

    setParty(partyData);
    setCurrentPlayer(player);
    setLoading(false);
  }, [cleanup, navigate, joinPath, inviteId, setError, setLoading, setParty, setCurrentPlayer, user]);

  useEffect(() => {
    if (authLoading) return;
    if (!partyId || !user) {
      navigate(joinPath, { replace: true });
      return;
    }

    const setupSubscription = async () => {
      cleanup();
      reset(); // Clear stale data first
      setLoading(true);
      setError(null);

      try {
        const partyRef = doc(db, 'parties', partyId);

        // Set up real-time updates
        const unsubscribe = onSnapshot(
          partyRef,
          {
            next: handlePartyUpdate,
            error: (error) => {
              console.error('Error fetching party:', error);
              setError('Kunde inte hämta matchen.');
              setLoading(false);
              cleanup();
            }
          }
        );

        unsubscribeRef.current = unsubscribe;
      } catch (error) {
        console.error('Error setting up party subscription:', error);
        setError('Kunde inte ansluta till matchen.');
        setLoading(false);
        cleanup();
      }
    };

    setupSubscription();

    return () => {
      cleanup();
    };
  }, [partyId, user, authLoading, cleanup, setLoading, setError, handlePartyUpdate, reset, navigate, joinPath]);

  return { cleanup };
}
