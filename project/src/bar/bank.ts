// Group similar answers so the three decoys fit the clue. A match draws
// without replacement. Only the captain sees the answer before serving.
export type Fact = {
  topic: 'drink' | 'night';
  text: string;
  right: string;
  wrong: string[];
  key: string;
};

function clues(topic: Fact['topic'], rows: [string, string][]): Fact[] {
  return rows.map(([right, text], i) => ({
    topic,
    text,
    right,
    key: right,
    wrong: [1, 2, 3].map((offset) => rows[(i + offset) % rows.length][0]),
  }));
}

export const bank: Fact[] = [
  ...clues('drink', [
    ['Mojito', 'Jag kom med rom och lime. Nu har du mynta mellan tänderna. Vem är jag?'],
    ['Piña Colada', 'Kokos, rom och ananas. Vilken charterklassiker har landat på bordet?'],
    ['Margarita', 'Tequila i glaset, salt på kanten och ett namn som låter som en pizza.'],
    ['Tequila Sunrise', 'Grenadin sjunker genom apelsinjuicen. Vilken soluppgång beställde du?'],
    ['Cuba Libre', 'Lime i din rom och cola. Vad heter frihetsdrinken?'],
    ['Daiquiri', 'Rom, socker, lime. Ut med myntan, fram med shakern. Vad blir det?'],
    ['Caipirinha', 'Brasiliansk semester i ett glas. Lime mosas med socker och cachaça.'],
    ['Sex on the Beach', 'Vilken drink med persikolikör låter mest pinsam att beställa med svärfar?'],
    ['Paloma', 'Tequila och rosa grapefruktläsk. På spanska heter jag duva.'],
    ['Mai Tai', 'Rom, lime och mandelsirap. Mitt namn rimmar på ”bye bye”.'],
  ]),
  ...clues('drink', [
    [
      'Espresso Martini',
      'Jag ser ut som en kaffe med tre små bönor på skummet. Bartendern gömde vodka i mig.',
    ],
    ['Irish Coffee', 'Varmt kaffe, grädde och whiskey från den gröna ön. Vad värmer händerna?'],
    ['White Russian', 'Kaffelikör och vodka får en skvätt grädde. Vilken ryss är det?'],
    ['Black Russian', 'Kaffelikör och vodka. Vilken ryss blev det när grädden tog slut?'],
    ['Bloody Mary', 'Frukost i ett glas. Tomatjuice, vodka och en selleristjälk sticker upp.'],
    ['Moscow Mule', 'En kopparmugg med vodka, lime och ginger beer. Vilken åsna är det?'],
    ['Cosmopolitan', 'Rosa, tranbär, vodka och en kortform som börjar på Cos…'],
    ['Screwdriver', 'Vodka möter apelsinjuice. Vilken drink har du i verktygslådan?'],
    ['Dry Martini', 'Två oliver guppar i gin och torr vermouth. Vad beställde spionen?'],
    ['Negroni', 'Gin, Campari, söt vermouth. Tre lika delar, en bitter italienare.'],
  ]),
  ...clues('drink', [
    ['Aperol Spritz', 'Orange, bubblig, syns på varenda uteservering så fort solen tittar fram.'],
    ['Mimosa', 'Brunchens ursäkt för att hälla bubbel i apelsinjuicen.'],
    ['Bellini', 'Persikopuré dyker ner i prosecco i Venedig. Vilken drink är det?'],
    ['Gin & Tonic', 'Två bokstäver räcker för att beställa mig. Ginen får sällskap av en besk läsk.'],
    ['Whiskey Sour', 'En whiskey, en citron och lite socker går in på en bar. Vad kommer ut?'],
    ['Old Fashioned', 'Whiskey, socker och bitters. Vilken drink erkänner att den är gammalmodig?'],
    ['Long Island Iced Tea', 'Massor av spritsorter och en skvätt cola. Vilken drink låtsas vara iste?'],
    ['Jägerbomb', 'Vilken bomb kombinerar en tysk örtlikör med energidryck?'],
    ['Sangria', 'Rödvin i en kanna full med frukt. Vad beställde hela bordet i Barcelona?'],
    ['Kalimotxo', 'Någon hällde cola i rödvinet. Vad kallas den baskiska blandningen?'],
  ]),
  ...clues('drink', [
    ['Guinness', 'Jag är mörk, irländsk och har en harpa på glaset. Vilken öl är jag?'],
    ['Corona', 'En mexikansk öl med krona på etiketten och ofta lime i flaskhalsen.'],
    ['Heineken', 'Grön flaska, röd stjärna, nederländsk öl. Vad öppnades precis?'],
    ['Carlsberg', 'Vilket danskt bryggeri har en elefant i ölsortimentet?'],
    ['IPA', 'Humlig, ofta besk och tre bokstäver lång. Vilken öl gömmer sig i India Pale Ale?'],
    ['Radler', 'Tysk cyklist på burk. Vad kallas blandningen av öl och citronläsk?'],
    ['Veteöl', 'Du beställde Weissbier i München. Vad kallas ölen på svenska?'],
    ['Fatöl', 'Noll burkar, noll flaskor. Vad kallas ölen som kommer direkt ur kranen?'],
  ]),
  ...clues('night', [
    ['Beer pong', 'Två trianglar med muggar. En liten vit boll. Vad spelar förfesten?'],
    ['Flip cup', 'Två lag på rad. För att växla ska muggen snurra och landa upp och ner. Vad spelar ni?'],
    ['Jag har aldrig', 'Vilken lek börjar med en förnekelse och slutar med att någon kräver hela historien?'],
    ['Snurra flaskan', 'En tom flaska ligger på sidan mitt i ringen och väljer nästa person. Vilken lek?'],
    ['Karaoke', 'Text på skärmen, en mick i handen, originalartisten lyser med sin frånvaro. Vad kör ni?'],
    ['Limbo', 'Musiken dunkar, pinnen sänks och alla måste luta sig bakåt. Vilken dans?'],
    [
      'Charader',
      'Du försöker visa ”baksmälla” med hela kroppen. Ett enda ord och du har fuskat. Vilken lek?',
    ],
    ['Hela havet stormar', 'DJ:n pausar. Åtta rumpor, sju stolar. Vilken lek spårar ur?'],
    ['Ölprovning', 'Fyra små glas på rad och någon säger ”toner av grapefrukt och tallbarr”. Vad pågår?'],
    ['Oktoberfest', 'Läderbyxor, litersejdlar och långbord i München. Vilken fest är ni på?'],
  ]),
  ...clues('night', [
    ['ABBA', 'Nån står på en stol och sjunger Dancing Queen. Vilken grupp försöker de vara?'],
    ['Avicii', 'Tältet på festivalen skakar till Wake Me Up. Vilken svensk DJ står på spellistan?'],
    ['Aqua', 'Hela baren kör plastdocka i duett till Barbie Girl. Vilken grupp hörs?'],
    ['Queen', 'Allsången går från opera till luftgitarr i Bohemian Rhapsody. Vilket band?'],
    ['Lady Gaga', 'Ni kör Poker Face med usla miner. Vem gjorde låten?'],
    ['Rednex', 'Cowboyhatt på. Vem fick hela dansgolvet att hoppa till Cotton Eye Joe?'],
    ['Britney Spears', 'Flygvärdinna i videon och Toxic ur högtalarna. Vem sjunger?'],
    ['Loreen', 'Lugg, snö och Euphoria på karaoken. Vilken svensk artist härmar du?'],
    ['PSY', 'Alla rider på osynliga hästar till Gangnam Style. Vem ligger bakom?'],
    ['Oasis', 'Någon hittade en gitarr på efterfesten. Vilket band får skulden för Wonderwall?'],
  ]),
];
