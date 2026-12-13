# Electro Arena · Gränssnitt

En spelare ska snabbt kunna se vems tur det är, vad som går att göra och vad som just hände. Spelreglerna ska alltid gå att öppna utan att någon behöver lämna sitt rum.

## Mobilvyer från speltestet

| Handen i Can Cup | Upplyft kort | Gissa gänget |
| --- | --- | --- |
| ![Fyra kort i solfjäder](bilder/hand.png) | ![Ett kort öppet, tre direkt valbara](bilder/kort.png) | ![Eget svar och uppskattning på mobilen](bilder/gissa.png) |

## Pixeltema

- Jersey 10 ger rubriker, kortkostnader och knappar arkadkänsla. Manrope används för frågor i menyer, kortbeskrivningar och mätvärden. Båda laddas lokalt.
- `src/arcade.css` styr spelens färger, kortsolfjädern och glasen. I `Pixel.tsx` motsvarar ett tecken en pixel. `Skyline.tsx` bygger himlen, borgen och skogen av vektorer.
- Korten i alla tre kortspel använder `ModernCardHand`. Tryck för att läsa, byt med ett tryck på nästa kort. Tryck bredvid, tryck på samma kort eller använd Escape för att fälla ner det. Bara den uttryckliga knappen spelar ett kort.
- `MoveEffects` mäter de synliga spelarnas positioner. En ljus pil går från den som spelade till målet. Senaste kort, spelare och effekt går att läsa efteråt. Rörelse påverkar aldrig reglerna. Vid minskad rörelse visas samma värden direkt.
- `CupMeter` visar återstående mängd, kapacitet och vätskenivå. Första fjärdedelen från botten markeras med rött. Vatten och ännu obekräftade kostnader visas separat.

| Spel | Uttryck | Viktigast i spel |
| --- | --- | --- |
| Classic Duel | Mint och korsade svärd | Runda, poäng och manakostnad |
| Afterski Arena | Isblått och fjäll | Klocka och berusningsgräns |
| Can Cup | Bärnsten och skum | Nivå, vatten och väntande klunkar |
| Gissa gänget | Rosa och två små figurer | Eget svar, gissning och gemensamt resultat |

## Bygg vidare

Återanvänd komponenterna i `src/components/ui`.

- `Button` och `Input` ger formulär samma utseende. Ikoner kommer från Lucide.
- `ArenaDialog` bygger på Radix Dialog. Ange en titel och en funktion för att stänga dialogen. Utelämna funktionen enbart när ett val krävs för att gå vidare. Kontrollera Esc, tangentbordsfokus och återgång till knappen som öppnade dialogen.
- `TurnStatus` visar den aktiva handlingen. `TableMark` ritar varje spels symbol. `RoomRules` delar samma regler mellan lobbyn och spelbordet.
- Ändra spelregler i spelkoden. Låt React läsa matchens tillstånd och skicka vidare spelarens knapptryck. Spara inte lokala animationer eller öppna dialoger som matchdata i Firestore.

Kör `npm run test:local` när utvecklingsmiljön är igång. Granska `test-results/` för startsida, lobby, spelbord, kortdetaljer, utmaning och lagspel. Prova särskilt smala skärmar, långa namn och rum med tio deltagare.

## Arkiverad bildkälla från den tidigare startsidan

Kortmotivet gjordes med det inbyggda bildverktyget ImageGen med den tidigare illustrationen som redigeringsunderlag. Den färdiga bilden är komprimerad till WebP. Följande prompt användes.

```text
Use case: style-transfer. Asset type: premium card game home screen hero photograph, landscape 16:9. The source image is the edit target. Completely reinterpret it as a sophisticated Nordic design studio photograph. Keep ONLY the idea of three overlapping game cards in a gently spread fan, the center card with a lightning bolt. Remove all the scenery, mountains in the background, aurora, drinks, dice, confetti, flourishes, colored borders, spiky rays, cartoon illustration and saturated colors. Replace with this composition: three beautifully made, realistic matte ink-black playing cards with rounded corners, seen from almost straight overhead, resting on a very dark charcoal-green seamless baize surface that falls to near black at the edges. A perfectly centered upright card lies on top of two slightly rotated cards. Precise thin warm champagne gold foil hairline near the perimeter of each card, with tiny understated matching marks in the corners. The front card has just one very crisp, narrow, iconic lightning bolt stamped in soft brushed pale gold foil in a fine circle. The other two feature minimal geometric line art, an elegant small four-point star on the left and a minimalist mountain outline on the right, with a large amount of breathing room. Each symbol visible. Tactile subtle micrograin paper and ultra-fine gilt edges. Directional soft, warm studio light grazing the cards from the upper left brings out the relief of the foil and subtle shadows. Timeless, restrained, high-end editorial product photography, deep charcoal forest green and soft champagne, gently lit but legible on a phone. Keep the whole fan entirely within the central 55 percent of the image width and central 76 percent of its height. Plenty of completely empty shadow around it. No type, letters, numbers, watermark, people or other objects. No glow or colorful effects.
```
