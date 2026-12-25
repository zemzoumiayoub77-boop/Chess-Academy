# Code enseignant + audit d'adaptation : 3 langues × tailles d'écran × toutes les routes (pas de débordement horizontal, pas d'erreur JS).
import sys
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
res = []
def check(n, ok, i=""): res.append(ok); print("PASS" if ok else "FAIL", n, i)
ROUTES = ["", "learn", "pieces", "rules", "openings", "tactics", "strategy", "middlegame", "endgames", "board", "puzzles", "computer", "two-players", "tournament", "progress", "teacher", "settings"]
PARTS = sys.argv[1:] or ["pin", "ar", "fr", "en"]  # pour lancer les parties en parallèle
SIZES = [(360, 640), (390, 844), (768, 1024), (1024, 768), (1366, 768), (1920, 1080)]
with sync_playwright() as p:
    b = p.chromium.launch()
    errs = []
    if "pin" in PARTS:
        ctx = b.new_context(viewport={"width": 1366, "height": 800}); page = ctx.new_page()
        page.on("pageerror", lambda e: errs.append(str(e))); page.on("dialog", lambda d: d.accept())
        page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=pin-need-teacher]")
        check("réglages : gestion du code demande le mode enseignant", True)
        page.click("[data-testid=mode-toggle]")  # passe en mode enseignant (pas de code)
        page.wait_for_selector("[data-testid=pin-panel]")
        page.fill("[data-testid=pin-new]", "12"); page.fill("[data-testid=pin-confirm]", "12"); page.click("[data-testid=pin-save]")
        check("code trop court refusé", page.locator("[data-testid=pin-feedback]").is_visible())
        page.fill("[data-testid=pin-new]", "2468"); page.fill("[data-testid=pin-confirm]", "2469"); page.click("[data-testid=pin-save]")
        check("codes différents refusés", "pin-feedback" and page.locator("[data-testid=pin-feedback]").is_visible())
        page.fill("[data-testid=pin-new]", "2468"); page.fill("[data-testid=pin-confirm]", "2468"); page.click("[data-testid=pin-save]")
        page.wait_for_selector("[data-testid=pin-recovery-shown]")
        recovery = page.locator("[data-testid=pin-recovery-shown] p").nth(1).inner_text().strip()
        check("code défini + code de secours affiché (12 car.)", len(recovery) == 12, recovery)
        stored = page.evaluate("localStorage.getItem('chess-academy.teacherPin.v1')")
        check("code non stocké en clair", "2468" not in stored)
        # verrouiller
        page.click("[data-testid=pin-lock]")
        page.wait_for_selector("[data-testid=pin-need-teacher]")
        check("verrouillage → mode élève", True)
        page.goto(URL + "#/teacher"); page.wait_for_selector("[data-testid=teacher-switch]")
        page.click("[data-testid=teacher-switch]"); page.wait_for_selector("[data-testid=pin-dialog]")
        check("passage enseignant demande le code", True)
        page.fill("[data-testid=pin-input]", "0000"); page.click("[data-testid=pin-submit]")
        check("mauvais code refusé", "4" in page.locator("[data-testid=pin-msg]").inner_text() and page.locator("[data-testid=teacher-csv]").count() == 0)
        page.fill("[data-testid=pin-input]", "2468"); page.click("[data-testid=pin-submit]")
        page.wait_for_selector("[data-testid=teacher-csv]")
        check("bon code → tableau enseignant", True)
        # persistance : rechargement => retour en mode élève
        page.reload(); page.wait_for_selector("[data-testid=teacher-switch]")
        check("après rechargement : mode élève (verrou conservé)", True)
        # blocage après 5 erreurs
        page.click("[data-testid=teacher-switch]")
        for _ in range(5):
            page.fill("[data-testid=pin-input]", "1111"); page.click("[data-testid=pin-submit]")
        check("blocage après 5 erreurs", page.locator("[data-testid=pin-msg]").inner_text().count(" ") >= 1 and page.locator("[data-testid=teacher-csv]").count() == 0)
        page.fill("[data-testid=pin-input]", "2468"); page.click("[data-testid=pin-submit]")
        check("même le bon code est refusé pendant le blocage", page.locator("[data-testid=teacher-csv]").count() == 0)
        # code de secours
        page.click("[data-testid=pin-forgot]"); page.fill("[data-testid=pin-recovery]", "AAAAAAAAAAAA"); page.click("[data-testid=pin-submit]")
        check("faux code de secours refusé", page.locator("[data-testid=teacher-csv]").count() == 0)
        page.fill("[data-testid=pin-recovery]", recovery.lower()); page.click("[data-testid=pin-submit]")
        page.wait_for_selector("[data-testid=teacher-csv]")
        check("code de secours → accès + code supprimé", page.evaluate("localStorage.getItem('chess-academy.teacherPin.v1')") is None)

    # audit écrans/langues
    bad = []
    LANGS = [l for l in ["ar", "fr", "en"] if l in PARTS]
    for lang in LANGS:
        for (w, h) in SIZES:
            c2 = b.new_context(viewport={"width": w, "height": h}, has_touch=w < 800, is_mobile=w < 800)
            pg = c2.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(URL); pg.evaluate(f"localStorage.setItem('chess-academy.settings.v1', JSON.stringify({{lang:'{lang}',theme:'dark',mode:'teacher'}}))")
            for r in ROUTES:
                pg.goto(URL + "#/" + r); pg.wait_for_timeout(250)
                ov = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                if ov > 1: bad.append((lang, w, r, ov))
            c2.close()
    # menu latéral visible sur ordinateur dans les 3 langues, caché (menu ☰) sur téléphone ; plus de mention des superviseurs
    side = []
    for lang in ["ar", "fr", "en"] if "pin" in PARTS else []:
        for (w, h, want) in [(1366, 768, True), (1920, 1080, True), (390, 844, False)]:
            c3 = b.new_context(viewport={"width": w, "height": h}); q = c3.new_page()
            q.goto(URL); q.evaluate(f"localStorage.setItem('chess-academy.settings.v1', JSON.stringify({{lang:'{lang}',theme:'dark',mode:'student'}}))")
            q.goto(URL + "#/"); q.reload(); q.wait_for_selector("aside nav a"); q.wait_for_timeout(500)
            box = q.locator("aside").bounding_box()
            vis = box["x"] >= -1 and box["x"] + box["width"] <= w + 1
            if vis != want: side.append((lang, w, box))
            if "Izem" in q.content() or "إيزم" in q.content(): side.append((lang, w, "superviseurs"))
            c3.close()
    if "pin" in PARTS: check("menu latéral : visible sur PC / caché sur téléphone (ar, fr, en)", not side, str(side))
    if LANGS: check(f"aucun débordement horizontal ({len(LANGS)*len(SIZES)*len(ROUTES)} pages, {', '.join(LANGS)})", not bad, str(bad[:8]))
    check("aucune erreur JS", not errs, str(errs[:2]))
    b.close()
print(f"{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
