/*
 * Woorden voor "Teken het!".
 * Per niveau een lijst; elk woord (w) heeft 3 hints (h), van vaag naar duidelijk.
 * Een hint mag het woord zelf niet bevatten.
 * goed: wat de raders mogen typen ("a|b" = a of b, "a+b" = a en b). Typfouten en
 * langere vormen ("schaatsen" bij schaats) worden vanzelf goedgekeurd, zie Antwoord in js/basis.js.
 * Tijd en punten per niveau staan in js/spellen/tekenen.js.
 */
window.KERST_DATA = window.KERST_DATA || {};

KERST_DATA.tekenen = {
  makkelijk: [
    { w: 'Auto', goed: ['auto|wagen|raceauto|car|bolide'], h: ['Je kunt erin zitten.', 'Hij heeft vier wielen.', 'Max Verstappen rijdt in een snelle versie hiervan.'] },
    { w: 'Voetbal', goed: ['voetbal|bal|football'], h: ['Het is rond.', 'Je speelt ermee op een grasveld.', 'Er wordt tegen geschopt, tot hij in het net ligt.'] },
    { w: 'Fiets', goed: ['fiets|racefiets|tweewieler'], h: ['Je kunt ermee op pad.', 'Hij heeft twee wielen.', 'In de Tour de France zie je er heel veel van.'] },
    { w: 'Kerstboom', goed: ['kerstboom|boom|dennenboom|den'], h: ['Het staat in december in veel huiskamers.', 'Hij is groen en heeft naalden.', 'Er hangen ballen en lichtjes in.'] },
    { w: 'Sneeuwpop', goed: ['sneeuwpop|sneeuwman|snowman'], h: ['Je vindt hem alleen in de winter.', 'Hij smelt als het warm wordt.', 'Hij heeft vaak een wortel als neus.'] },
    { w: 'Beker', goed: ['beker|trofee|bokaal|cup'], h: ['Iedereen wil hem graag hebben.', 'Hij glimt en is vaak van goud of zilver.', 'De winnaar tilt hem hoog boven zijn hoofd.'] },
    { w: 'Tennisracket', goed: ['racket|tennis'], h: ['Je houdt het vast aan een handvat.', 'Er zitten snaren in.', 'Je slaat er een geel balletje mee over een net.'] },
    { w: 'Schaats', goed: ['schaats|noren'], h: ['Je draagt het aan je voet.', 'Je hebt er ijs voor nodig.', 'Sven Kramer en Ireen Wüst werden er beroemd op.'] },
    { w: 'Medaille', goed: ['medaille|plak'], h: ['Je hangt het om je nek.', 'Het hangt aan een lint.', 'Er bestaan gouden, zilveren en bronzen.'] },
    { w: 'Fluitje', goed: ['fluit'], h: ['Het is klein en past in je hand.', 'Je blaast erin.', 'De scheidsrechter gebruikt het.'] },
    { w: 'Zon', goed: ['zon|zonnen|zonnetje|zonneschijn'], h: ['Hij is heel ver weg.', 'Hij is geel en rond.', 'Hij schijnt overdag aan de hemel.'] },
    { w: 'Basketbal', goed: ['basketbal|basket'], h: ['Het is rond en oranje.', 'Je laat hem stuiteren.', 'Je gooit hem door een ring met een netje.'] },
    { w: 'Pet', goed: ['pet|petten|petje|cap'], h: ['Je draagt het op je hoofd.', 'Het heeft een klep aan de voorkant.', 'Handig tegen de zon in je ogen.'] },
    { w: 'Cadeau', goed: ['cadeau|kado|pakje|cadeautje|kadootje|geschenk'], h: ['Je krijgt het van iemand.', 'Er zit papier omheen, met een strik.', 'Het ligt met kerst onder de boom.'] },
    { w: 'Sneeuwvlok', goed: ['sneeuwvlok|vlok|vlokje|ijskristal'], h: ['Het valt uit de lucht.', 'Hij is wit en heel klein.', 'Geen twee zijn er hetzelfde.'] },
    { w: 'Doel', goed: ['doel|doelen|goal|doeltje'], h: ['Het staat aan het eind van een veld.', 'Er hangt een net in.', 'De keeper staat ervoor.'] },
  ],
  gemiddeld: [
    { w: 'Scheidsrechter', goed: ['scheidsrechter|scheids|ref|referee|arbiter'], h: ['Het is een persoon.', 'Iedereen moet naar hem of haar luisteren.', 'Deze persoon deelt gele en rode kaarten uit.'] },
    { w: 'Rode kaart', goed: ['rode kaart|rood'], h: ['Het is maar een klein ding.', 'Het betekent slecht nieuws.', 'Je moet dan het veld af.'] },
    { w: 'Zwembad', goed: ['zwembad|bad'], h: ['Er zitten lijnen op de bodem.', 'Het is gevuld met iets nats.', 'Je duikt erin en zwemt baantjes.'] },
    { w: 'Olympische ringen', goed: ['ringen|olympisch|olympische spelen|olympische ringen'], h: ['Het is een bekend symbool.', 'Er komen vijf kleuren in voor.', 'Je ziet het om de vier jaar bij het grootste sportfeest.'] },
    { w: 'Dartbord', goed: ['dartbord|darts|dart'], h: ['Het hangt aan de muur.', 'Het is rond en heeft vakjes met getallen.', 'Je gooit er pijltjes op.'] },
    { w: 'Hockeystick', goed: ['hockeystick|hockey|stick'], h: ['Je houdt het met twee handen vast.', 'Het is lang met een kromme kant.', 'Je slaat er een balletje mee over het kunstgras.'] },
    { w: 'Podium', goed: ['podium'], h: ['Je staat erop.', 'Het heeft drie treden: 1, 2 en 3.', 'Hier krijgen de winnaars hun medailles.'] },
    { w: 'Surfplank', goed: ['surfplank|surf|surfen|plank'], h: ['Je vindt het vaak op het strand.', 'Je staat erop, maar het heeft geen wielen.', 'Je rijdt ermee op de golven.'] },
    { w: 'Stopwatch', goed: ['stopwatch|klok|timer|horloge|chronometer'], h: ['Het is klein en past in je hand.', 'Er staan cijfers op die snel veranderen.', 'Een trainer meet er je tijd mee.'] },
    { w: 'Kerstman', goed: ['kerstman|santa|kerstvader'], h: ['Het is een persoon.', 'Hij heeft een witte baard en een rood pak.', 'Hij brengt cadeaus met een slee.'] },
    { w: 'Rendier', goed: ['rendier|rudolf|rudolph|hert'], h: ['Het is een dier.', 'Het heeft een groot gewei.', 'Het trekt de slee, en één heeft een rode neus.'] },
    { w: 'Helikopter', goed: ['helikopter|heli|helicopter'], h: ['Het kan heel hoog komen.', 'Het maakt veel lawaai.', 'Bovenop draait een grote propeller.'] },
    { w: 'Pinguïn', goed: ['pinguin'], h: ['Het is een dier.', 'Het is zwart-wit en waggelt.', 'Het is een vogel die niet kan vliegen, maar wel zwemt.'] },
    { w: 'Tribune', goed: ['tribune|publiek'], h: ['Er passen heel veel mensen op.', 'Het zijn rijen met stoelen, steeds een stukje hoger.', 'Hier zitten de supporters in het stadion.'] },
    { w: 'Skispringen', goed: ['skispring|skisprong|schans'], h: ['Het is een wintersport.', 'Je gaat heel hard naar beneden.', 'Je vliegt van een schans zo ver mogelijk door de lucht.'] },
    { w: 'Golf', goed: ['golf|golfen|golfbal|golfer|golfclub'], h: ['Het is een sport.', 'Je loopt veel over mooi kort gras.', 'Je slaat een klein wit balletje in een holletje.'] },
  ],
  moeilijk: [
    { w: 'Buitenspel', goed: ['buitenspel|offside'], h: ['Het is een regel.', 'Je ziet het vaak bij een lange pass naar voren.', 'De grensrechter steekt zijn vlag op: je stond te ver voor de verdediging.'] },
    { w: 'Penalty', goed: ['penalty|strafschop|elfmeter|pingel'], h: ['Het gebeurt maar met twee spelers.', 'De bal ligt op een stip.', 'Eén speler schiet, alleen de keeper mag hem tegenhouden.'] },
    { w: 'Pitstop', goed: ['pitstop|bandenwissel|pitstraat'], h: ['Het duurt maar een paar seconden.', 'Er staan heel veel mensen in overalls klaar.', 'Een raceauto krijgt hier nieuwe banden.'] },
    { w: 'Elfstedentocht', goed: ['elfsteden|11 steden|elf steden'], h: ['Het is een heel lange tocht.', 'Het kan alleen als het lang hard vriest.', 'Je schaatst 200 kilometer langs Friese steden.'] },
    { w: 'Marathon', goed: ['marathon'], h: ['Het duurt een paar uur.', 'Je hebt alleen goede schoenen nodig.', 'Je loopt ruim 42 kilometer.'] },
    { w: 'De wave', goed: ['wave|golf'], h: ['Het gebeurt in een stadion.', 'Duizenden mensen doen mee, maar niet tegelijk.', 'Het publiek staat om de beurt op met de armen omhoog.'] },
    { w: 'Hattrick', goed: ['hattrick|hat trick'], h: ['Het gebeurt maar zelden.', 'Het gaat om het getal drie.', 'Eén speler scoort drie keer in één wedstrijd.'] },
    { w: 'VAR', goed: ['var|videoscheidsrechter|videoref'], h: ['Het heeft met beelden te maken.', 'Er wordt soms lang op gewacht.', 'De scheidsrechter kijkt naar een scherm langs de lijn.'] },
    { w: 'Estafette', goed: ['estafette|stokje'], h: ['Het is een teamsport, maar je loopt alleen.', 'Je geeft iets door aan de volgende.', 'Je geeft een stokje over.'] },
    { w: 'Gele trui', goed: ['gele trui|trui|geel shirt|maillot jaune'], h: ['Je kunt het aantrekken.', 'Maar één persoon mag het tegelijk dragen.', 'De leider van de Tour de France rijdt erin.'] },
    { w: 'Vrije trap', goed: ['vrije trap|vrije schop|free kick|freekick|muurtje'], h: ['Het spel ligt even stil.', 'Er staat een muurtje van spelers.', 'Je mag de bal na een overtreding ongehinderd schieten.'] },
    { w: 'Eigen doelpunt', goed: ['eigen doel|eigen goal|own goal'], h: ['Niemand wil het maken.', 'Het telt wel mee.', 'Je scoort per ongeluk in je eigen goal.'] },
    { w: 'Fotofinish', goed: ['fotofinish|finishfoto'], h: ['Het gaat om een heel klein verschil.', 'Je hebt een camera nodig.', 'Twee lopers komen tegelijk over de streep: wie was eerst?'] },
    { w: 'Sneeuwballengevecht', goed: ['sneeuwbal'], h: ['Het is buiten en het is koud.', 'Je moet goed kunnen gooien én ontwijken.', 'Je bekogelt elkaar met witte ballen.'] },
    { w: 'Kerstdiner', goed: ['diner|kerstmaaltijd|gourmet', 'kerst+eten'], h: ['Je doet het met familie.', 'Er staat heel veel op tafel.', 'Je eet het op 25 december.'] },
    { w: 'Blessure', goed: ['blessure|geblesseerd|gewond|letsel'], h: ['Niemand wil het hebben.', 'Je moet er even door aan de kant.', 'De fysio of de dokter moet ernaar kijken.'] },
  ],
};
