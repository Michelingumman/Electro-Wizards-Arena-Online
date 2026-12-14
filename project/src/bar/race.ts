// Times in hundredths of a second, matching the display on every phone.
export const TARGET = 300;
export const LIMIT = 1500;
export const CHANT_MIN = 100; // Ignore an accidental double tap at the start of the chant.
export const WINDOW_MS = 90000;
export const seconds = (value: number) => (value / 100).toFixed(2).replace('.', ',') + ' s';
export type Times = Record<string, number>;
export function raceTotals(ids: string[], times: Times, precision: boolean) {
  let total = 0,
    done = 0;
  for (const id of ids) {
    const time = times[id] ?? LIMIT;
    if (time < LIMIT) done++;
    total += precision ? Math.abs(time - TARGET) : time;
  }
  return { total, done, average: total / ids.length };
}
export function rankRace(entries: ReturnType<typeof raceTotals>[], precision: boolean) {
  const best = Math.min(...entries.map((t) => t.average));
  return entries.map((t) => (!t.done ? 0 : t.average === best ? (precision ? 4 : 3) : 1));
}
