import { GAME_CONFIG } from '../config/gameConfig';
import { isAfterskiMode, Party, Player } from '../types/game';

export function classicStandings(players: Player[]) {
  return [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)
    || a.manaIntake - b.manaIntake || b.mana - a.mana);
}

export function classicTurn(party: Party, players: Player[], points: number, scorerId: string): Partial<Party> {
  const scorer = players.find(p => p.id === scorerId);
  if (scorer) scorer.score = (scorer.score ?? 0) + Math.min(4, Math.floor(points + 1e-8));
  return classicResult(party, players, (party.turnsPlayed ?? 0) + 1);
}

// At most one extra turn belongs to each player immediately before the current seat.
export function classicAfterDeparture(party: Party, players: Player[], leavingSeat: number): Partial<Party> {
  const count = party.players.length;
  const played = party.turnsPlayed ?? 0;
  const active = party.players.findIndex(p => p.id === party.currentTurn);
  const distance = (active - leavingSeat + count) % count;
  const extraTurn = distance > 0 && distance <= played % count;
  return classicResult(party, players, played - Math.floor(played / count) - Number(extraTurn));
}

function classicResult(party: Party, players: Player[], turnsPlayed: number): Partial<Party> {
  const rounds = party.settings?.classicRounds ?? GAME_CONFIG.CLASSIC_ROUNDS;
  if (turnsPlayed < rounds * players.length) return { turnsPlayed };
  const [first, second] = classicStandings(players);
  const tie = second && (first.score ?? 0) === (second.score ?? 0) && first.manaIntake === second.manaIntake && first.mana === second.mana;
  return { turnsPlayed, status: 'finished', winner: tie ? null : first.id };
}

export function afterskiStandings(players: Player[]) {
  return [...players].sort((a, b) => (a.drunkSeconds ?? 0) - (b.drunkSeconds ?? 0)
    || a.manaIntake - b.manaIntake || b.mana - a.mana);
}

export function afterskiResult(party: Party, players: Player[]): Partial<Party> {
  if (!isAfterskiMode(party.gameMode)) return {};
  const limit = party.settings?.drunkTimeLimitSeconds ?? GAME_CONFIG.DRUNK_TIME_LIMIT_SECONDS;
  if (!players.some(p => (p.drunkSeconds ?? 0) >= limit)) return {};
  const [first, second] = afterskiStandings(players);
  const tie = second && first.drunkSeconds === second.drunkSeconds && first.manaIntake === second.manaIntake && first.mana === second.mana;
  return { status: 'finished', winner: tie ? null : first.id };
}

// Settle elapsed time before changing intake, including when several moves fall between ticks.
export function clockUpdate(party: Party, now: number): Partial<Party> {
  if (party.status !== 'playing' || party.gameMode === 'can-cup') return {};
  const since = party.drunkTimerLastSyncedAt ?? now;
  const elapsed = Math.max(0, now - since) / 1000;
  const decay = (party.settings?.manaIntakeDecayRate ?? GAME_CONFIG.MANA_INTAKE_DECAY_RATE) / 60;
  const threshold = (party.settings?.drunkThreshold ?? GAME_CONFIG.DRUNK_THRESHOLD) * 0.8;
  const limit = party.settings?.drunkTimeLimitSeconds ?? GAME_CONFIG.DRUNK_TIME_LIMIT_SECONDS;
  const durations = party.players.map(p => {
    if (!isAfterskiMode(party.gameMode) || p.manaIntake < threshold) return 0;
    return decay > 0 ? Math.min(elapsed, (p.manaIntake - threshold) / decay) : elapsed;
  });
  // Stop every clock at the first finish, even if a background tab woke up late.
  const windowSeconds = party.players.reduce((end, p, i) => {
    const remaining = Math.max(0, limit - (p.drunkSeconds ?? 0));
    return durations[i] >= remaining && isAfterskiMode(party.gameMode) ? Math.min(end, remaining) : end;
  }, elapsed);
  const players = party.players.map((p, i) => {
    const manaIntake = Math.max(0, p.manaIntake - decay * windowSeconds);
    const drunkSeconds = (p.drunkSeconds ?? 0) + Math.min(durations[i], windowSeconds);
    return { ...p, manaIntake, drunkSeconds, isDrunk: manaIntake >= threshold };
  });
  return { players, drunkTimerLastSyncedAt: Math.max(since, now), ...afterskiResult(party, players) };
}
