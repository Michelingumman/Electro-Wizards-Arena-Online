import { getMode } from '../../../config/modes';
import { defaults } from '../../../hooks/usePartyActions';
import type { Party } from '../../../types/game';

function roomRules(party: Party) {
  const { id } = getMode(party.gameMode);
  const settings = { ...defaults, ...party.settings };
  const minutes = (settings.drunkTimeLimitSeconds ?? 600) / 60;
  const tie = 'Vid lika vinner lägst berusning, sedan mest mana.';
  if (id === 'bar') return {
    summary: '8 rundor · 2–6 barer · Flest poäng vinner',
    tips: [
      'Ni spelar samtidigt. Kaptenen väljer vad nästa bar får och låser ert svar. Ny kapten varje runda.',
      'Rösta själv i 10 sekunder. Prata sedan i 15. Vid timeout gäller flest röster, översta alternativet vid lika. Inga svar ger noll.',
      'Rätt ger 2 poäng, i finalen 4. En lyckad bluff ger 1 extra. Välj ett spelkort per runda. Försvara er mot sabotage två gånger per match.',
      'Vid personfrågor röstar ni om er själva först. Alla delade förstaplatser godkänns. I blindtestet beskriver kaptenen ordet utan att säga det eller de förbjudna orden.',
      'Använd smeknamn och skriv inget känsligt. Alla skålar är frivilliga. Alkoholfritt går lika bra.',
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
