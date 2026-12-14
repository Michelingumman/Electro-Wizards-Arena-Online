import { useCallback } from 'react';
import { balance, seat, removeSeat, canPlay } from '../bar/teams';
import { doc, runTransaction, deleteField } from 'firebase/firestore';
import { auth, db, serverNow } from '../lib/firebase';
import { Party, Player, GameMode, GameSettings } from '../types/game';
import { generateInitialCards } from '../utils/cardGeneration';
import { classicAfterDeparture } from '../utils/matchRules';
import { roomLimit } from '../config/modes';
import { questionId, quizMove, quizRounds, startQuiz, type QuizMove } from '../utils/quiz';
import { isRoomCode, partyCodes } from '../utils/party';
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
    cards: mode === 'derby' || mode === 'bar' ? [] : generateInitialCards(mode),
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

function expired(party: Party) {
  return party.expiresAt !== undefined && party.expiresAt <= serverNow();
}

function renew() {
  return serverNow() + GAME_CONFIG.PARTY_LIFETIME_MS;
}

export function usePartyActions() {
  const createParty = useCallback(async (player: Identity, gameMode: GameMode = 'classic') => {
    const codes = partyCodes();
    const inviteId = crypto.randomUUID().slice(0, 8);
    // Usually one read. Batch the retries to avoid 100 round trips near capacity.
    for (let size = 1; codes.length; size = Math.min(size * 2, 16)) {
      const batch = codes.splice(0, size);
      const partyId = await runTransaction(db, async tx => {
        const rooms = await Promise.all(batch.map(code => tx.get(doc(db, 'parties', 'room-' + code))));
        const index = rooms.findIndex(room => !room.exists() || expired(room.data() as Party));
        if (index < 0) return null;
        const party: Omit<Party, 'id'> = {
          code: batch[index], inviteId, gameMode, status: 'waiting', leaderId: player.id, currentTurn: player.id,
          players: [createPlayer(player, gameMode, true)], settings: defaults,
          ...(gameMode === 'bar' && { seating: balance([player]) }),
          expiresAt: renew(),
        };
        tx.set(rooms[index].ref, party);
        return rooms[index].id;
      });
      if (partyId) return { partyId, inviteId };
    }
    throw new Error('Alla rumskoder är upptagna. Försök igen om en stund.');
  }, []);

  const joinParty = useCallback(async (code: string, player: Identity, inviteId?: string | null, barAccepted = false) => {
    if (!isRoomCode(code)) throw new Error('Skriv två siffror.');
    const ref = doc(db, 'parties', 'room-' + code);
    return runTransaction(db, async tx => {
      const party = (await tx.get(ref)).data() as Party | undefined;
      if (!party || party.code !== code) throw new Error('Hittar inte rum ' + code + '. Kontrollera koden med värden.');
      if (expired(party) || (inviteId && inviteId !== party.inviteId)) {
        throw new Error('Inbjudan har gått ut. Be värden om en ny länk.');
      }
      const room = { partyId: ref.id, inviteId: party.inviteId };
      if (party.players.some(p => p.id === player.id)) return room;
      if (party.status !== 'waiting') throw new Error('Matchen har redan startat.');
      if (party.players.length >= roomLimit(party.gameMode)) throw new Error('Rummet är fullt.');
      if (party.players.some(p => p.name.trim().toLowerCase() === player.name.toLowerCase())) {
        throw new Error('Namnet är upptaget. Välj ett annat smeknamn.');
      }
      // Return before seating a guest. Recheck the invitation and capacity on acceptance.
      if (party.gameMode === 'bar' && !barAccepted) return { ...room, confirmBar: true };
      const joined = createPlayer(player, party.gameMode ?? 'classic', false, party.settings);
      const seating = party.seating;
      if (seating) seat(seating, joined.id);
      tx.update(ref, { players: [...party.players, joined], expiresAt: renew(), ...(seating && {seating}) });
      return room;
    }, { maxAttempts: 12 });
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
      if (party.gameMode === 'derby') {
        const count = party.settings?.teamCount ?? 0;
        if (!rematch && players.length < count) throw new Error('Vänta på fler spelare.');
        tx.update(ref, { players, status: 'playing', expiresAt: renew(),
          quiz: startQuiz(players, Math.min(players.length, count)) });
        return;
      }
      const first = players[Math.floor(Math.random() * players.length)];
      tx.update(ref, {
        ...clearActions, players, currentTurn: first.id, status: 'playing', turnsPlayed: 0, expiresAt: renew(),
        winner: null, lastAction: deleteField(), drunkTimerLastSyncedAt: serverNow(),
      });
    });
  }, []);

  const playQuiz = useCallback(async (partyId: string, expected: string, move: QuizMove) => {
    const ref = doc(db, 'parties', partyId);
    await runTransaction(db, async tx => {
      const room = (await tx.get(ref)).data() as Party | undefined;
      const uid = auth.currentUser?.uid;
      if (!uid || !room?.quiz || room.status !== 'playing' || questionId(room.quiz) !== expected) {
        throw new Error('Frågan har redan ändrats.');
      }
      const quiz = quizMove(room.quiz, move, uid, room.leaderId === uid, room.players);
      tx.update(ref, { quiz, status: quiz.result && quiz.round === quizRounds ? 'finished' : 'playing' });
    }, { maxAttempts: 12 });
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
      if (party.gameMode === 'bar' && party.seating) {
        const seating = party.seating;
        const i = seating.teams.findIndex(t => t.ids.includes(playerId));
        const position = seating.teams[i]?.ids.indexOf(playerId) ?? -1;
        removeSeat(seating, playerId);
        const bar = party.bar;
        if (bar && canPlay(seating) && position >= 0) {
          const { departure, final } = await import('../bar/engine');
          const { readVotes } = await import('../bar/ballots');
          readVotes(bar, seating, party.barVotes);
          departure(bar, seating, players, playerId, i, position, serverNow());
          tx.update(ref, { players, leaderId, currentTurn: leaderId, seating, bar, barVotes: [],
            status: final(bar) && bar.stage === 'result' ? 'finished' : 'playing' });
        } else {
          tx.update(ref, {players, leaderId, currentTurn: leaderId, seating, bar:null, barVotes:[],
            barHistory:bar?.history ?? party.barHistory ?? null, status:'waiting'});
        }
        return;
      }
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
        ...(waiting ? { status: 'waiting', quiz: null, winner: null, lastAction: deleteField() } : {}),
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

  return { createParty, joinParty, playQuiz, startGame, leaveParty, updateGameSettings };
}
