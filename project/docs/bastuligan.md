# Bastuligan

Någon har just sålt in soffan som en norsk fjällstuga med sjöutsikt. Nu ligger en bild på en soffkudde i albumet med texten ”Fyra stjärnor på HyttAdvisor”. Var det en del av spelet? Vem gick på det?

Bastuligan är en lek för 3–12 kompisar med varsin mobil. Spelet pågår i bakgrunden av en hemmafest. Låt det gå en stund mellan uppdragen. Det roliga är när ni inser att ett märkligt samtal i köket för en timme sedan var planerat.

[Öppna provversionen fram till 28 december 2026](https://earena--bastuligan-2byg1esn.web.app/bastuligan) eller öppna `/bastuligan` lokalt. Välj **Provspela själv** för att testa med Liv, Axel och Signe. I provspelet stannar spåren på din enhet och försvinner när du laddar om.

<img src="bilder/bastuligan-uppdrag.png" width="290" alt="Tre hemliga uppdrag framför en pixelstuga i norrsken"> <img src="bilder/bastuligan-album.png" width="290" alt="Ett fotospår och tre möjliga uppdrag i albumet">

## Så ser en kväll ut

1. **Samla ligan.** Värden skapar kvällen och delar hela länken med gänget. Vänta in alla och tryck på **Tänd bastun**. Kom tillbaka från samma mobil och webbläsare via länken om du stänger fliken.
2. **Läs dina tre kort.** Alla får ett ur varje kategori. Skål handlar om drycker, tal och visor. Hytta handlar om att förvandla rummet till en fjällstuga. Bus handlar om att få andra att spela med utan att fatta varför. Det finns 42 uppdrag. Du får byta ett kort under kvällen. Dölj kortet när någon kikar över axeln.
3. **Lämna ett spår.** När du klarat ett uppdrag, lägg in ett foto av en pryl eller en kort ledtråd. Det går också att kombinera dem. Varje spår ger 2 poäng. Gänget litar på att du gjort uppdraget.
4. **Spela detektiv.** Varje spår visar tre uppdrag i samma kategori. Ett är äkta. Du får en gissning och 1 poäng om du har rätt. Du har också ett enda hjärta att ge till kvällens roligaste spår. Du kan flytta hjärtat fram till finalen.
5. **Höj värmen tillsammans.** Pixelbrasan växer för varje spår. Vid 40°, 70° och 100° öppnas en ny skål i stugan. Läs upp den när gänget är samlat. Tre skålar lottas bland nio. I *Dålig täckning* håller värden tal på väg genom norska fjällen. När någon ropar ”tunnel!” fortsätter talet som pantomim tills nästa tunnel.
6. **Avslöja ligan.** Värden går till **Ligan → Dags för final** när det passar. Gissningarna låses och facit öppnas i albumet. Läs ledtrådarna högt, låt de inblandade berätta och se vilka som lyckades lura er. Högst poäng blir bastuboss. Flest hjärtan sammanlagt ger Guldsleven. Delad seger gäller vid lika resultat.

Värmen börjar på 20° och når 100° när det finns två spår per person i snitt. Med sex spelare öppnas skålarna vid 3, 8 och 12 spår. Det går att avsluta efter det första spåret.

## Bilder och länkar

- Dela länken med personer du litar på. Alla som har hela länken har nyckeln till kvällens innehåll. Undvik känsliga bilder. Fråga alla på bilden först och håll kameran utanför bastu och omklädningsrum.
- Du och värden kan radera ditt spår i albumet, även efter finalen. Då försvinner också röster och poäng för spåret. Om en gäst lämnar via kugghjulet försvinner gästens bidrag och gissningar.
- **Värden behöver välja kugghjulet → Radera kvällen → Radera allt** före provlänkens slut. Finalen och provlänkens utgång raderar inga bilder. Bilder som andra sparat separat ligger kvar hos dem.

## Teknisk avgränsning

I prototypen används Firebase Auth och Firestore. Mobilen skapar en JPEG-kopia på högst 600 pixlar längs längsta sidan. Speldata och varje bild krypteras separat med AES-GCM före uppladdning. Dokumentets id ingår som autentiserad data. Nyckeln ligger i URL-fragmentet och sparas inte i rumsdokumentet. Borttagna bilder raderas i samma transaktion som albumet uppdateras.

Nuvarande regler ger offentlig läsåtkomst till krypterad data och tillåter inloggade klienter att ändra eller radera dokument. Spelregler, roller och hemliga kort hanteras i klienten. En deltagare med nyckeln kan läsa facit utanför gränssnittet. Prototypen är till för ett betrott gäng. Före bred lansering behövs medlemskontroll på servern, regler för bilder, begränsningar av uppladdningar och automatisk gallring.

Kör `npm test` i `project` för Playwright och Firebase-emulatorerna. `tests/sauna.spec.ts` täcker spelregler för en full stuga, sololäge och en gemensam kväll i tre mobila webbläsarkontexter.
