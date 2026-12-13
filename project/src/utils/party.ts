import { GAME_CONFIG } from '../config/gameConfig';

// A random permutation lets us try every code once, even when only one is free.
export function partyCodes(): string[] {
  const length = GAME_CONFIG.PARTY_CODE_LENGTH;
  const codes = Array.from({ length: 10 ** length }, (_, i) => String(i).padStart(length, '0'));
  for (let i = codes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [codes[i], codes[j]] = [codes[j], codes[i]];
  }
  return codes;
}

// Never shorten a legacy invitation to a different room's two-digit code.
export function isRoomCode(code: string) {
  return /^\d+$/.test(code) && (code.length === GAME_CONFIG.PARTY_CODE_LENGTH || code.length === 5);
}

export function invitePath(code: string, inviteId?: string | null) {
  const params = new URLSearchParams({ kod: code });
  if (inviteId) params.set('r', inviteId);
  return '/?' + params;
}

// Keep existing sessions on their original host. Only shared invitations change domains.
export function inviteUrl(origin: string, code: string, inviteId?: string | null) {
  const publicOrigin = origin === 'https://earena.web.app' || origin === 'https://earena.firebaseapp.com'
    ? 'https://game.adammichelin.dev'
    : origin;
  return publicOrigin + invitePath(code, inviteId);
}
