import { useEffect, useRef, useCallback } from 'react';
import { doc, onSnapshot, DocumentSnapshot } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/firebase';
import { useGameStore } from '../store/gameStore';
import { Party } from '../types/game';
import { useAuth } from './useAuth';

export function useGameState(partyId: string) {
  const navigate = useNavigate();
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
    if (!doc.exists()) {
      cleanup();
      setError('Rummet finns inte längre.');
      navigate('/');
      return;
    }

    if (!user) {
      cleanup();
      setError('Du behöver ansluta igen.');
      navigate('/');
      return;
    }

    const partyData = { ...doc.data(), id: doc.id } as Party;

    const player = partyData.players.find(p => p.id === user.uid);
    if (!player) {
      cleanup();
      setError('Du är inte med i rummet.');
      navigate('/');
      return;
    }

    setParty(partyData);
    setCurrentPlayer(player);
    setLoading(false);
  }, [cleanup, navigate, setError, setLoading, setParty, setCurrentPlayer, user]);

  useEffect(() => {
    if (authLoading) return;
    if (!partyId || !user) {
      navigate('/', { replace: true });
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
  }, [partyId, user, authLoading, cleanup, setLoading, setError, handlePartyUpdate, reset, navigate]);

  return { cleanup };
}
