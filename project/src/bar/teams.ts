export const mascots = [
  'wizard',
  'derby',
  'flame',
  'magic',
  'water',
  'shield',
  'classic',
  'can-cup',
] as const;
export const colors = ['#6bf3ca', '#ffb768', '#ff91cf', '#8edfff', '#c8aeff', '#fd9993'];
export type Member = { id: string; name: string };
export type Squad = { name: string; color: number; icon: number; ids: string[] };
export type Setup = { teams: Squad[]; version: number };
export const names = [
  'Bärsärk',
  'Sista rundan',
  'Redlösa riddarna',
  'Nattugglorna',
  'Skumtomtarna',
  'Baronerna',
];

export function balance(players: Member[], count = 2, old?: Setup): Setup {
  const teams = names.slice(0, count).map((name, i) => ({
    ...(old?.teams[i] ?? { name, color: i, icon: i }),
    ids: players.filter((_, k) => k % count === i).map((p) => p.id),
  }));
  return { teams, version: (old?.version ?? 0) + 1 };
}

export function seat(setup: Setup, uid: string) {
  const team = setup.teams.reduce((a, b) => (a.ids.length <= b.ids.length ? a : b));
  team.ids.push(uid);
  setup.version++;
}

export const canPlay = (s: Setup) => s.teams.every((t) => t.ids.length >= 2);
export function removeSeat(setup: Setup, uid: string) {
  setup.teams.forEach((t) => {
    t.ids = t.ids.filter((id) => id !== uid);
  });
  setup.version++;
}

export type Seating =
  | { type: 'teams'; count: number }
  | { type: 'join'; team: number }
  | { type: 'style'; name: string; color: number; icon: number };

export function seating(s: Setup, players: Member[], uid: string, host: boolean, action: Seating) {
  const own = s.teams.find((t) => t.ids.includes(uid));
  if (!own) throw Error('Du saknar plats.');
  if (action.type === 'teams') {
    if (!host || !Number.isInteger(action.count) || action.count < 2 || action.count > 6)
      throw Error('Värden väljer 2–6 lag.');
    return balance(players, action.count, s);
  }
  if (action.type === 'join') {
    const team = s.teams[action.team];
    if (!team || team === own) throw Error('Välj en annan bar.');
    removeSeat(s, uid);
    team.ids.push(uid);
  } else {
    const name = action.name.trim();
    if (!name || name.length > 20 || !colors[action.color] || !mascots[action.icon])
      throw Error('Ge baren ett namn på 1–20 tecken.');
    if (s.teams.some((t) => t !== own && t.name.toLowerCase() === name.toLowerCase()))
      throw Error('Namnet är upptaget.');
    Object.assign(own, { name, color: action.color, icon: action.icon });
    s.version++;
  }
  return s;
}
