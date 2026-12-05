import sys
# Speelt een hele avond door: teams, uitleg, teamkeuze, alle spellen, tussenstand, finale.
# Gebruik: python3 tests/test_spel.py <map-voor-screenshots> [url]
from playwright.sync_api import sync_playwright
import json
import pathlib
URL = sys.argv[2] if len(sys.argv) > 2 else (pathlib.Path(__file__).resolve().parent.parent / "index.html").as_uri()
OUT = sys.argv[1]
fouten = []
KIES = """(goed) => {
  const n = [...document.querySelectorAll('.persoon .naam')].map(e=>e.textContent);
  const med = document.querySelector('.ronde-label').textContent.includes('🥇');
  const it = med ? KERST_DATA.medailles.items : KERST_DATA.instagram.items;
  const l = it.find(i=>i.naam===n[0]).waarde, r = it.find(i=>i.naam===n[1]).waarde;
  if (r === l) return goed ? 'hoger' : 'gelijk';  // gelijk telt altijd als goed
  const juist = r > l ? 'hoger' : 'lager';
  return goed ? juist : (juist === 'hoger' ? 'lager' : 'hoger'); }"""
STAND = "JSON.stringify([0,1,2].map(i => Stand.totaal(i)))"
QUIZ = """(goed) => {
  const v = document.querySelector('.quiz-vraag').textContent;
  const q = Object.values(KERST_DATA.sportquiz).flatMap(n => n.vragen).find(q => q.v === v);
  const ops = [...document.querySelectorAll('.quiz-antwoord span:last-child')].map(e => e.textContent);
  const i = ops.indexOf(q.a[0]);
  return goed ? i : (i + 1) % 4; }"""


def klik(pg, sel, wacht=250):
    pg.click(sel)
    pg.wait_for_timeout(wacht)


def schiet(pg, naam, heel=False):
    pg.screenshot(path=f"{OUT}/{naam}.png", full_page=heel)


def hoger_lager(pg, team, rondes):
    """rondes: per ronde hoeveel goed (7 = doel gehaald, anders daarna één fout)."""
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for r, aantal in enumerate(rondes):
        for k in range(aantal):
            if k == 1 and team == 1 and r == 0:
                schiet(pg, "05_hl_vraag")
            pg.click(f"[data-actie={pg.evaluate(KIES, True)}]")
            pg.wait_for_timeout(2900 if k < aantal - 1 or aantal < 7 else 2400)
        if aantal < 7:
            # Bewust fout antwoorden; bij precies evenveel kan dat niet, dan eerst door.
            while pg.evaluate(KIES, False) == 'gelijk':
                pg.click("[data-actie=hoger]"); pg.wait_for_timeout(2900)
            pg.click(f"[data-actie={pg.evaluate(KIES, False)}]")
            pg.wait_for_timeout(3300)
        if r < len(rondes) - 1:
            if team == 1:
                schiet(pg, "05_hl_tussen")
            klik(pg, "[data-actie=verder]")
            if team == 1:
                pg.wait_for_timeout(300); schiet(pg, "05_hl_medailles")


def f1(pg, team, tikken):
    """tikken: per start een lijst (vak, ms na GO) of (vak, 'vals')."""
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for s, start in enumerate(tikken):
        for vak, t in start:
            if t == 'vals':
                pg.wait_for_timeout(2000)
                pg.dispatch_event(f'[data-vak="{vak}"]', 'pointerdown')
        pg.wait_for_selector(".race-status.go", timeout=12000)
        for vak, t in sorted([x for x in start if x[1] != 'vals'], key=lambda x: x[1]):
            pg.wait_for_timeout(t)
            pg.dispatch_event(f'[data-vak="{vak}"]', 'pointerdown')
        pg.wait_for_timeout(2400)
        if team == 0 and s == 0:
            schiet(pg, "09_f1_na_start")
        pg.click("#na-race button")
        pg.wait_for_timeout(300)


def wie_ben_ik(pg, team, rondes, foto=False):
    """rondes: per ronde een lijst tikken ('goed'/'pas'). Elke ronde duurt 30 seconden."""
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for r, zones in enumerate(rondes):
        pg.wait_for_timeout(3300)
        for z in zones:
            pg.dispatch_event(f'[data-zone="{z}"]', 'pointerdown')
            pg.wait_for_timeout(250)
        if foto and r == 0:
            schiet(pg, "15_wbi_spel")
        if foto and r == 1:
            schiet(pg, "15_wbi_uitbeelden")
        pg.wait_for_selector("[data-actie=verder]", timeout=40000)
        pg.wait_for_timeout(300)
        if r < len(rondes) - 1:
            if foto:
                schiet(pg, "15_wbi_tussen")
            klik(pg, "[data-actie=verder]")


def quiz(pg, team, plan, foto=False):
    """plan: per speler een lijst goed/fout (vragen: makkelijk, gemiddeld, ...)."""
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for s, antwoorden in enumerate(plan):
        if foto and s == 0:
            schiet(pg, "13_quiz_speler")
        klik(pg, "[data-actie=start]")
        for k, goed in enumerate(antwoorden):
            if foto and s == 0 and k == 0:
                schiet(pg, "13_quiz_vraag")
            klik(pg, f"[data-actie=antwoord][data-i='{pg.evaluate(QUIZ, goed)}']", 400)
            if foto and s == 0 and k < 2:
                schiet(pg, f"13_quiz_antwoord_{k}")
            klik(pg, "#quiz-verder")


MOMENT_JUIST = """() => {
  const id = document.querySelector('.moment-kaart').dataset.id;
  return [...document.querySelectorAll('[data-keuze]')].findIndex(b => b.dataset.keuze === id); }"""

# Een goed antwoord om in te typen: de eerste regel van `goed`, met een typfout erin.
MOMENT_ANTWOORD = """() => {
  const id = document.querySelector('.moment-kaart').dataset.id;
  const m = KERST_DATA.momenten.find(x => x.id === id);
  const t = m.goed[0].split('+').map(d => d.split('|')[0]).join(' ');
  // typfout (twee letters omgedraaid) in het langste woord, als dat lang genoeg is
  const w = t.split(' ').reduce((a, b) => b.length > a.length ? b : a, '');
  return w.length > 6 ? t.replace(w, w.slice(0, 2) + w[3] + w[2] + w.slice(4)) : t; }"""


def moment_typ(pg, goed, foto=None):
    klik(pg, "[data-k=weten]")
    tekst = pg.evaluate(MOMENT_ANTWOORD) if goed else "weet ik veel"
    pg.fill("#moment-invoer", tekst)
    if foto:
        schiet(pg, foto)
    klik(pg, "[data-k=check]")


def moment(pg, team, plan, foto=False):
    """plan per quote: 'direct' (typt goed: 3), 'hint' (hint, dan goed: 2), 'foutgok' (fout getypt,
    hint, dan goed: 2), 'keuze' (1), 'mis' (keuze fout: 0), 'fout' (twee keer fout getypt, keuze fout: 0)."""
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for k, stap in enumerate(plan):
        if foto and k == 0:
            schiet(pg, "17_moment_quote")
        if stap == "direct":
            moment_typ(pg, True, "17_moment_typen" if foto else None)
        elif stap in ("foutgok", "fout"):
            moment_typ(pg, False)
            if foto:
                schiet(pg, "17_moment_foutgok")
            if stap == "foutgok":
                moment_typ(pg, True)
            else:
                moment_typ(pg, False)
                klik(pg, f"[data-keuze]:nth-child({(pg.evaluate(MOMENT_JUIST) + 1) % 4 + 1})")
        else:
            klik(pg, "[data-k=hint]")
            if stap == "hint":
                moment_typ(pg, True)
            else:
                klik(pg, "[data-k=keuzes]")
                if foto:
                    schiet(pg, "17_moment_keuzes")
                juist = pg.evaluate(MOMENT_JUIST)
                klik(pg, f"[data-keuze]:nth-child({(juist if stap == 'keuze' else (juist + 1) % 4) + 1})")
        if foto and k <= 1:
            schiet(pg, f"17_moment_uitleg_{k}")
        klik(pg, "[data-actie=verder]")


def teken_boom(pg, kleur=None):
    """Tekent een kerstboompje (driehoek + stam) met de muis op het tekenvel."""
    box = pg.locator("#tk-canvas").bounding_box()
    x, y, w, h = box["x"], box["y"], box["width"], box["height"]
    if kleur is not None:
        pg.click(f".tk-kleur >> nth={kleur}")
    lijnen = [
        [(0.5, 0.15), (0.3, 0.7), (0.7, 0.7), (0.5, 0.15)],
        [(0.46, 0.7), (0.46, 0.85), (0.54, 0.85), (0.54, 0.7)],
    ]
    for lijn in lijnen:
        pg.mouse.move(x + w * lijn[0][0], y + h * lijn[0][1])
        pg.mouse.down()
        for (a, b) in lijn[1:]:
            pg.mouse.move(x + w * a, y + h * b, steps=12)
        pg.mouse.up()


def teken_typ(pg, tekst, wacht=300):
    pg.fill("#tk-invoer", tekst)
    klik(pg, "#tk-check", wacht)


def tekenen(pg, team, plan, foto=False):
    """plan per tekenaar: (hints, 'goed'|'nee'|'tijd'). 'goed' typt het woord met een typfout
    of langere vorm, 'nee' typt eerst iets fouts, 'tijd' laat de klok aflopen. De eerste
    tekenaar laat ook de tekentijd aflopen (en test terug/wissen), de rest tikt op Klaar."""
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for k, (hints, uitkomst) in enumerate(plan):
        if foto and k == 0:
            schiet(pg, "17t_teken_tekenaar")
        klik(pg, "[data-actie=woord]")
        woord = pg.inner_text(".teken-woord").strip().lower()
        if foto and k == 0:
            schiet(pg, "17t_teken_woord")
        klik(pg, "[data-actie=start]", 500)
        teken_boom(pg, kleur=2)
        if k == 0:
            klik(pg, "#tk-terug", 200)
            klik(pg, "#tk-wis", 200)
            klik(pg, "#tk-terug", 200)  # wissen ongedaan
            pg.click("[data-dikte=dik]")
            teken_boom(pg, kleur=1)
            if foto:
                schiet(pg, "17t_teken_tekenen")
            pg.evaluate("tekenTijdOp()"); pg.wait_for_timeout(1400)
        else:
            klik(pg, "#tk-klaar")
        if foto and k == 0:
            schiet(pg, "17t_teken_doorgeven")
        klik(pg, "[data-actie=raden]")
        for h in range(hints):
            klik(pg, "#teken-hint")
        # typfout of langere vorm: "schaatsen", "zchaats"
        gok = woord + "en" if (k % 2 == 0 and len(woord) > 4) else woord.replace("s", "z", 1)
        if uitkomst == "nee":
            teken_typ(pg, "weet ik veel")
            assert pg.is_visible("#tk-melding"), "geen melding bij fout antwoord"
            if foto:
                schiet(pg, "17t_teken_fout")
        if foto and k == 1:
            pg.fill("#tk-invoer", gok)
            schiet(pg, "17t_teken_raden")
        if uitkomst in ("goed", "nee"):
            teken_typ(pg, gok)
        else:
            pg.fill("#tk-invoer", "iets heel anders")
            pg.evaluate("tekenTijdOp()"); pg.wait_for_timeout(1400)
        if foto and k <= 1:
            schiet(pg, f"17t_teken_uitslag_{k}")
        klik(pg, "[data-actie=verder]")


def schatten(pg, team, getallen, foto=False):
    klik(pg, f"[data-actie=kies][data-team='{team}']")
    klik(pg, "[data-actie=verder]")
    for k, g in enumerate(getallen):
        for t in g:
            pg.click(f"[data-toets='{t}']")
        if foto and k == 0:
            schiet(pg, "17_schat_vraag")
        klik(pg, "#schat-verder")


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width": 1024, "height": 768}, has_touch=True)
    pg.on("pageerror", lambda e: fouten.append(str(e)))
    pg.on("dialog", lambda d: d.accept())
    pg.goto(URL)
    pg.evaluate("""localStorage.clear();
      localStorage.setItem('kerst.film.geluid', 'false');
      localStorage.setItem('kerst.inst.startlichten', JSON.stringify({starts: 2}));
      localStorage.setItem('kerst.inst.wie-ben-ik', JSON.stringify({duur: 30}));
      localStorage.setItem('kerst.inst.sportquiz', JSON.stringify({vragen: 2}));
      localStorage.setItem('kerst.inst.schatten', JSON.stringify({aantal: 4}));""")
    pg.reload(); pg.wait_for_timeout(600)
    schiet(pg, "01_home")
    schiet(pg, "01_home_heel", heel=True)
    print("foto's kapot:", pg.evaluate("[...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src)"))
    # Filmpje
    klik(pg, ".film-groot-play", 1800); schiet(pg, "02_film_1")
    pg.wait_for_timeout(13500); schiet(pg, "02_film_3")
    pg.wait_for_timeout(5500); schiet(pg, "02_film_4")
    pg.click(".film-balk [data-film=speel]")
    # Start: teams zijn leeg, dus eerst teams invullen
    klik(pg, "[data-actie=verder]")
    leden = [["Oma", "Dylan", "Lotte"], ["Opa", "Papa", "Sem"], ["Mama", "Tante Ans", "Noor"]]
    for i, namen in enumerate(leden):
        for n in namen:
            sel = f"form[data-team='{i}'] input"
            pg.fill(sel, n); pg.press(sel, "Enter")
    schiet(pg, "03_teams")
    klik(pg, "[data-actie=klaar]")
    # Spel 1: Hoger of lager. Team Groen begint (niet op volgorde).
    schiet(pg, "04_intro_hl")
    klik(pg, "[data-actie=verder]")
    schiet(pg, "04_teamkeuze")
    hoger_lager(pg, 1, [2, 0])
    schiet(pg, "06_hl_beurt_klaar")
    klik(pg, "[data-actie=verder]")
    schiet(pg, "07_teamkeuze_1_klaar")
    hoger_lager(pg, 0, [7, 7]); klik(pg, "[data-actie=verder]")
    hoger_lager(pg, 2, [0, 3]); klik(pg, "[data-actie=verder]")
    schiet(pg, "08_uitslag_hl", heel=True)
    print("na HL:", pg.evaluate(STAND))
    # Spel 2: F1 per team, 2 starts
    klik(pg, "[data-actie=verder]"); schiet(pg, "08_intro_f1")
    klik(pg, "[data-actie=verder]")
    f1(pg, 0, [[(0, 200), (1, 260), (2, 330)], [(0, 210), (1, 'vals'), (2, 300)]])
    schiet(pg, "10_f1_team_klaar")
    klik(pg, "[data-actie=verder]")
    f1(pg, 2, [[(0, 250), (1, 250), (2, 250)], [(0, 250), (1, 250), (2, 250)]]); klik(pg, "[data-actie=verder]")
    f1(pg, 1, [[(0, 180), (1, 190), (2, 200)], [(0, 180), (1, 190), (2, 200)]]); klik(pg, "[data-actie=verder]")
    schiet(pg, "11_uitslag_f1", heel=True)
    print("na F1:", pg.evaluate(STAND))
    # Spel 3: Sportquiz (2 vragen per speler)
    klik(pg, "[data-actie=verder]"); schiet(pg, "12_intro_quiz")
    klik(pg, "[data-actie=verder]")
    # 2 vragen per speler = makkelijk (1) + gemiddeld (2). Verwacht: 1+2+1 = 4, 3x3 = 9, 0.
    quiz(pg, 0, [[True, True], [True, False], [False, False]], foto=True)
    schiet(pg, "13_quiz_klaar"); klik(pg, "[data-actie=verder]")
    quiz(pg, 1, [[True, True]] * 3); klik(pg, "[data-actie=verder]")
    quiz(pg, 2, [[False, False]] * 3); klik(pg, "[data-actie=verder]")
    schiet(pg, "13_uitslag_quiz", heel=True)
    print("na quiz:", pg.evaluate(STAND))
    # Spel 4: Wie ben ik? (2 rondes van 30 seconden)
    klik(pg, "[data-actie=verder]"); schiet(pg, "14_intro_wbi")
    klik(pg, "[data-actie=verder]")
    wie_ben_ik(pg, 2, [["goed", "goed", "pas", "goed"], ["goed"]], foto=True)
    schiet(pg, "16_wbi_klaar"); klik(pg, "[data-actie=verder]")
    wie_ben_ik(pg, 0, [["goed"], []]); klik(pg, "[data-actie=verder]")
    wie_ben_ik(pg, 1, [["pas", "goed", "goed"], ["goed", "goed"]]); klik(pg, "[data-actie=verder]")
    schiet(pg, "16_uitslag_wbi", heel=True)
    print("na WBI:", pg.evaluate(STAND))
    # Spel 5: Raad het moment (5 quotes). Verwacht: 3+2+2+1+0 = 8, 3+3+3+3+0 = 12, 0.
    klik(pg, "[data-actie=verder]"); schiet(pg, "17_intro_moment")
    klik(pg, "[data-actie=verder]")
    moment(pg, 0, ["direct", "foutgok", "hint", "keuze", "fout"], foto=True)
    schiet(pg, "17_moment_klaar"); klik(pg, "[data-actie=verder]")
    moment(pg, 1, ["direct"] * 4 + ["mis"]); klik(pg, "[data-actie=verder]")
    moment(pg, 2, ["mis"] * 5); klik(pg, "[data-actie=verder]")
    schiet(pg, "17_uitslag_moment", heel=True)
    print("na moment:", pg.evaluate(STAND))
    # Spel 6: Teken het! Mix makkelijk (3) / gemiddeld (4) / moeilijk (5), -1 per hint.
    # Verwacht: 3+3+0 = 6, 3+4+5 = 12, 0.
    klik(pg, "[data-actie=verder]"); schiet(pg, "17t_intro_teken")
    klik(pg, "[data-actie=verder]")
    tekenen(pg, 0, [(0, "nee"), (1, "goed"), (3, "tijd")], foto=True)
    schiet(pg, "17t_teken_klaar"); klik(pg, "[data-actie=verder]")
    tekenen(pg, 1, [(0, "goed")] * 3); klik(pg, "[data-actie=verder]")
    tekenen(pg, 2, [(0, "tijd")] * 3); klik(pg, "[data-actie=verder]")
    schiet(pg, "17t_uitslag_teken", heel=True)
    print("na tekenen:", pg.evaluate(STAND))
    # Spel 7: Schatten (4 vragen) + onthulling
    klik(pg, "[data-actie=verder]"); schiet(pg, "17_intro_schat")
    klik(pg, "[data-actie=verder]")
    schatten(pg, 0, ["300", "12", "1950", "7"], foto=True)
    goed = pg.evaluate("Opslag.lees('schatten.set').map(i => String(KERST_DATA.schatten[i].antwoord).replace('.', ','))")
    schiet(pg, "17_schat_klaar"); klik(pg, "[data-actie=verder]")
    schatten(pg, 1, goed); klik(pg, "[data-actie=verder]")
    schatten(pg, 2, ["1", "1", "1", "1"])
    klik(pg, "[data-actie=verder]")  # naar de onthulling
    for k in range(4):
        pg.wait_for_timeout(2400)
        if k == 0:
            schiet(pg, "18_onthul_gok")
        klik(pg, "[data-actie=toon]", 2000)
        if k == 0:
            schiet(pg, "18_onthul_antwoord")
        klik(pg, "#onthul-knoppen button")
    schiet(pg, "19_uitslag_schat", heel=True)
    print("na schatten:", pg.evaluate(STAND))
    klik(pg, "[data-actie=finale]", 1500); schiet(pg, "20_finale")
    klik(pg, "[data-actie=stand]"); schiet(pg, "21_stand")
    klik(pg, "[data-actie=terug]"); klik(pg, "[data-actie=home]", 600)
    schiet(pg, "22_home_na_afloop", heel=True)
    klik(pg, "[data-actie=instellingen]"); schiet(pg, "23_instellingen", heel=True)
    print("uitslagen:", json.dumps(pg.evaluate("Stand.alles()"))[:400])

    # Telefoon
    tf = b.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    tf.on("pageerror", lambda e: fouten.append(str(e)))
    tf.on("dialog", lambda d: d.accept())
    tf.goto(URL); tf.wait_for_timeout(500)
    tf.screenshot(path=f"{OUT}/20_tel_home.png", full_page=True)
    tf.click("[data-actie=verder]"); tf.wait_for_timeout(300)
    tf.click("[data-actie=klaar]"); tf.wait_for_timeout(300)  # teams zijn hier leeg
    tf.screenshot(path=f"{OUT}/21_tel_intro.png", full_page=True)
    tf.click("[data-actie=verder]"); tf.wait_for_timeout(300)
    tf.screenshot(path=f"{OUT}/22_tel_teamkeuze.png", full_page=True)
    tf.click("[data-actie=kies][data-team='0']"); tf.click("[data-actie=verder]"); tf.wait_for_timeout(500)
    tf.screenshot(path=f"{OUT}/23_tel_hl.png")
    print("scrollbreedte telefoon:", tf.evaluate("document.documentElement.scrollWidth"))
    b.close()
print("fouten:", fouten or "geen")
