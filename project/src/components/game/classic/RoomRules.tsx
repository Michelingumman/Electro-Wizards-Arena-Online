import { getMode } from '../../../config/modes';
import { defaults } from '../../../hooks/usePartyActions';
import type { Party } from '../../../types/game';

function roomRules(party: Party) {
  const { id } = getMode(party.gameMode);
  const settings = { ...defaults, ...party.settings };
  const minutes = (settings.drunkTimeLimitSeconds ?? 600) / 60;
  const tie = 'Vid lika vinner lägst berusning, sedan mest mana.';
  if (id === 'bar') return {
    summary: '8 rundor + bonus · 2–6 barer · Flest klunkar vinner',
    tips: [
      'Fyll lagets glas. Rätt svar ger 2 klunkar. En lyckad bluff ger 1 extra.',
      'Frågelådan öppnar i 60 sekunder. Skriv en fråga eller passa. När alla är klara börjar matchen direkt.',
      'Upp till tre frågor dyker upp som bonus. Övriga lag röstar på skribenten. Rätt namn ger 2 klunkar. Skribentens lag får 1 per lurad bar, högst 2. Vid lika avgör kaptenens röst om den finns bland toppnamnen, annars det översta av dem.',
      'På quiz har ni 25 sekunder att gissa själva och 30 att snacka ihop er. Kaptenen låser och byts varje runda. Spela kort för att ändra oddsen. Ni har två försvar.',
      'På personfrågor röstar ni om er själva. Rivalen gissar resultatet. I Snacka runt beskriver kaptenen ordet utan att säga det eller de tre förbjudna orden.',
      'När rösterna avgör vinner flest röster. Vid lika gäller det översta av de delade svaren.',
      'I Snapsramsan tar en kompis tid på din mobil från första ordet till ”Skål!”. Snabbaste laget får 3 klunkar i lagets glas. I finalen ändras måltiden mellan matcher. Minst tidsfel ger 4. Övriga lag med ett resultat får 1. Vid olika lagstorlek jämförs snittet.',
      'Bordsskål efter runda 2, 5 och 8. Bekräfta en klunk på din mobil efter skålen. Din egen nota är separat från lagets glas.',
    ],
  };
  if (id === 'derby') return {
    summary: '5 frågor · Närmast får poäng',
    tips: [
      'Svara ja eller nej. Gissa hur många som svarar ja, inklusive dig.',
      'När alla har svarat visas antalet ja. Alla som är närmast får 1 poäng.',
      'I lagspel vinner det lag vars snitt är närmast. Bara siffran på skärmen avrundas.',
    ],
  };
  if (id === 'classic') {
    return {
      summary: `${settings.classicRounds} ${settings.classicRounds === 1 ? 'runda' : 'rundor'} · Flest poäng vinner`,
      tips: [
        'Du får 1 poäng per mana du tar från andra eller per steg du höjer deras berusning. Max 4 per drag.',
        'En vunnen duell ger 4 poäng.',
        tie,
      ],
    };
  }
  if (id === 'afterski') {
    return {
      summary: `Lägst tid vinner när någon når ${minutes} ${minutes === 1 ? 'minut' : 'minuter'}`,
      tips: [
        `Din klocka går från ${+(settings.drunkThreshold * .8).toFixed(2)} i berusning. Under gränsen står den still.`,
        'En manadryck höjer både mana och berusning. Berusningen sjunker med tiden.',
        tie,
      ],
    };
  }
  return {
    summary: `Varje burk har ${settings.canCupSipsPerCan} ${settings.canCupSipsPerCan === 1 ? 'klunk' : 'klunkar'}`,
    tips: [
      `Först till ${settings.canCupCansToWin} ${settings.canCupCansToWin === 1 ? 'tom burk' : 'tomma burkar'} förlorar.`,
      'Spara upp till 5 vatten för att skydda dig mot träffar och kortkostnader.',
      'Bekräfta dina klunkar innan du spelar vidare. Alla värden är digitala.',
    ],
  };
}

export function RuleSummary({ party }: { party: Party }) {
  return <span>{roomRules(party).summary}</span>;
}

export function RuleList({ party }: { party: Party }) {
  const { tips } = roomRules(party);
  return <ul className="grid list-disc gap-2 pl-4 text-sm leading-relaxed text-white/80 marker:text-[var(--mode)]">
    {tips.map(tip => <li key={tip}>{tip}</li>)}
  </ul>;
}
