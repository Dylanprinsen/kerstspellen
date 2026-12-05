/*
 * Raad het moment
 * Een quote van een sportcommentator (in beeld en voorgelezen, namen weggepiept).
 * Welk iconisch sportmoment is dit? Stap voor stap:
 *   zonder hulp geraden = 3 punten, na de hint (sport + jaar) = 2, met 4 keuzes = 1.
 * Bij "we weten het" typt het team het antwoord in. Het hoeft niet precies: een naam of
 * het moment in de buurt is genoeg, en typfouten mogen (zie klopt()).
 * Fout getypt? Dan volgt de volgende stap (hint, daarna de keuzes) voor minder punten.
 * Elk team krijgt andere momenten (data/momenten.js), op een avond niet dubbel.
 */
(function () {
  const NAAM = 'Raad het moment';
  const MOMENTEN = window.KERST_DATA.momenten;
  const STEM = { stem: 'nl-NL-MaartenNeural', snelheid: '+4%' };
  const LETTERS = ['A', 'B', 'C', 'D'];
  let potje = null;

  /* ---------- Teksten ---------- */

  // Wat de stem voorleest: weggepiepte stukken worden "piep".
  function stemTekst(m) {
    return m.quote.replace(/\[[^\]]+\]/g, 'piep');
  }

  function quoteHtml(m, open = false) {
    return esc(m.quote).replace(/\[([^\]]+)\]/g, (_, t) => open
      ? `<b class="ontpiept">${t}</b>`
      : `<span class="piep">${'▇'.repeat(Math.min(7, Math.max(3, Math.round(t.length / 2))))}</span>`);
  }

  /* ---------- Antwoord nakijken ---------- */

  // Kleine letters, zonder accenten en leestekens: "Agüero!" -> "aguero".
  function schoon(t) {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function afstand(a, b) {
    let vorige = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const rij = [i];
      for (let j = 1; j <= b.length; j++) {
        rij[j] = Math.min(vorige[j] + 1, rij[j - 1] + 1, vorige[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      vorige = rij;
    }
    return vorige[b.length];
  }

  // Hoeveel typfouten mogen: korte woorden (max, bol, wk) moeten precies, lange mogen er meer.
  function speling(lengte) {
    return lengte <= 3 ? 0 : lengte <= 6 ? 1 : lengte <= 9 ? 2 : 3;
  }

  // Staat dit woord (of deze woorden) ergens in wat het team typte? Spaties tellen niet mee,
  // dus "vanpersie" = "van persie" en "abudabi" = "abu dhabi". Een lang woord mag ook in een
  // samenstelling zitten ("keeperswissel" bevat "wissel").
  function bevat(woorden, zoek) {
    const doel = zoek.replace(/ /g, '');
    const n = zoek.split(' ').length;
    for (let lengte = 1; lengte <= n + 1; lengte++) {
      for (let i = 0; i + lengte <= woorden.length; i++) {
        const stuk = woorden.slice(i, i + lengte).join('');
        if (afstand(stuk, doel) <= speling(doel.length) || (doel.length >= 5 && stuk.includes(doel))) return true;
      }
    }
    return false;
  }

  // m.goed: lijst van manieren om goed te zijn; "a|b" = a of b, "a+b" = a en b.
  function klopt(m, tekst) {
    const woorden = schoon(tekst).split(' ').filter(Boolean);
    if (!woorden.length) return false;
    return m.goed.some(regel => regel.split('+').every(deel =>
      deel.split('|').some(zoek => bevat(woorden, schoon(zoek)))));
  }
  window.momentKlopt = klopt; // voor de test

  /* ---------- Beurt ---------- */

  function kiesMomenten(aantal) {
    const gehad = new Set(Opslag.lees('momenten.gehad', []));
    let over = MOMENTEN.filter(m => !gehad.has(m.id));
    if (over.length < aantal) { gehad.clear(); over = MOMENTEN; }
    const lijst = schud(over).slice(0, aantal);
    lijst.forEach(m => gehad.add(m.id));
    Opslag.schrijf('momenten.gehad', [...gehad]);
    return lijst;
  }

  function speelBeurt(beurt) {
    potje = { beurt, team: Teams.lijst()[beurt.teamIndex], lijst: kiesMomenten(beurt.inst.aantal), nr: 0, uitslag: [] };
    toonBeurt({
      spel: NAAM,
      emoji: '🎙️',
      teamIndex: beurt.teamIndex,
      uitleg: `Jullie horen <b>${potje.lijst.length} quotes</b> van sportcommentatoren. Welk moment is het? Overleg en typ het in.<br>
        Zonder hulp <b>3 punten</b>, met een hint <b>2</b>, met vier keuzes <b>1</b>.`,
      knop: 'Zet het geluid aan en start 🔊',
      verder: () => toonQuote(),
      terug: () => beurt.stop(),
    });
  }

  function spelkop() {
    return `<div class="spelkop">
      <button class="terug" data-actie="stop">✕ Stop</button>
      <div class="wie-speelt">${teamLabel(potje.team)}</div>
      <span class="quiz-voortgang">Moment ${potje.nr + 1}/${potje.lijst.length}</span>
    </div>`;
  }

  function toonQuote() {
    const m = potje.lijst[potje.nr];
    potje.stap = 'quote';
    potje.typen = false;
    potje.melding = '';
    potje.gok = '';
    toonScherm(`
      ${spelkop()}
      <div class="moment schuif-in">
        <div class="moment-kaart" data-id="${m.id}">
          <div class="moment-mic">🎙️</div>
          <blockquote class="moment-quote">“${quoteHtml(m)}”</blockquote>
          <div class="moment-bron">🎙️ Vrij naar het commentaar
            <button class="moment-nog" data-actie="luister">🔊 Nog een keer</button></div>
        </div>
        <div class="moment-hint" id="moment-hint" hidden>💡 ${esc(m.hint)}</div>
        <div class="moment-acties" id="moment-acties"></div>
      </div>
    `, {
      stop: () => { if (confirm('Stoppen? Deze beurt telt dan niet en jullie mogen straks opnieuw.')) potje.beurt.stop(); },
      luister: () => Spraak.zeg(stemTekst(m)),
    });
    Spraak.zeg(stemTekst(m));
    toonActies();
  }

  function punten() {
    return { quote: 3, hint: 2, keuzes: 1 }[potje.stap];
  }

  function knop(actie, tekst, klasse = 'goud') {
    return `<button class="knop ${klasse}" data-k="${actie}">${tekst}</button>`;
  }

  // Knoppen onder de quote, afhankelijk van de stap.
  function toonActies() {
    const m = potje.lijst[potje.nr];
    const el = document.getElementById('moment-acties');
    const melding = potje.melding ? `<div class="moment-melding">${potje.melding}</div>` : '';
    document.getElementById('moment-hint').hidden = potje.stap === 'quote';
    if (potje.typen) {
      el.innerHTML = `<p>Typ in welk moment het is, of over wie het gaat. Precies hoeft niet en typfouten mogen.</p>
        <input class="moment-invoer" id="moment-invoer" type="text" autocomplete="off" autocorrect="off"
          autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Bijv. de naam van de sporter">
        <div class="knoppen">${knop('check', `✔️ Controleer (${punten()} ${punten() === 1 ? 'punt' : 'punten'})`)}${knop('terug', '← Toch niet', 'licht')}</div>`;
      const invoer = el.querySelector('#moment-invoer');
      invoer.addEventListener('keydown', e => { if (e.key === 'Enter') controleer(); });
      setTimeout(() => invoer.focus(), 50);
    } else if (potje.stap === 'quote') {
      el.innerHTML = `${melding}<p>Weten jullie welk moment dit is? Overleg en typ het in!</p>
        <div class="knoppen">${knop('weten', '⌨️ We weten het! (3 punten)')}${knop('hint', '💡 Geef een hint', 'licht')}</div>`;
    } else if (potje.stap === 'hint') {
      el.innerHTML = `${melding}<p>Weten jullie het nu? Een goed antwoord is nog <b>2 punten</b>.</p>
        <div class="knoppen">${knop('weten', '⌨️ We weten het! (2 punten)')}${knop('keuzes', '🔤 Laat 4 keuzes zien', 'licht')}</div>`;
    } else if (potje.stap === 'keuzes') {
      const opties = schud([m, ...afleiders(m)]);
      el.innerHTML = `${melding}<p>Welke is het? (1 punt)</p>
        <div class="quiz-antwoorden">${opties.map((o, i) => `
          <button class="quiz-antwoord" data-keuze="${o.id}"><span class="quiz-letter">${LETTERS[i]}</span><span>${esc(o.keuze)}</span></button>`).join('')}</div>`;
      el.querySelectorAll('[data-keuze]').forEach(b => b.addEventListener('click', () => {
        potje.gok = b.dataset.keuze === m.id ? '' : MOMENTEN.find(x => x.id === b.dataset.keuze).keuze;
        resultaat(b.dataset.keuze === m.id ? 1 : 0);
      }));
    }
    el.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k === 'weten') { potje.typen = true; toonActies(); }
      else if (k === 'terug') { potje.typen = false; toonActies(); }
      else if (k === 'check') controleer();
      else if (k === 'hint') { potje.stap = 'hint'; potje.melding = ''; toonActies(); }
      else if (k === 'keuzes') { potje.stap = 'keuzes'; potje.melding = ''; toonActies(); }
    }));
  }

  // Getypt antwoord nakijken. Goed: punten. Fout: door naar de volgende stap.
  function controleer() {
    const m = potje.lijst[potje.nr];
    const tekst = document.getElementById('moment-invoer').value.trim();
    if (!tekst) return;
    potje.gok = tekst;
    if (klopt(m, tekst)) { resultaat(punten()); return; }
    potje.typen = false;
    if (potje.stap === 'quote') {
      potje.stap = 'hint';
      potje.melding = `❌ “${esc(tekst)}” is het niet. Hier is een hint!`;
    } else {
      potje.stap = 'keuzes';
      potje.melding = `❌ “${esc(tekst)}” is het ook niet. Kies uit vier.`;
    }
    toonActies();
  }

  // Drie andere momenten als foute keuzes, liefst uit dezelfde sport.
  function afleiders(m) {
    const andere = schud(MOMENTEN.filter(x => x.id !== m.id));
    const zelfde = andere.filter(x => x.sport === m.sport);
    return [...zelfde, ...andere.filter(x => x.sport !== m.sport)].slice(0, 3);
  }

  /* ---------- Onthulling per moment ---------- */

  function resultaat(p) {
    const m = potje.lijst[potje.nr];
    potje.uitslag.push({ m, punten: p });
    potje.typen = false;
    const laatste = potje.nr + 1 >= potje.lijst.length;
    toonScherm(`
      ${spelkop()}
      <div class="moment-uitleg schuif-in">
        ${m.foto && fotoVan(m.foto) ? `<img class="moment-foto" src="${fotoVan(m.foto)}" alt="${esc(m.foto)}">` : '<div class="moment-foto leeg">🏆</div>'}
        <div class="moment-tekst">
          <div class="moment-punten ${p ? 'goed' : ''}">${p ? `✅ +${p} ${p === 1 ? 'punt' : 'punten'}` : '❌ Geen punten'}</div>
          <h2>${esc(m.kort)}</h2>
          ${potje.gok ? `<div class="moment-gok">${p ? 'Jullie antwoord' : 'Jullie zeiden'}: “${esc(potje.gok)}”</div>` : ''}
          <p>${esc(m.antwoord)}</p>
          <blockquote class="moment-quote klein">“${quoteHtml(m, true)}”</blockquote>
          <div class="moment-bron">🎙️ Vrij naar het commentaar</div>
        </div>
      </div>
      <div class="knoppen"><button class="knop goud groot" data-actie="verder">${laatste ? 'Klaar! Bekijk de score ▶️' : 'Volgende moment ▶️'}</button></div>
    `, {
      stop: () => { if (confirm('Stoppen? Deze beurt telt dan niet en jullie mogen straks opnieuw.')) potje.beurt.stop(); },
      verder: () => {
        if (laatste) { einde(); return; }
        potje.nr += 1;
        toonQuote();
      },
    });
    if (p === 3) confetti();
  }

  function einde() {
    const u = potje.uitslag;
    const punten = u.reduce((s, x) => s + x.punten, 0);
    const geraden = u.filter(x => x.punten).length;
    potje.beurt.klaar({
      punten,
      tekst: `${geraden} van ${u.length} geraden`,
      titel: `${geraden} van de ${u.length} momenten geraden!`,
      emoji: geraden === u.length ? '🏆' : geraden >= u.length / 2 ? '👏' : '🎅',
      details: `<ul class="tijden-lijst">${u.map(x => `<li><span>${esc(x.m.kort)}</span><b>${x.punten ? '+' + x.punten : '0'}</b></li>`).join('')}</ul>`,
      feest: geraden === u.length,
    });
  }

  registreerSpel({
    id: 'moment',
    naam: NAAM,
    emoji: '🎙️',
    minuten: 14,
    kort: 'Je hoort een sportcommentator. Over welk iconisch sportmoment gaat het?',
    film: 'Je hoort een quote van een sportcommentator, maar de namen zijn weggepiept. Over welk beroemd sportmoment gaat het? Typ het in. Zonder hulp levert het de meeste punten op.',
    instellingen: {
      aantal: { label: 'Quotes per team', standaard: 5, min: 3, max: Math.floor(MOMENTEN.length / 3), stap: 1 },
    },
    stappen: inst => [
      { icoon: '🎙️', tekst: `Jullie horen <b>${inst.aantal} quotes</b> van sportcommentatoren. Namen zijn weggepiept.` },
      { icoon: '⌨️', tekst: 'Weet je welk moment het is? <b>Typ het in</b>. Een naam of het moment is genoeg, typfouten mogen.' },
      { icoon: '💡', tekst: 'Fout of geen idee? Dan krijg je een <b>hint</b> (sport en jaar), en daarna <b>vier keuzes</b>.' },
      { icoon: '🏆', tekst: 'Daarna zie je wat er echt gebeurde, met foto.' },
    ],
    punten: () => 'Zonder hulp <b>3 punten</b>, na de hint <b>2 punten</b>, met de vier keuzes <b>1 punt</b>.',
    plaatje: () => `
      <div class="plaat plaat-moment">
        <div class="moment-mini-mic">🎙️</div>
        <div class="moment-mini-ballon">“Wat een goal van <span>▇▇▇▇</span>!”</div>
        <div class="moment-mini-golven"><i></i><i></i><i></i></div>
      </div>`,
    speelBeurt,
    // Voor tools/maak_stem.py: alle quotes, voorgelezen door een mannenstem (de commentator).
    voorleesExtra: () => MOMENTEN.map(m => ({ tekst: stemTekst(m), ...STEM })),
  });
})();
