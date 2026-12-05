/*
 * Teken het!
 * Iedereen in het team tekent om de beurt één keer, op papier. De tekenaar ziet in het
 * geheim een woord op de iPad, start de klok en geeft de iPad aan de rest van het team.
 * Die raden hardop. Lukt het niet? Op de iPad kunnen ze tot 3 hints vragen, van vaag
 * naar duidelijk; elke hint kost 1 punt.
 * Vaste mix per team: makkelijk, gemiddeld, moeilijk (moeilijker = meer tijd en punten).
 * Woorden komen uit data/tekenen.js en komen op een avond niet dubbel voor.
 */
(function () {
  const NAAM = 'Teken het!';
  const WOORDEN = window.KERST_DATA.tekenen;
  const NIVEAUS = {
    makkelijk: { titel: 'Makkelijk', emoji: '🟢', punten: 3, extra: 0, chip: 'makkelijk' },
    gemiddeld: { titel: 'Gemiddeld', emoji: '🟡', punten: 4, extra: 15, chip: 'gemiddeld' },
    moeilijk: { titel: 'Moeilijk', emoji: '🔴', punten: 5, extra: 30, chip: 'expert' },
  };
  const VOLGORDE = ['makkelijk', 'gemiddeld', 'moeilijk'];
  const HINTS = 3;
  let potje = null;

  function seconden(niveau) {
    return potje.seconden + NIVEAUS[niveau].extra;
  }

  function waarde() {
    return Math.max(1, NIVEAUS[potje.niveau].punten - potje.hints);
  }

  function pt(n) {
    return `${n} ${n === 1 ? 'punt' : 'punten'}`;
  }

  function chip(niveau, sec) {
    const n = NIVEAUS[niveau];
    return `<span class="niveau-chip niveau-${n.chip}">${n.emoji} ${n.titel} · ${sec} sec · ${pt(n.punten)}</span>`;
  }

  // Nog niet getekend woord van dit niveau; daarna weer van voren af aan.
  function pakWoord(niveau) {
    const gehad = new Set(Opslag.lees('tekenen.gehad', []));
    let over = WOORDEN[niveau].filter(x => !gehad.has(x.w));
    if (!over.length) {
      WOORDEN[niveau].forEach(x => gehad.delete(x.w));
      over = WOORDEN[niveau];
    }
    const woord = willekeurig(over);
    gehad.add(woord.w);
    Opslag.schrijf('tekenen.gehad', [...gehad]);
    return woord;
  }

  /* ---------- Beurt ---------- */

  function speelBeurt(beurt) {
    const team = Teams.lijst()[beurt.teamIndex];
    const leden = team.leden.length ? team.leden.slice() : [team.naam];
    const tekenaars = [];
    for (let r = 0; r < beurt.inst.keer; r++) tekenaars.push(...leden);
    potje = { beurt, team, tekenaars, nr: 0, seconden: beurt.inst.seconden, uitslag: [] };
    toonBeurt({
      spel: NAAM,
      emoji: '✏️',
      teamIndex: beurt.teamIndex,
      uitleg: `Leg <b>pen en papier</b> klaar! ${tekenaars.length > 1 ? `Iedereen tekent om de beurt (${leden.map(esc).join(', ')})` : 'Eén iemand tekent'}, de rest raadt.<br>
        De raders houden de iPad vast en kunnen een <b>hint</b> vragen, maar dat kost een punt.`,
      knop: 'Wie tekent er eerst? ✏️',
      verder: () => toonTekenaar(),
      terug: () => beurt.stop(),
    });
  }

  function spelkop() {
    return `<div class="spelkop">
      <button class="terug" data-actie="stop">✕ Stop</button>
      <div class="wie-speelt">${teamLabel(potje.team)}</div>
      <span class="quiz-voortgang">Tekening ${potje.nr + 1}/${potje.tekenaars.length}</span>
    </div>`;
  }

  function stoppen() {
    if (!confirm('Stoppen? Deze beurt telt dan niet en jullie mogen straks opnieuw.')) return;
    clearInterval(potje.klok);
    potje.klok = null;
    potje.beurt.stop();
  }

  // Alleen de tekenaar kijkt.
  function toonTekenaar() {
    const wie = potje.tekenaars[potje.nr];
    potje.niveau = VOLGORDE[potje.nr % VOLGORDE.length];
    toonScherm(`
      ${spelkop()}
      <div class="midden schuif-in">
        <div class="groot-emoji klein">✏️</div>
        <p>Tekenaar:</p>
        <h2>${esc(wie)}</h2>
        <p><b>Alleen ${esc(wie)} kijkt nu!</b> De rest kijkt even weg. 🙈</p>
        <div class="niveau-rij">${chip(potje.niveau, seconden(potje.niveau))}</div>
        <div class="knoppen"><button class="knop goud groot" data-actie="woord">👀 Laat mijn woord zien</button></div>
      </div>
    `, { stop: () => stoppen(), woord: () => toonWoord() });
  }

  function toonWoord() {
    const wie = potje.tekenaars[potje.nr];
    potje.woord = pakWoord(potje.niveau);
    potje.hints = 0;
    toonScherm(`
      ${spelkop()}
      <div class="midden schuif-in">
        <p>${esc(wie)}, jij tekent:</p>
        <div class="teken-woord">${esc(potje.woord.w)}</div>
        <div class="niveau-rij">${chip(potje.niveau, seconden(potje.niveau))}</div>
        <ul class="teken-regels">
          <li>✏️ Teken op papier, zo duidelijk mogelijk.</li>
          <li>🤐 Niet praten, geen letters en geen cijfers!</li>
          <li>👉 Mag wel: knikken en wijzen naar je tekening.</li>
        </ul>
        <div class="knoppen"><button class="knop goud groot" data-actie="start">▶️ Start, en geef de iPad aan je team</button></div>
      </div>
    `, { stop: () => stoppen(), start: () => aftellen() });
  }

  function aftellen() {
    let n = 3;
    toonScherm(`<div class="midden"><div class="aftel" id="aftel">3</div><p>Geef de iPad aan je team. Pak je pen!</p></div>`);
    const t = setInterval(() => {
      n -= 1;
      const el = document.getElementById('aftel');
      if (!el) { clearInterval(t); return; }
      if (n === 0) { clearInterval(t); raden(); return; }
      el.textContent = n;
    }, 1000);
  }

  /* ---------- Raden (de raders hebben de iPad) ---------- */

  function raden() {
    const wie = potje.tekenaars[potje.nr];
    const totaal = seconden(potje.niveau);
    potje.over = totaal;
    toonScherm(`
      ${spelkop()}
      <div class="teken schuif-in">
        <div class="teken-klok"><div class="teken-balk"><i id="teken-balk"></i></div><span id="teken-tijd">${potje.over}</span></div>
        <p class="teken-wie">✏️ <b>${esc(wie)}</b> tekent. Wat is het? Roep het maar!</p>
        <div class="teken-waard" id="teken-waard"></div>
        <ol class="teken-hints" id="teken-hints"></ol>
        <div class="knoppen">
          <button class="knop licht" id="teken-hint">💡 Hint vragen (−1 punt)</button>
          <button class="knop goud groot" id="teken-geraden">✅ Geraden!</button>
        </div>
      </div>
    `, { stop: () => stoppen() });
    document.getElementById('teken-hint').addEventListener('click', () => hint());
    document.getElementById('teken-geraden').addEventListener('click', () => controle());
    toonStand();
    startKlok(totaal);
  }

  function startKlok(totaal) {
    clearInterval(potje.klok);
    potje.klok = setInterval(() => {
      potje.over -= 1;
      const tijd = document.getElementById('teken-tijd');
      if (!tijd) { clearInterval(potje.klok); return; }
      tijd.textContent = Math.max(0, potje.over);
      tijd.classList.toggle('bijna', potje.over <= 10);
      document.getElementById('teken-balk').style.width = Math.max(0, potje.over / totaal) * 100 + '%';
      if (potje.over <= 0) {
        clearInterval(potje.klok);
        potje.klok = null;
        resultaat(false);
      }
    }, 1000);
    potje.totaal = totaal;
  }

  function toonStand() {
    document.getElementById('teken-waard').innerHTML = `Nu nog <b>${pt(waarde())}</b> waard`;
    document.getElementById('teken-hints').innerHTML = potje.woord.h.slice(0, potje.hints)
      .map((h, i) => `<li class="schuif-in"><small>Hint ${i + 1}</small>${esc(h)}</li>`).join('');
    const knop = document.getElementById('teken-hint');
    knop.disabled = potje.hints >= HINTS;
    knop.textContent = potje.hints >= HINTS ? '💡 Geen hints meer' : `💡 Hint ${potje.hints + 1} van ${HINTS} (−1 punt)`;
  }

  function hint() {
    if (potje.hints >= HINTS) return;
    potje.hints += 1;
    toonStand();
  }

  // Geraden? Klok even stil, woord laten zien en eerlijk afvinken.
  function controle() {
    clearInterval(potje.klok);
    potje.klok = null;
    const blok = document.createElement('div');
    blok.className = 'teken-controle';
    blok.innerHTML = `<div class="teken-controle-kaart">
        <p>Het woord was:</p>
        <div class="teken-woord">${esc(potje.woord.w)}</div>
        <p>Hadden jullie dit gezegd?</p>
        <div class="knoppen">
          <button class="knop goud groot" data-k="ja">✅ Ja, goed! (+${waarde()})</button>
          <button class="knop licht" data-k="nee">❌ Nee, verder raden</button>
        </div>
      </div>`;
    app.appendChild(blok);
    blok.querySelector('[data-k=ja]').addEventListener('click', () => { blok.remove(); resultaat(true); });
    blok.querySelector('[data-k=nee]').addEventListener('click', () => {
      blok.remove();
      if (potje.over > 0) startKlok(potje.totaal);
      else resultaat(false);
    });
  }

  // Voor de test: laat de klok meteen bijna aflopen.
  window.tekenTijdOp = () => { if (potje) potje.over = 1; };

  /* ---------- Na elke tekening ---------- */

  function resultaat(goed) {
    const wie = potje.tekenaars[potje.nr];
    const p = goed ? waarde() : 0;
    potje.uitslag.push({ wie, woord: potje.woord.w, niveau: potje.niveau, hints: potje.hints, punten: p });
    const laatste = potje.nr + 1 >= potje.tekenaars.length;
    const volgende = laatste ? null : potje.tekenaars[potje.nr + 1];
    toonScherm(`
      ${spelkop()}
      <div class="midden schuif-in">
        <div class="groot-emoji">${goed ? '🎉' : '⏰'}</div>
        <h2>${goed ? 'Geraden!' : 'Tijd is om!'}</h2>
        <p>Het woord was <b>${esc(potje.woord.w)}</b>${potje.hints ? ` (${potje.hints} ${potje.hints === 1 ? 'hint' : 'hints'} gebruikt)` : ''}.</p>
        <p class="punten-groot" style="color:${potje.team.kleur}"><b>${p ? '+' + pt(p) : 'Geen punten'}</b></p>
        ${volgende ? `<p>Volgende tekenaar: <b>${esc(volgende)}</b>. Geef de iPad aan ${esc(volgende)}!</p>` : ''}
        <div class="knoppen"><button class="knop goud groot" data-actie="verder">${laatste ? 'Klaar! Bekijk de score ▶️' : `${esc(volgende)} is aan de beurt ▶️`}</button></div>
      </div>
    `, {
      stop: () => stoppen(),
      verder: () => {
        if (laatste) { einde(); return; }
        potje.nr += 1;
        toonTekenaar();
      },
    });
    if (goed && !potje.hints) confetti();
  }

  function einde() {
    const u = potje.uitslag;
    const punten = u.reduce((s, x) => s + x.punten, 0);
    const geraden = u.filter(x => x.punten).length;
    potje.beurt.klaar({
      punten,
      tekst: `${geraden} van ${u.length} geraden`,
      titel: `${geraden} van de ${u.length} tekeningen geraden!`,
      emoji: geraden === u.length ? '🎨' : geraden ? '👏' : '🎅',
      details: `<ul class="tijden-lijst">${u.map(x => `<li><span>${NIVEAUS[x.niveau].emoji} ${esc(x.wie)}: ${esc(x.woord)}${x.hints ? ` · 💡${x.hints}` : ''}</span><b>${x.punten ? '+' + x.punten : '0'}</b></li>`).join('')}</ul>`,
      feest: geraden === u.length,
    });
  }

  registreerSpel({
    id: 'tekenen',
    naam: NAAM,
    emoji: '✏️',
    minuten: 14,
    kort: 'Iedereen tekent een keer, het team raadt. Lukt het niet? Vraag een hint op de iPad, maar dat kost punten.',
    film: 'Pak pen en papier! Iedereen tekent om de beurt een woord, en de rest van het team raadt. Kom je er niet uit? Vraag een hint op de iPad, maar elke hint kost een punt.',
    instellingen: {
      seconden: { label: 'Seconden voor een makkelijk woord (gemiddeld +15, moeilijk +30)', standaard: 60, min: 30, max: 120, stap: 15, eenheid: 'sec' },
      keer: { label: 'Hoe vaak tekent iedereen?', standaard: 1, min: 1, max: 3, stap: 1 },
    },
    stappen: inst => [
      { icoon: '📝', tekst: `Leg <b>pen en papier</b> klaar. Iedereen uit het team tekent ${inst.keer === 1 ? '<b>één keer</b>' : `<b>${inst.keer} keer</b>`}.` },
      { icoon: '🙈', tekst: 'De tekenaar ziet in het geheim een woord, start de klok en geeft de iPad aan de raders.' },
      { icoon: '🤐', tekst: `Tekenen zonder praten, letters of cijfers. Makkelijk woord: <b>${inst.seconden} sec</b>, gemiddeld: ${inst.seconden + 15}, moeilijk: ${inst.seconden + 30}.` },
      { icoon: '💡', tekst: 'Komen de raders er niet uit? Ze kunnen op de iPad <b>tot 3 hints</b> vragen, van vaag naar duidelijk.' },
    ],
    punten: () => 'Geraden: makkelijk <b>3</b>, gemiddeld <b>4</b>, moeilijk <b>5 punten</b>. Elke hint kost <b>1 punt</b> (geraden is altijd minstens 1).',
    plaatje: () => `
      <div class="plaat plaat-teken">
        <svg class="teken-mini" viewBox="0 0 200 110" aria-hidden="true">
          <path d="M20 75 L35 50 L70 42 L95 22 L140 22 L160 45 L185 52 L185 75 Z" />
          <circle cx="55" cy="80" r="15" /><circle cx="150" cy="80" r="15" />
          <path d="M100 26 L100 45 M80 45 L140 45" />
        </svg>
        <div class="teken-mini-pen">✏️</div>
        <div class="teken-mini-vraag">?</div>
      </div>`,
    speelBeurt,
  });
})();
