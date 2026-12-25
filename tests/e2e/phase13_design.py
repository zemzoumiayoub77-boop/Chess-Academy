# Étape design : thèmes, jeux de pièces, animations, sons, accueil (3 langues × 4 largeurs × 2 thèmes), contraste.
# Arguments facultatifs : base | contrast | ar | fr | en, pour lancer les parties en parallèle (sans argument : tout).
import os, pathlib, sys, tempfile
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
PARTS = sys.argv[1:] or ["base", "contrast", "ar", "fr", "en"]
SHOTDIR = os.environ.get("E2E_SHOTS") or tempfile.gettempdir() + "/chess-academy-shots"
CONTRAST = (pathlib.Path(__file__).parent / "contrast.js").read_text(encoding="utf-8")
res = []
def check(n, ok, i=""): res.append(bool(ok)); print("PASS" if ok else "FAIL", n, i)
def center(page, sq):
    b = page.locator(f"main [data-square={sq}]").first.bounding_box()
    return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
def click(page, sq): page.mouse.click(*center(page, sq))
# espion audio : compte les sources réellement démarrées
SPY = """window.__snd = 0;
for (const C of [OscillatorNode, AudioBufferSourceNode]) { const s = C.prototype.start; C.prototype.start = function (...a) { window.__snd++; return s.apply(this, a) } }"""
SLIDES = """window.__sl = []; document.addEventListener('animationstart', e => { if (e.animationName === 'piece-slide') window.__sl.push(e.target.closest('[data-square]').dataset.square) })"""

with sync_playwright() as p:
    b = p.chromium.launch()
    errs = []
    if "base" in PARTS:
        ctx = b.new_context(viewport={"width": 1366, "height": 900}); ctx.add_init_script(SPY); ctx.add_init_script(SLIDES)
        page = ctx.new_page(); ext = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: ext.append(r.url) if not r.url.startswith((URL, "data:", "blob:")) else None)

        # --- réglages : chaque thème et chaque jeu de pièces change vraiment l'affichage
        page.goto(URL + "#/settings"); page.wait_for_selector("[data-board-choice]")
        dark = lambda: page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--board-dark').trim()")
        seen = set()
        for i in page.locator("[data-board-choice]").all(): i.click(); seen.add(dark())
        check("6 thèmes d'échiquier distincts", len(seen) == 6, str(seen))
        seen = set()
        for i in page.locator("[data-piece-choice]").all():
            i.click(); seen.add(page.locator("[role=img] [data-square=g1] svg").inner_html())
        check("4 jeux de pièces distincts", len(seen) == 4)
        check("32 pièces dans l'aperçu", page.locator("[role=img] [data-square] svg").count() == 32)
        page.click("[data-board-choice=wood]"); page.click("[data-piece-choice=royal]")
        page.reload(); page.wait_for_selector("[data-board-choice]")
        check("choix conservés après rechargement", page.evaluate("document.documentElement.dataset.board") == "wood"
              and page.get_attribute("[data-piece-choice=royal]", "aria-pressed") == "true")

        # --- animations et sons
        page.goto(URL + "#/board"); page.wait_for_selector("[data-square=e2]")
        check("aucun son avant un coup", page.evaluate("window.__snd") == 0)
        click(page, "e2"); click(page, "e4"); page.wait_for_timeout(350)
        check("coup par clic : la pièce glisse vers e4", page.evaluate("window.__sl") == ["e4"], str(page.evaluate("window.__sl")))
        n1 = page.evaluate("window.__snd"); check("coup : son joué", n1 > 0, str(n1))
        a, c = center(page, "e7"), center(page, "e5")
        page.mouse.move(*a); page.mouse.down(); page.mouse.move(*c, steps=6); page.mouse.up(); page.wait_for_timeout(300)
        check("glisser-déposer : pas d'animation en double", page.evaluate("window.__sl") == ["e4"] and page.locator("[data-square=e5] svg").count() == 1)
        n2 = page.evaluate("window.__snd"); check("glisser-déposer : son joué", n2 > n1)
        page.keyboard.press("ArrowLeft"); page.wait_for_timeout(300)
        check("annulation : animée mais silencieuse", page.evaluate("window.__sl") == ["e4", "e7"] and page.evaluate("window.__snd") == n2)
        page.keyboard.press("ArrowRight"); page.wait_for_timeout(300)
        page.click("[data-testid=sound-toggle]"); n3 = page.evaluate("window.__snd")
        click(page, "g1"); click(page, "f3"); page.wait_for_timeout(300)
        check("sons coupés : silence", page.evaluate("window.__snd") == n3)
        page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=look-animations]")
        check("bouton d'en-tête et réglage liés", page.get_attribute("[data-testid=look-sound]", "aria-checked") == "false")
        page.click("[data-testid=look-animations]")
        page.goto(URL + "#/board"); page.wait_for_selector("[data-square=e2]"); page.evaluate("window.__sl = []")
        click(page, "d2"); click(page, "d4"); page.wait_for_timeout(300)
        check("animations désactivées", page.evaluate("window.__sl") == [] and page.locator("[data-square=d4] svg").count() == 1)
        page.goto(URL + "#/"); page.wait_for_selector("[data-testid=demo-toggle]")
        before = page.locator("figure [role=img]").inner_html(); page.wait_for_timeout(1700)
        check("animations désactivées : l'accueil ne bouge pas", page.locator("figure [role=img]").inner_html() == before)
        page.click("[data-testid=demo-toggle]"); page.wait_for_timeout(1700)
        check("lecture manuelle de la partie célèbre", page.locator("figure [data-square=e4] svg").count() == 1)
        page.click("[data-testid=demo-toggle]")

        # --- mouvement réduit demandé par l'appareil
        r = b.new_context(viewport={"width": 1366, "height": 900}, reduced_motion="reduce").new_page()
        r.goto(URL); r.wait_for_selector("[data-testid=demo-toggle]"); r.wait_for_timeout(1800)
        check("mouvement réduit : partie à l'arrêt", r.locator("figure [data-square=e2] svg").count() == 1); r.context.close()

        # --- accueil : liens, nom, données réelles
        href = page.get_attribute("[data-testid=continue]", "href")
        page.click("[data-testid=continue]"); page.wait_for_selector("[data-testid=step-text]"); check("bouton principal → leçon", "/lesson/" in href, href)
        page.goto(URL + "#/"); page.click("[data-testid=daily-link]"); page.wait_for_selector("[data-testid=puzzle-panel]"); check("problème du jour → problème", True)
        page.goto(URL + "#/settings"); page.fill("[data-testid=profile-new-name]", "Salma"); page.click("[data-testid=profile-add]")
        page.goto(URL + "#/"); page.wait_for_function("document.querySelector('[data-testid=welcome]').innerText.includes('Salma')"); check("accueil : nom de l'élève", True)
        routes = [a.get_attribute("href") for a in page.locator("main a").all()]
        dead = []
        for h in sorted(set(routes)):
            page.goto(URL + h); page.wait_for_timeout(60)
            if page.locator("[data-testid=welcome]").count() or not page.locator("main h2, main [role=img], main button").count(): dead.append(h)
        check(f"{len(set(routes))} liens de l'accueil valides", not dead, str(dead))

        # --- hors ligne avec le nouveau contenu
        page.evaluate("navigator.serviceWorker.ready.then(() => 1)"); page.goto(URL + "#/"); page.reload(); page.wait_for_function("navigator.serviceWorker.controller !== null")
        ctx.set_offline(True); page.reload(); page.wait_for_selector("[data-testid=welcome]")
        check("accueil et thème hors ligne", page.evaluate("document.documentElement.dataset.board") == "wood" and page.locator("figure [data-square] svg").count() == 32)
        ctx.set_offline(False)
        check("aucune requête externe", not ext, str(ext[:3])); check("aucune erreur console", not errs, str(errs[:3]))


        # --- téléphone : le doigt posé sur l'échiquier décoratif fait défiler la page ; un nom très long ne déborde pas
        c = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); m = c.new_page(); m.goto(URL); m.wait_for_selector("figure [role=img]")
        def swipe(sel):  # doigt posé sur l'élément, puis 180 px vers le haut ; renvoie le défilement obtenu
            m.evaluate("scrollTo(0, 0)"); box = m.locator(sel).first.bounding_box(); y = int(min(box["y"] + 60, 800)); t = c.new_cdp_session(m)
            t.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 195, "y": y}]})
            for k in range(1, 16): t.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 195, "y": y - 12 * k}]}); m.wait_for_timeout(16)
            t.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); return m.evaluate("scrollY")
        d = swipe("figure [role=img]"); check("téléphone : défilement en touchant l'échiquier de l'accueil", d > 100, f"{d} px")
        m.goto(URL + "#/board"); m.wait_for_selector("[data-square=e2]"); d = swipe("main [role=img]")
        check("téléphone : l'échiquier de jeu, lui, ne fait pas défiler la page", d == 0, f"{d} px")
        m.goto(URL + "#/settings"); m.fill("[data-testid=profile-new-name]", "A" * 60); m.click("[data-testid=profile-add]"); m.goto(URL + "#/")
        m.wait_for_function("document.querySelector('[data-testid=welcome]').innerText.includes('AAAA')")
        check("nom de 60 lettres sans espace : pas de débordement", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")); c.close()

        # --- thème clair appliqué avant le chargement du code (pas d'éclair sombre)
        c = b.new_context(service_workers="block"); f = c.new_page(); f.goto(URL)
        f.evaluate("localStorage.setItem('chess-academy.settings.v1', JSON.stringify({lang:'fr',theme:'light',mode:'student'}))")
        f.route("**/assets/*.js", lambda r: r.abort()); f.reload()
        check("thème clair avant le chargement du code", f.evaluate("document.documentElement.dataset.theme") == "light" and f.locator("#root > *").count() == 0); c.close()

    # --- contraste des textes (WCAG AA) sur toutes les pages, 2 thèmes
    if "contrast" in PARTS:
        pages = ["", "learn", "tactics", "openings", "opening/italian", "lesson/king", "board", "puzzles", "puzzles/pz001", "computer", "two-players", "tournament", "progress", "teacher", "settings"]
        for theme in ["dark", "light"]:
            low = []; g = b.new_context(viewport={"width": 1366, "height": 900}, reduced_motion="reduce").new_page(); g.goto(URL)
            g.evaluate(f"localStorage.setItem('chess-academy.settings.v1', JSON.stringify({{lang:'fr',theme:'{theme}',mode:'teacher'}}))"); g.reload()
            for r in pages:
                g.goto(URL + "#/" + r); g.wait_for_timeout(350); low += [(r, x["text"], x["ratio"]) for x in g.evaluate(CONTRAST)]
            check(f"contraste suffisant sur {len(pages)} pages ({theme})", not low, str(low[:5])); g.context.close()

    # --- 3 langues × 4 largeurs × 2 thèmes : débordement, texte coupé, défilement tactile
    bad = []
    LANGS = [l for l in ["ar", "fr", "en"] if l in PARTS]
    for lang in LANGS:
        for (w, h) in [(390, 844), (768, 1024), (1366, 768), (1920, 1080)]:
            c2 = b.new_context(viewport={"width": w, "height": h}, has_touch=w < 800, is_mobile=w < 800, service_workers="allow"); g = c2.new_page()
            g.on("pageerror", lambda e: errs.append(str(e))); g.goto(URL)
            for theme in ["dark", "light"]:
                g.evaluate(f"localStorage.setItem('chess-academy.settings.v1', JSON.stringify({{lang:'{lang}',theme:'{theme}',mode:'student',boardTheme:'{'wood' if theme=='light' else 'academy'}',pieceSet:'{'royal' if theme=='light' else 'academy'}'}}))")
                for route, sel in [("", "[data-testid=next-lesson]"), ("settings", "[data-board-choice]")]:
                    g.goto(URL + "#/" + route); g.reload(); g.wait_for_selector(sel); g.wait_for_timeout(450)
                    o = g.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                    cut = g.evaluate("[...document.querySelectorAll('main a, main button, main h2, main h3, main p')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(e => e.innerText.slice(0,40))")
                    if o > 1 or cut: bad.append((lang, w, theme, route, o, cut[:3]))
                    hh = g.evaluate("[...new Set([...document.querySelectorAll('header button, header select')].map(e => Math.round(e.getBoundingClientRect().height)).filter(h => h))]")
                    if len(hh) != 1 or hh[0] < 44: bad.append((lang, w, theme, route, "hauteurs de l'en-tête", hh))
                    g.screenshot(path=f"{SHOTDIR}/{route or 'home'}_{lang}_{w}_{theme}.png", full_page=True)
            c2.close()
    if LANGS: check(f"accueil + réglages : {16 * len(LANGS)} écrans sans débordement ni texte coupé, en-tête aligné ({', '.join(LANGS)})", not bad, str(bad[:6]))
    check("aucune erreur JS", not errs, str(errs[:3]))
    b.close()
print(f"{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
