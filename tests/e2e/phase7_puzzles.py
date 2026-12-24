import json, sys
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
PLAN = json.load(open(sys.argv[1], encoding="utf-8"))
results = []
def check(name, ok, info=""):
    results.append(ok); print(("PASS" if ok else "FAIL"), name, info)
def center(page, sq):
    b = page.locator(f"[data-square={sq}]").bounding_box()
    return b["x"] + b["width"]/2, b["y"] + b["height"]/2
def click(page, sq):
    x, y = center(page, sq); page.mouse.click(x, y)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":900})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL + "#/puzzles"); page.wait_for_selector("[data-puzzle]")
    check("list shows all puzzles", page.locator("[data-puzzle]").count() == len(PLAN), str(page.locator("[data-puzzle]").count()))
    bad = 0
    for i, pz in enumerate(PLAN):
        page.goto(URL + f"#/puzzles/{pz['id']}"); page.wait_for_selector("[data-testid=puzzle-panel]")
        if i < 5:   # un coup faux : refusé, compté comme erreur
            click(page, pz["wrong"]["from"]); click(page, pz["wrong"]["to"])
            page.wait_for_selector("[data-testid=puzzle-wrong]", timeout=3000)
        if i == 0:
            page.locator("[data-testid=puzzle-hint-btn]").click(); page.wait_for_selector("[data-testid=puzzle-hint1]")
            page.locator("[data-testid=puzzle-hint-btn]").click(); page.wait_for_selector("[data-testid=puzzle-hint2]")
        for j, m in enumerate(pz["user"]):
            if j > 0: page.wait_for_timeout(700)
            click(page, m["from"]); click(page, m["to"])
            if m["promotion"]:
                page.wait_for_selector("[data-promo]"); page.locator(f"[data-promo={m['promotion']}]").click()
        try:
            page.wait_for_selector("[data-testid=puzzle-result]", timeout=4000)
        except Exception:
            bad += 1; print("FAIL not solved", pz["id"])
    check(f"all {len(PLAN)} puzzles solved through the UI with real clicks", bad == 0, f"{bad} failures")
    # reveal path + stats persistence
    pz = PLAN[10]
    page.goto(URL + f"#/puzzles/{pz['id']}"); page.wait_for_selector("[data-testid=puzzle-panel]")
    page.locator("[data-testid=puzzle-reveal]").click()
    page.wait_for_selector("[data-testid=puzzle-solution]")
    check("reveal shows solution line", len(page.locator("[data-testid=puzzle-solution]").inner_text()) > 1)
    page.goto(URL + "#/puzzles"); page.wait_for_selector("[data-puzzle]"); page.reload(); page.wait_for_selector("[data-testid=puzzle-solved]")
    # IndexedDB est lue après le premier affichage (« 0/140 » pendant un instant) : on attend la valeur, sans l'exiger d'emblée
    try: page.wait_for_function(f"document.querySelector('[data-testid=puzzle-solved]').innerText.startsWith('{len(PLAN)}/{len(PLAN)}')", timeout=5000)
    except Exception: pass
    txt = page.locator("[data-testid=puzzle-solved]").inner_text()
    # le puzzle 11 a été résolu avant d'être révélé : reste résolu ; tout est conservé après rechargement
    check("stats persisted after reload (IndexedDB)", txt.startswith(f"{len(PLAN)}/{len(PLAN)}"), txt)
    stats = page.locator("[data-testid=puzzle-stats]").inner_text()
    check("mistakes counted (5 wrong moves)", "5" in stats and "2" in stats, stats.replace("\n", " "))
    # wrong answer on level list filter + mobile layout
    page.set_viewport_size({"width": 390, "height": 800})
    page.goto(URL + f"#/puzzles/{PLAN[0]['id']}"); page.wait_for_selector("[data-testid=puzzle-panel]")
    ow = page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    check("no horizontal overflow at 390px", ow)
    check("no console errors", len(errors) == 0, "; ".join(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
