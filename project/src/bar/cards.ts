export const cards = {
  shot: ['Shotclock', 'attack', 'Rivalerna får 20 sekunder att snacka.'],
  mute: ['Tyst servering', 'attack', 'Rivalerna måste svara utan att prata. Hedersregel.'],
  solo: ['Bartenderns val', 'attack', 'Välj en rival som får svara ensam.'],
  peek: ['Tjuvkik', 'attack', 'Se rivalernas röster innan de låser.'],
  fog: ['Imma', 'attack', 'Dölj röstfördelningen för rivalernas kapten.'],
  short: ['Snabbkassa', 'attack', 'Rivalerna har bara 18 sekunder för egna svar.'],
  tip: ['Dricks', 'attack', 'Du får 1 klunk om rivalerna svarar fel.'],
  crowd: ['Folkets val', 'attack', 'Rivalerna måste följa sin omröstning.'],
  mirror: ['Baksmällan', 'counter', 'Skicka tillbaka ett sabotage.'],
  ice: ['Isvatten', 'counter', 'Stoppa ett sabotage.'],
  double: ['Stor stark', 'boost', 'Dubbla era klunkar för rätt svar.'],
  risk: ['All in', 'boost', 'Vinn 4 klunkar för rätt svar. Vid fel tappar ni upp till 2.'],
  phone: ['Ring en fyllekompis', 'boost', 'Be en vän utanför laget om hjälp. Ni får 10 sekunder extra.'],
  swap: ['En till runda', 'boost', 'Byt till en ny quizfråga om dryck.'],
  split: ['Halvnota', 'boost', 'Två felaktiga alternativ stryks.'],
  time: ['Förlängning', 'boost', 'Få 15 extra sekunder att prata.'],
  backup: ['Andra chansen', 'boost', '1 klunk om kaptenen missar men omröstningen var rätt.'],
  chorus: ['Allsång', 'boost', '1 extra klunk om alla röstar rätt.'],
  safe: ['Husets garanti', 'boost', 'Behåll 1 klunk vid fel svar om ni svarat.'],
  speed: ['Snabbtapp', 'boost', '1 extra klunk om ni låser rätt inom 10 sekunder av snacket.'],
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
      (round !== 0 || p !== 'risk'),
  );
  return [pick(attacks), pick(boosts), round % 2 ? 'mirror' : 'ice'];
}
