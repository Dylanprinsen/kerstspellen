/*
 * Teken het!
 * Iedereen in het team tekent om de beurt één keer, op de iPad. De tekenaar ziet in het
 * geheim een woord en heeft een paar seconden om het te tekenen (moeilijker = langer).
 * Daarna gaat de iPad naar de rest van het team: die hebben een minuut om het woord te
 * typen (typfouten mogen, zie Antwoord in basis.js) en kunnen tot 3 hints vragen, van
 * vaag naar duidelijk; elke hint kost 1 punt.
 * Vaste mix per team: makkelijk, gemiddeld, moeilijk (moeilijker = meer punten).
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
  const KLEUREN = ['#1f2937', '#dc2626', '#16a34a', '#2563eb', '#f59e0b', '#92400e'];
  const DIKTES = { dun: 5, dik: 12, gum: 34 };
  let potje = null;

  function tekentijd(niveau) {
    return potje.tekenen + NIVEAUS[niveau].extra;
  }

  function waarde() {
    return Math.max(1, NIVEAUS[potje.niveau].punten - potje.hints);
  }

  function pt(n) {
    return `${n} ${n === 1 ? 'punt' : 'punten'}`;
  }

  function chip(niveau) {
    const n = NIVEAUS[niveau];
    return `<span class="niveau-chip niveau-${n.chip}">${n.emoji} ${n.titel} · ${tekentijd(niveau)} sec tekenen · ${pt(n.punten)}</span>`;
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

  // Goed is: het woord zelf of een van de varianten in goed (typfouten mogen).
  function klopt(woord, tekst) {
    return Antwoord.klopt([woord.w, ...(woord.goed || [])], tekst);
  }
  window.tekenKlopt = klopt; // voor de test

  /* ---------- Beurt ---------- */

  function speelBeurt(beurt) {
    const team = Teams.lijst()[beurt.teamIndex];
    const leden = team.leden.length ? team.leden.slice() : [team.naam];
    const tekenaars = [];
    for (let r = 0; r < beurt.inst.keer; r++) tekenaars.push(...leden);
    potje = { beurt, team, tekenaars, nr: 0, tekenen: beurt.inst.tekenen, raden: beurt.inst.raden, uitslag: [] };
    toonBeurt({
      spel: NAAM,
      emoji: '✏️',
      teamIndex: beurt.teamIndex,
      uitleg: `${tekenaars.length > 1 ? `Iedereen tekent om de beurt <b>op de iPad</b> (${leden.map(esc).join(', ')})` : 'Eén iemand tekent <b>op de iPad</b>'}, de rest raadt.<br>
        Daarna krijgen de raders de iPad en <b>${potje.raden} seconden</b> om het woord te <b>typen</b>. Een <b>hint</b> vragen mag, maar dat kost een punt.`,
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

  function stopKlok() {
    clearInterval(potje.klok);
    potje.klok = null;
  }

  function stoppen() {
    if (!confirm('Stoppen? Deze beurt telt dan niet en jullie mogen straks opnieuw.')) return;
    stopKlok();
    potje.beurt.stop();
  }

  // Loopt elke seconde af; bij 0 volgt klaar().
  function startKlok(totaal, klaar) {
    stopKlok();
    potje.totaal = totaal;
    potje.klok = setInterval(() => {
      potje.over -= 1;
      const tijd = document.getElementById('tk-tijd');
      if (!tijd) { stopKlok(); return; }
      tijd.textContent = Math.max(0, potje.over);
      tijd.classList.toggle('bijna', potje.over <= 10);
      const balk = document.getElementById('tk-balk');
      if (balk) balk.style.width = Math.max(0, potje.over / totaal) * 100 + '%';
      if (potje.over <= 0) {
        stopKlok();
        klaar();
      }
    }, 1000);
  }

  // Voor de test: laat de lopende klok meteen bijna aflopen.
  window.tekenTijdOp = () => { if (potje) potje.over = 1; };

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
        <div class="niveau-rij">${chip(potje.niveau)}</div>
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
        <div class="niveau-rij">${chip(potje.niveau)}</div>
        <ul class="teken-regels">
          <li>⏱️ Je hebt <b>${tekentijd(potje.niveau)} seconden</b>. Eerder klaar? Tik op "Klaar".</li>
          <li>🤐 Niet praten, geen letters en geen cijfers!</li>
          <li>🙈 De rest kijkt niet mee tot je klaar bent.</li>
        </ul>
        <div class="knoppen"><button class="knop goud groot" data-actie="start">▶️ Start met tekenen</button></div>
      </div>
    `, { stop: () => stoppen(), start: () => tekenen() });
  }

  /* ---------- Tekenen (de tekenaar heeft de iPad) ---------- */

  function tekenen() {
    const totaal = tekentijd(potje.niveau);
    potje.over = totaal;
    toonScherm(`
      <div class="tk">
        <div class="tk-kop">
          <button class="terug" data-actie="stop">✕</button>
          <div class="tk-opdracht">Teken: <b>${esc(potje.woord.w)}</b></div>
          <span class="tk-tijd" id="tk-tijd">${totaal}</span>
          <button class="knop goud" id="tk-klaar">✅ Klaar</button>
        </div>
        <div class="tk-balkje"><i id="tk-balk"></i></div>
        <div class="tk-doek" id="tk-doek"><canvas id="tk-canvas"></canvas></div>
        <div class="tk-gereedschap">
          ${KLEUREN.map((k, i) => `<button class="tk-kleur${i ? '' : ' aan'}" data-kleur="${k}" style="background:${k}" aria-label="Kleur"></button>`).join('')}
          <span class="tk-scheiding"></span>
          <button class="tk-tool aan" data-dikte="dun">✏️ Dun</button>
          <button class="tk-tool" data-dikte="dik">🖌️ Dik</button>
          <button class="tk-tool" data-dikte="gum">🧽 Gum</button>
          <span class="tk-scheiding"></span>
          <button class="tk-tool" id="tk-terug">↶ Terug</button>
          <button class="tk-tool" id="tk-wis">🗑️ Wis</button>
        </div>
      </div>
    `, { stop: () => stoppen() });
    const doek = maakDoek(document.getElementById('tk-canvas'));
    potje.doek = doek;
    document.querySelectorAll('.tk-kleur').forEach(knop => knop.addEventListener('click', () => {
      document.querySelectorAll('.tk-kleur').forEach(k => k.classList.toggle('aan', k === knop));
      doek.kleur = knop.dataset.kleur;
      if (doek.dikte === 'gum') kiesDikte('dun');
    }));
    const kiesDikte = d => {
      doek.dikte = d;
      document.querySelectorAll('[data-dikte]').forEach(k => k.classList.toggle('aan', k.dataset.dikte === d));
    };
    document.querySelectorAll('[data-dikte]').forEach(knop => knop.addEventListener('click', () => kiesDikte(knop.dataset.dikte)));
    document.getElementById('tk-terug').addEventListener('click', () => doek.terug());
    document.getElementById('tk-wis').addEventListener('click', () => doek.wis());
    document.getElementById('tk-klaar').addEventListener('click', () => { stopKlok(); klaarMetTekenen(); });
    startKlok(totaal, () => klaarMetTekenen());
  }

  // Tekenvel: lijnen in CSS-pixels, zodat draaien van de iPad alleen opnieuw tekenen is.
  function maakDoek(canvas) {
    const ctx = canvas.getContext('2d');
    const stappen = []; // lijnen en 'wis'-momenten, zodat "terug" ook wissen ongedaan maakt
    const doek = { kleur: KLEUREN[0], dikte: 'dun', leeg: true };
    let lijn = null;
    let vinger = null;
    let breed = 0;
    let hoog = 0;

    function zichtbaar() {
      const laatsteWis = stappen.lastIndexOf('wis');
      return stappen.slice(laatsteWis + 1);
    }

    function trek(l, van) {
      ctx.strokeStyle = l.kleur;
      ctx.lineWidth = l.dikte;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const p = l.p;
      const start = Math.max(0, van - 1);
      ctx.moveTo(p[start][0], p[start][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.1, p[0][1]);
      for (let i = start + 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.stroke();
    }

    function alles() {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, breed, hoog);
      zichtbaar().forEach(l => trek(l, 0));
      doek.leeg = !zichtbaar().some(l => l.kleur !== '#fff');
    }

    function maat() {
      const r = canvas.parentElement.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = window.devicePixelRatio || 1;
      breed = r.width;
      hoog = r.height;
      canvas.width = Math.round(breed * dpr);
      canvas.height = Math.round(hoog * dpr);
      canvas.style.width = breed + 'px';
      canvas.style.height = hoog + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      alles();
    }

    function punt(e) {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }

    canvas.addEventListener('pointerdown', e => {
      if (vinger !== null) return; // tweede vinger of handpalm negeren
      e.preventDefault();
      vinger = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      const gum = doek.dikte === 'gum';
      lijn = { kleur: gum ? '#fff' : doek.kleur, dikte: DIKTES[doek.dikte], p: [punt(e)] };
      stappen.push(lijn);
      trek(lijn, 0);
      if (!gum) doek.leeg = false;
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== vinger || !lijn) return;
      e.preventDefault();
      const van = lijn.p.length;
      const reeks = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (reeks.length ? reeks : [e]).forEach(x => lijn.p.push(punt(x)));
      trek(lijn, van);
    });
    const los = e => {
      if (e.pointerId !== vinger) return;
      vinger = null;
      lijn = null;
    };
    canvas.addEventListener('pointerup', los);
    canvas.addEventListener('pointercancel', los);

    const kijker = new ResizeObserver(() => maat());
    kijker.observe(canvas.parentElement);

    doek.terug = () => { stappen.pop(); alles(); };
    doek.wis = () => { if (zichtbaar().length) { stappen.push('wis'); alles(); } };
    doek.plaatje = (max, soort = 'image/png', kwaliteit) => {
      const schaal = max ? Math.min(1, max / canvas.width) : 1;
      if (schaal === 1 && soort === 'image/png') return canvas.toDataURL(soort);
      const klein = document.createElement('canvas');
      klein.width = Math.round(canvas.width * schaal);
      klein.height = Math.round(canvas.height * schaal);
      const k = klein.getContext('2d');
      k.fillStyle = '#fff';
      k.fillRect(0, 0, klein.width, klein.height);
      k.drawImage(canvas, 0, 0, klein.width, klein.height);
      return klein.toDataURL(soort, kwaliteit);
    };
    doek.stop = () => kijker.disconnect();
    maat();
    return doek;
  }

  // Tekening bewaren en de iPad laten doorgeven; het woord blijft geheim.
  function klaarMetTekenen() {
    const doek = potje.doek;
    if (!doek) return;
    potje.doek = null;
    doek.stop();
    potje.tekening = doek.plaatje();
    potje.mini = doek.plaatje(320, 'image/jpeg', 0.7);
    potje.leeg = doek.leeg;
    const wie = potje.tekenaars[potje.nr];
    toonScherm(`
      ${spelkop()}
      <div class="midden schuif-in">
        <div class="groot-emoji">🎨</div>
        <h2>${potje.over > 0 ? 'Klaar met tekenen!' : 'Tijd is om, potlood neer!'}</h2>
        <p><b>${esc(wie)}</b>, geef de iPad aan je team.</p>
        <p>Jullie hebben <b>${potje.raden} seconden</b> om het woord te typen. Hints vragen mag, maar kost een punt.</p>
        <div class="knoppen"><button class="knop goud groot" data-actie="raden">👀 We hebben de iPad: start het raden</button></div>
      </div>
    `, { stop: () => stoppen(), raden: () => raden() });
  }

  /* ---------- Raden (de raders hebben de iPad) ---------- */

  function raden() {
    const wie = potje.tekenaars[potje.nr];
    const totaal = potje.raden;
    potje.over = totaal;
    potje.gok = '';
    toonScherm(`
      <div class="tk tk-raad">
        <div class="tk-kop">
          <button class="terug" data-actie="stop">✕</button>
          <div class="tk-opdracht">Wat heeft <b>${esc(wie)}</b> getekend?</div>
          <span class="tk-tijd" id="tk-tijd">${totaal}</span>
        </div>
        <div class="tk-balkje"><i id="tk-balk"></i></div>
        <form class="tk-typ" id="tk-typ" autocomplete="off">
          <input class="moment-invoer" id="tk-invoer" type="text" autocomplete="off" autocorrect="off"
            autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Typ wat het is…">
          <button class="knop goud" type="submit" id="tk-check">✔️ Check</button>
        </form>
        <div class="tk-melding" id="tk-melding" hidden></div>
        <div class="tk-raad-inhoud">
          <div class="tk-tekening">${potje.leeg ? '<p class="tk-leeg">🫥 Er is niets getekend… raad maar!</p>' : `<img src="${potje.tekening}" alt="De tekening">`}</div>
          <div class="tk-zij">
            <div class="teken-waard" id="teken-waard"></div>
            <ol class="teken-hints" id="teken-hints"></ol>
            <button class="knop licht" id="teken-hint">💡 Hint vragen (−1 punt)</button>
          </div>
        </div>
      </div>
    `, { stop: () => stoppen() });
    document.getElementById('teken-hint').addEventListener('click', () => hint());
    document.getElementById('tk-typ').addEventListener('submit', e => { e.preventDefault(); controleer(); });
    toonStand();
    startKlok(totaal, () => tijdOm());
  }

  // Getypt antwoord nakijken. Fout? Gewoon verder raden zolang de klok loopt.
  function controleer() {
    const invoer = document.getElementById('tk-invoer');
    const tekst = invoer.value.trim();
    if (!tekst) { invoer.focus(); return; }
    potje.gok = tekst;
    if (klopt(potje.woord, tekst)) {
      stopKlok();
      invoer.blur();
      resultaat(true);
      return;
    }
    const melding = document.getElementById('tk-melding');
    melding.hidden = false;
    melding.textContent = `❌ “${tekst}” is het niet. Nog een keer!`;
    melding.classList.remove('schud');
    void melding.offsetWidth; // animatie opnieuw starten
    melding.classList.add('schud');
    invoer.value = '';
    invoer.focus();
  }

  // Tijd om: wat nog in het vakje staat telt ook mee.
  function tijdOm() {
    const invoer = document.getElementById('tk-invoer');
    const tekst = invoer ? invoer.value.trim() : '';
    if (invoer) invoer.blur();
    if (tekst) potje.gok = tekst;
    resultaat(!!tekst && klopt(potje.woord, tekst));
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

  /* ---------- Na elke tekening ---------- */

  function resultaat(goed) {
    const wie = potje.tekenaars[potje.nr];
    const p = goed ? waarde() : 0;
    potje.uitslag.push({ wie, woord: potje.woord.w, niveau: potje.niveau, hints: potje.hints, punten: p, mini: potje.mini });
    const laatste = potje.nr + 1 >= potje.tekenaars.length;
    const volgende = laatste ? null : potje.tekenaars[potje.nr + 1];
    toonScherm(`
      ${spelkop()}
      <div class="midden schuif-in">
        <div class="tk-uitslag">
          <img class="tk-mini" src="${potje.mini}" alt="">
          <div>
            <h2>${goed ? '🎉 Geraden!' : '⏰ Tijd is om!'}</h2>
            <p>Het woord was <b>${esc(potje.woord.w)}</b>${potje.hints ? ` (${potje.hints} ${potje.hints === 1 ? 'hint' : 'hints'} gebruikt)` : ''}.</p>
            ${potje.gok ? `<p class="moment-gok">${goed ? 'Jullie typten' : 'Laatste poging'}: “${esc(potje.gok)}”</p>` : ''}
            <p class="punten-groot" style="color:${potje.team.kleur}"><b>${p ? '+' + pt(p) : 'Geen punten'}</b></p>
          </div>
        </div>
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
      details: `<div class="tk-galerij">${u.map(x => `<figure>
          <img src="${x.mini}" alt="">
          <figcaption>${NIVEAUS[x.niveau].emoji} ${esc(x.wie)}: <b>${esc(x.woord)}</b>${x.hints ? ` · 💡${x.hints}` : ''} · ${x.punten ? '+' + x.punten : '0'}</figcaption>
        </figure>`).join('')}</div>`,
      feest: geraden === u.length,
    });
  }

  registreerSpel({
    id: 'tekenen',
    naam: NAAM,
    emoji: '✏️',
    minuten: 18,
    kort: 'Iedereen tekent een keer op de iPad, het team typt wat het is. Lukt het niet? Vraag een hint, maar dat kost punten.',
    film: 'Iedereen tekent om de beurt een woord op de iPad, en snel, want de tijd loopt! Daarna typt de rest van het team wat het is. Kom je er niet uit? Vraag een hint, maar elke hint kost een punt.',
    instellingen: {
      tekenen: { label: 'Seconden tekenen voor een makkelijk woord (gemiddeld +15, moeilijk +30)', standaard: 30, min: 15, max: 90, stap: 15, eenheid: 'sec' },
      raden: { label: 'Seconden om te raden', standaard: 60, min: 30, max: 120, stap: 15, eenheid: 'sec' },
      keer: { label: 'Hoe vaak tekent iedereen?', standaard: 1, min: 1, max: 3, stap: 1 },
    },
    stappen: inst => [
      { icoon: '🙈', tekst: `Iedereen uit het team tekent ${inst.keer === 1 ? '<b>één keer</b>' : `<b>${inst.keer} keer</b>`}. De tekenaar ziet in het geheim een woord.` },
      { icoon: '✏️', tekst: `Teken het <b>op de iPad</b>, zonder praten, letters of cijfers. Makkelijk woord: <b>${inst.tekenen} sec</b>, gemiddeld: ${inst.tekenen + 15}, moeilijk: ${inst.tekenen + 30}.` },
      { icoon: '⌨️', tekst: `Tijd om? Geef de iPad aan je team. Die hebben <b>${inst.raden} seconden</b> om het woord te <b>typen</b>. Precies hoeft niet: een typfout of "schaatsen" in plaats van "schaats" is ook goed.` },
      { icoon: '💡', tekst: 'Komen de raders er niet uit? Ze kunnen <b>tot 3 hints</b> vragen, van vaag naar duidelijk.' },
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
