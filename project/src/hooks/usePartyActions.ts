import { useCallback } from 'react';
import { doc, runTransaction, deleteField } from 'firebase/firestore';
import { auth, db, serverNow } from '../lib/firebase';
import { Party, Player, GameMode, GameSettings } from '../types/game';
import { generateInitialCards } from '../utils/cardGeneration';
import { classicAfterDeparture } from '../utils/matchRules';
import { generatePartyCode } from '../utils/party';
import { GAME_CONFIG } from '../config/gameConfig';

export const defaults: GameSettings = {
  maxMana: GAME_CONFIG.MAX_MANA,
  manaDrinkAmount: GAME_CONFIG.MANA_DRINK_AMOUNT,
  initialMana: GAME_CONFIG.INITIAL_MANA,
  drunkThreshold: GAME_CONFIG.DRUNK_THRESHOLD,
  manaIntakeDecayRate: GAME_CONFIG.MANA_INTAKE_DECAY_RATE,
  drunkTimeLimitSeconds: GAME_CONFIG.DRUNK_TIME_LIMIT_SECONDS,
  canCupSipsPerCan: GAME_CONFIG.CAN_CUP_SIPS_PER_CAN,
  canCupCansToWin: GAME_CONFIG.CAN_CUP_LIMIT,
  classicRounds: GAME_CONFIG.CLASSIC_ROUNDS,
};

type Identity = Pick<Player, 'id' | 'name'>;

function createPlayer({ id, name }: Identity, mode: GameMode, isLeader: boolean, settings = defaults): Player {
  return {
    id, name, isLeader,
    mana: settings.initialMana, score: 0, manaIntake: 0, drunkSeconds: 0, isDrunk: false,
    cards: generateInitialCards(mode),
    ...(mode === 'can-cup' && {
      canCup: { sipsLeft: settings.canCupSipsPerCan ?? GAME_CONFIG.CAN_CUP_SIPS_PER_CAN, waterSips: 0, emptyCans: 0 },
    }),
  };
}

function requireHost(party: Party) {
  if (auth.currentUser?.uid !== party.leaderId) throw new Error('Bara värden kan göra det.');
}

const clearActions = {
  pendingChallenge: null, pendingCanCupSips: null,
  pendingCanCupFollowUp: null, pendingCanCupReplacementChoice: null,
};

export function usePartyActions() {
  const createParty = useCallback(async (player: Identity, gameMode: GameMode = 'classic') => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const code = generatePartyCode();
      const ref = doc(db, 'parties', 'room-' + code);
      const created = await runTransaction(db, async tx => {
        if ((await tx.get(ref)).exists()) return false;
        const party: Omit<Party, 'id'> = {
          code, gameMode, status: 'waiting', leaderId: player.id, currentTurn: player.id,
          players: [createPlayer(player, gameMode, true)], settings: defaults,
          expiresAt: serverNow() + 7 * 86400000,
        };
        tx.set(ref, party);
        return true;
      });
      if (created) return ref.id;
    }
    throw new Error('Kunde inte hitta en ledig kod. Försök igen.');
  }, []);

  const joinParty = useCallback(async (partyId: string, player: Identity) => {
    const ref = doc(db, 'parties', partyId);
    await runTransaction(db, async tx => {
      const party = (await tx.get(ref)).data() as Party | undefined;
      if (!party) throw new Error('Rummet finns inte längre.');
      if (party.players.some(p => p.id === player.id)) return;
      if (party.status !== 'waiting') throw new Error('Matchen har redan startat.');
      if (party.players.length >= GAME_CONFIG.MAX_PLAYERS) throw new Error('Rummet är fullt.');
      if (party.players.some(p => p.name.trim().toLowerCase() === player.name.toLowerCase())) {
        throw new Error('Namnet är upptaget. Välj ett annat smeknamn.');
      }
      const joined = createPlayer(player, party.gameMode ?? 'classic', false, party.settings);
      tx.update(ref, { players: [...party.players, joined] });
    });
    return partyId;
  }, []);

  const startGame = useCallback(async (partyId: string, rematch = false) => {
    const ref = doc(db, 'parties', partyId);
    await runTransaction(db, async tx => {
      const party = (await tx.get(ref)).data() as Party;
      requireHost(party);
      if (party.status !== (rematch ? 'finished' : 'waiting')) throw new Error('Matchen har redan startat.');
      if (party.players.length < GAME_CONFIG.MIN_PLAYERS_TO_START) throw new Error('Minst två spelare behövs.');
      const players = party.players.map(p =>
        createPlayer(p, party.gameMode ?? 'classic', p.id === party.leaderId, party.settings));
      const first = players[Math.floor(Math.random() * players.length)];
      tx.update(ref, {
        ...clearActions, players, currentTurn: first.id, status: 'playing', turnsPlayed: 0,
        winner: null, lastAction: deleteField(), drunkTimerLastSyncedAt: serverNow(),
      });
    });
  }, []);

  const leaveParty = useCallback(async (partyId: string, playerId: string) => {
    const ref = doc(db, 'parties', partyId);
    await runTransaction(db, async tx => {
      const party = (await tx.get(ref)).data() as Party | undefined;
      if (!party || playerId !== auth.currentUser?.uid) return;
      const index = party.players.findIndex(p => p.id === playerId);
      if (index < 0) return;
      const players = party.players.filter(p => p.id !== playerId);
      if (!players.length) {
        tx.delete(ref);
        return;
      }
      if (party.leaderId === playerId) players[0].isLeader = true;
      const leaderId = players.find(p => p.isLeader)?.id ?? players[0].id;
      const challenge = party.pendingChallenge;
      const interrupted = party.currentTurn === playerId || challenge?.duelistOneId === playerId ||
        challenge?.duelistTwoId === playerId || party.pendingCanCupFollowUp?.responderId === playerId;
      const pendingSips = { ...party.pendingCanCupSips };
      delete pendingSips[playerId];
      const waiting = players.length < 2;
      if (waiting || interrupted) {
        const owner = players.find(p => p.id === party.currentTurn);
        const choice = party.pendingCanCupReplacementChoice;
        if (owner && choice) owner.cards[choice.cardSlotIndex] = choice.options[0];
      }
      tx.update(ref, {
        players, leaderId,
        currentTurn: party.currentTurn === playerId ? players[index % players.length].id : party.currentTurn,
        ...(!waiting && party.status === 'playing' && party.gameMode === 'classic'
          ? classicAfterDeparture(party, players, index) : {}),
        ...(interrupted || waiting ? clearActions : {}),
        pendingCanCupSips: waiting ? null : pendingSips,
        ...(waiting ? { status: 'waiting', winner: null, lastAction: deleteField() } : {}),
      });
    });
  }, []);

  const updateGameSettings = useCallback(async (settings: GameSettings, partyId: string) => {
    const ref = doc(db, 'parties', partyId);
    await runTransaction(db, async tx => {
      const party = (await tx.get(ref)).data() as Party;
      requireHost(party);
      if (party.status !== 'waiting') throw new Error('Inställningarna är låsta under matchen.');
      tx.update(ref, { settings: { ...defaults, ...party.settings, ...settings } });
    });
  }, []);

  return { createParty, joinParty, startGame, leaveParty, updateGameSettings };
}
