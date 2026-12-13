# Bar mot bar

[Se hur en match med sex AI-spelare slutade och vad vi ändrade efteråt.](speltest-sex-spelare.md)

[Öppna spelet](https://game.adammichelin.dev/?spel=bar) på varsin mobil. En person skapar rummet och delar länken eller de två siffrorna. Värden väljer 2–6 barer. Ni behöver minst två personer i varje och kan vara upp till 30 totalt.

Tryck på **Byt hit** om ni vill välja lag själva. Under **Ändra** väljer ni namn, färg och maskot. Om värden ändrar antalet lag fördelas alla på nytt.

| Kaptenens kort | Inkommande sabotage | Blindtestet |
| --- | --- | --- |
| ![Baren med tre kort](bilder/bar-start.png) | ![Laget kan försvara sig](bilder/bar-attack.png) | ![Kaptenens hemliga ord](bilder/bar-blind.png) |

## Så vinner ni

Varje lag får en ny kapten varje runda. Kaptenen väljer en fråga åt en annan bar och ett kort till sitt lag. Alla barer spelar samtidigt. När varje lag är redo börjar tiden.

1. Alla låser ett eget svar inom 10 sekunder. När sista svaret kommit in får ni snacka ihop er i 15 sekunder.
2. Kaptenen kan ändra sig och låser lagets svar. Om tiden går ut räknas flest röster. Vid lika gäller det översta av de delade alternativen.
3. Rätt svar ger 2 poäng. Finalen ger 4. På resultatsidan ser ni facit, eventuella bluffar och vem som gissade vad. Vid lika slutresultat delar barerna segern.

En skål är alltid frivillig. Spelet ger poäng för vad ni svarar och vilka kort ni spelar.

| Runda | Vad ni gör |
| --- | --- |
| 1. Uppvärmning | Alla får samma lätta fråga. |
| 2. Bartenderns val | Välj en av tre kategorier, sedan en av tre frågor. Lägg gärna till ett falskt svar. Går det hem får ni 1 poäng extra. |
| 3. Vem i baren? | Välj eller skriv en fråga, rösta om er själva och låt rivalerna gissa vem som fått flest röster. Alla delade förstaplatser godkänns. |
| 4. Två sanningar | Skriv två sanna påståenden och en lögn om er. Motståndarna ska hitta lögnen. Fel gissning ger er 1 bonuspoäng. Ni kan även välja en fråga ur banken. |
| 5. Blindtestet | Välj ord och två extra förbjudna ord. Motståndarlagets kapten beskriver ordet på 20 sekunder. Lagets röster avgör direkt. |
| 6. Sabotagequiz | Välj från nya frågor på medelnivå. Försök sätta dit en annan bar med ett sabotage. |
| 7. Hur många? | Rösta ja eller nej på en egen eller föreslagen fråga. Motståndarna gissar antalet ja. |
| 8. Sista beställningen | Gemensam svår fråga, slutnota och utmärkelser. Värden kan välja revansch eller byta lag. |

Varje bar får samma korthand per runda. Tryck på ett kort för att läsa effekten. Välj ett annat, tryck bredvid eller tryck igen för att fälla ner det. Ett sabotage går till den utpekade rivalen. Ett förstärkningskort påverkar det egna laget. Motkort används först när någon attackerar. Varje bar har två försvar under hela matchen. Blindtestet saknar kort. Tystnad, muntliga ledtrådar och hjälp från en vän följer hedersregler.

## Om någon försvinner

Ladda om i samma webbläsare med samma adress för att återansluta. Om ni väntar på en kapten kan värden fylla i saknade val efter 12 sekunder. Vid personfrågor behövs minst en röst från varje lag. Efter 45 sekunder kan även andra spelare hjälpa matchen vidare. Om någon lämnar så att en bar blir ensam återgår alla till lobbyn. När sista personen lämnar frigörs koden.

Använd smeknamn och hitta gärna på historier. Rumskoder och dolda vyer är inga sekretesskydd. Firestore-reglerna i projektet medger offentlig läsning och skrivning för inloggade användare. Personomröstningar lagrar löpande summor och vilka som röstat. Det går att dra slutsatser av dem. Vanliga quizsvar visas med namn. Fritext och facit ligger i spelrummets dokument. Ingen bör skriva känsliga uppgifter. Nästa runda byter ut de tidigare frågorna och svaren mot en poängrad.

## Innehåll och test

Fem kategorier har 42 faktapar var. Varje faktapar ger två olika frågeriktningar. Salongsberusad har 14 problemtyper med sex uppsättningar tal. Totalt 504 frågor i [bank.ts](../src/bar/bank.ts). Ett serverat faktapar återkommer inte i samma match. Svårighetsgraderna är uppskattningar. Egna påståenden och bluffar får sällskapet bedöma.

Drink- och ölfrågorna utgår bland annat från [IBA:s recept](https://iba-world.com/cocktails/all-cocktails/) och [CraftBeer.coms stilguide](https://www.craftbeer.com/beer/beer-styles-guide). Musikexempel kan jämföras med Official Charts för [ABBA](https://www.officialcharts.com/chart-news/abbas-official-top-20-biggest-songs__26113/) och [Queen](https://www.officialcharts.com/chart-news/queens-official-top-20-most-streamed-songs__33530/). Frågorna är formulerade för spelet.

[Sociala rundor](../src/bar/social.ts) innehåller 60 vem-frågor, 40 hur-många-frågor och 50 ord med tre fasta och fyra valbara tabuord. [Kortleken](../src/bar/cards.ts) innehåller 20 specialkort.

Kör `npm test` i project. [Mobiltestet](../tests/bar.spec.ts) kör hela matchen med fyra webbläsarsessioner. [Belastningstestet](../tests/barLoad.spec.ts) skickar röster från 30 separata klienter till den lokala emulatorn. En livekväll med 30 spelare återstår att prova.

## Pixelbaren

[Spelbilden](../src/bar/pub.png) skapades med inbyggda ImageGen för den här spelvyn. Den slutliga instruktionen var följande.

```text
Use case: original game environment art. A panoramic 3:1 wide pixel-art BACKGROUND banner asset for a Swedish night pub party game. Only the illustration, immersive edge to edge. Classic beautifully art-directed 16-bit pixel art game sprite environment, chunky precise, restrained palette, visible pixel clusters and hard pixel edges, sophisticated whimsical Nordic fantasy arcade, violet midnight indigo shadows #15122d. Camera straight at a polished wooden pub counter, perfectly centered, middle 65% vertical band is focal point, will be cropped at top and bottom. Cozy amber lantern at left and turquoise hanging lamp at right, curving stone half arch framing the shelves, dark shelves with neatly spaced colorful small bottles. In the center behind the counter a charming tiny original purple hooded wizard bartender with black face and two glowing golden rectangular eyes, mint scarf, a floppy bent hat, wiping a beer mug with a cloth. Two large distinct frothy golden beer steins sit on opposite sides of the counter. Dramatic split lighting, warm honey gold light coming from left, turquoise from right, rich purple shadows, walnut and copper. A few tasteful gleaming square sparks. Crisp and legible even shrunk to 360x120 pixels. Keep the wizard small enough to fit in the safe center stripe. No people besides this original fantasy bartender, no typography, no text, no labels, no numbers, no signs, no UI, no grids, no gradients, no paint or blur, no border, no brand.
```
