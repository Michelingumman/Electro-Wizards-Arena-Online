export const cards = {
  shot: ['Shotclock', 'attack', 'Rivalerna får 8 sekunder att snacka i stället för 15.'],
  mute: ['Tyst servering', 'attack', 'Rivalerna måste svara utan att prata. Hedersregel.'],
  solo: ['Bartenderns val', 'attack', 'Välj en rival som får svara ensam.'],
  peek: ['Tjuvkik', 'attack', 'Se rivalernas röster innan de låser.'],
  fog: ['Imma', 'attack', 'Dölj röstfördelningen för rivalernas kapten.'],
  short: ['Snabbkassa', 'attack', 'Rivalerna har bara 6 sekunder för egna svar.'],
  tip: ['Dricks', 'attack', 'Du får 1 poäng om rivalerna svarar fel.'],
  crowd: ['Folkets val', 'attack', 'Rivalerna måste följa sin omröstning.'],
  mirror: ['Baksmällan', 'counter', 'Skicka tillbaka ett sabotage.'],
  ice: ['Isvatten', 'counter', 'Stoppa ett sabotage.'],
  double: ['Stor stark', 'boost', 'Dubbla era poäng för rätt svar.'],
  risk: ['All in', 'boost', 'Få 4 poäng för rätt men förlora 2 vid fel.'],
  phone: ['Ring en fyllekompis', 'boost', 'Be en vän utanför laget om hjälp. Ni får 10 sekunder extra.'],
  swap: ['En till runda', 'boost', 'Byt till en ny quizfråga på samma nivå.'],
  split: ['Halvnota', 'boost', 'Två felaktiga alternativ stryks.'],
  time: ['Förlängning', 'boost', 'Få 15 extra sekunder att prata.'],
  backup: ['Andra chansen', 'boost', '1 poäng om kaptenen missar men omröstningen var rätt.'],
  chorus: ['Allsång', 'boost', '1 extra poäng om alla röstar rätt.'],
  safe: ['Husets garanti', 'boost', 'Behåll 1 poäng vid fel svar om ni svarat.'],
  speed: ['Snabbtapp', 'boost', '1 extra poäng om ni låser rätt inom 5 sekunder av snacket.'],
} as const;
export type Power = keyof typeof cards;
export const powers = Object.keys(cards) as Power[];
export const isAttack = (card?: Power) => card && cards[card][1] === 'attack';
export function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}
export function shuffle<T>(list: T[]) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function deal(quiz: boolean, round: number): Power[] {
  const attacks = powers.filter((p) => isAttack(p));
  const boosts = powers.filter(
    (p) =>
      cards[p][1] === 'boost' &&
      (quiz || !['swap', 'split'].includes(p)) &&
      (round !== 7 || !['risk', 'double'].includes(p)),
  );
  return [pick(attacks), pick(boosts), round % 2 ? 'mirror' : 'ice'];
}
