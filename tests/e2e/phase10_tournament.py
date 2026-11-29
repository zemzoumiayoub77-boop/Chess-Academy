import sys, tempfile, os, random
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
results = []
def check(name, ok, info=""):
    results.append(ok); print(("PASS" if ok else "FAIL"), name, info)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1366, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())

    page.goto(URL + "#/tournament"); page.wait_for_selector("[data-testid=tour-create]")
    # refus : 1 joueur
    page.locator("[data-testid=tour-players]").fill("Solo")
    page.locator("[data-testid=tour-create]").click()
    check("refuse moins de 2 joueurs", page.locator("[data-testid=tour-error]").is_visible())

    # Suisse, 6 joueurs, 3 rondes
    page.locator("[data-testid=tour-name]").fill("Tournoi test")
    page.locator("[data-testid=tour-players]").fill("Amina\nYassine\nSara\nOmar\nLina\nHamza")
    page.locator("[data-testid=tour-rounds]").fill("3")
    page.locator("[data-testid=tour-create]").click()
    page.wait_for_selector("[data-testid=round-1]", state="attached")
    page.locator("[data-testid=tab-rounds]").click()
    check("ronde 1 : 3 parties", page.locator("[data-testid=round-1] [data-testid=game]").count() == 3)
    # ronde suivante refusée tant que résultats manquants
    page.locator("[data-testid=tour-next]").click()
    check("ronde suivante refusée sans résultats", page.locator("[data-testid=tour-msg]").is_visible())
    random.seed(3)
    for r in range(1, 4):
        for g in range(3):
            page.locator(f"[data-testid=result-{r}-{g}]").select_option(["1-0", "0-1", "1/2-1/2"][(r + g) % 3])
        if r < 3:
            page.locator("[data-testid=tour-next]").click()
            page.wait_for_selector(f"[data-testid=round-{r+1}]", state="attached")
    check("tournoi terminé affiché", page.locator("[data-testid=tour-finished]").is_visible())
    page.locator("[data-testid=tab-standings]").click()
    rows = page.locator("[data-testid=standing-row]")
    check("classement : 6 lignes", rows.count() == 6)
    pts = [float(rows.nth(i).locator("td").nth(2).inner_text()) for i in range(6)]
    check("classement trié par points décroissants", pts == sorted(pts, reverse=True), str(pts))
    check("total points = 9 parties × 1", sum(pts) == 9, str(sum(pts)))

    # persistance après rechargement
    page.reload(); page.wait_for_selector("[data-testid=tour-item]")
    check("tournoi conservé après rechargement", page.locator("[data-testid=tour-item]").count() == 1)
    page.locator("[data-testid=tour-item] button").first.click()
    page.wait_for_selector("[data-testid=tour-finished]")
    check("résultats conservés après rechargement", page.locator("[data-testid=tour-finished]").is_visible())

    # CSV
    with page.expect_download() as dl:
        page.locator("[data-testid=tour-csv]").click()
    path = os.path.join(tempfile.gettempdir(), "tour.csv"); dl.value.save_as(path)
    txt = open(path, encoding="utf-8").read()
    check("CSV téléchargé (BOM, 6 joueurs, 9 parties)", txt.startswith("﻿") and "Amina" in txt and len([l for l in txt.splitlines() if l.strip()]) == 1 + 1 + 6 + 1 + 9, str(len(txt.splitlines())))

    # impression : barre latérale masquée en mode print
    page.emulate_media(media="print")
    check("impression : menu masqué", not page.locator("aside").is_visible())
    check("impression : classement et rondes visibles", page.locator("[data-testid=standings]").is_visible() and page.locator("[data-testid=round-1]").is_visible())
    pdf = os.path.join(tempfile.gettempdir(), "tour.pdf")
    page.pdf(path=pdf); check("PDF généré par le navigateur", os.path.getsize(pdf) > 1000, str(os.path.getsize(pdf)))
    page.emulate_media(media="screen")

    # Toutes-rondes 4 joueurs
    page.locator("button:has-text('← ").first.click() if False else page.locator('main button:has-text("←")').click()
    page.locator("[data-testid=tour-format-roundrobin]").click()
    page.locator("[data-testid=tour-name]").fill("RR")
    page.locator("[data-testid=tour-players]").fill("A\nB\nC\nD")
    page.locator("[data-testid=tour-create]").click()
    page.wait_for_selector("[data-testid=round-3]", state="attached")
    page.locator("[data-testid=tab-rounds]").click()
    check("toutes-rondes 4 joueurs : 3 rondes, 6 parties", page.locator("[data-testid=game]").count() == 6)
    check("pas de bouton ronde suivante", page.locator("[data-testid=tour-next]").count() == 0)

    # sauvegarde complète contient les tournois, restauration
    page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=profile-panel]")
    with page.expect_download() as d2:
        page.locator('[data-testid=backup-export-all]').click()
    bp = os.path.join(tempfile.gettempdir(), "backup.json"); d2.value.save_as(bp)
    import json
    data = json.load(open(bp))
    check("sauvegarde complète : 2 tournois", len(data.get("tournaments", [])) == 2)

    # suppression
    page.goto(URL + "#/tournament"); page.wait_for_selector("[data-testid=tour-item]")
    page.locator("[data-testid=tour-item] button:nth-child(3)").first.click()
    page.wait_for_timeout(300)
    check("suppression", page.locator("[data-testid=tour-item]").count() == 1)

    # hors ligne : l'appli se charge toujours
    page.wait_for_timeout(1500)
    ctx.set_offline(True)
    page.goto(URL + "#/tournament"); page.reload(); page.wait_for_selector("[data-testid=tour-create]")
    check("hors ligne : page tournoi accessible", True)

    # téléphone
    ph = b.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True)
    pp = ph.new_page(); pp.goto(URL + "#/tournament"); pp.wait_for_selector("[data-testid=tour-create]")
    check("téléphone : pas de défilement horizontal", pp.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))

    check("aucune erreur console", not errors, str(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)}")
sys.exit(0 if all(results) else 1)
