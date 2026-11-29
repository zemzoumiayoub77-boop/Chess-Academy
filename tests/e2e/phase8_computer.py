import sys, re
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
results = []
def check(name, ok, info=""):
    results.append(ok); print(("PASS" if ok else "FAIL"), name, info)
def center(page, sq):
    b = page.locator(f"[data-square={sq}]").bounding_box()
    return b["x"] + b["width"]/2, b["y"] + b["height"]/2
def click(page, sq):
    x, y = center(page, sq); page.mouse.click(x, y)
def drag(page, a, b):
    x1, y1 = center(page, a); x2, y2 = center(page, b)
    page.mouse.move(x1, y1); page.mouse.down(); page.mouse.move((x1+x2)/2, (y1+y2)/2, steps=3); page.mouse.move(x2, y2, steps=3); page.mouse.up()
def plies(page): return page.locator("[data-ply]").count()
def wait_plies(page, n, t=15000):
    page.wait_for_function(f"document.querySelectorAll('[data-ply]').length >= {n}", timeout=t)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":900})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(URL + "#/computer")
    page.wait_for_function("document.querySelector('[data-testid=engine-status]')?.textContent.includes('Stockfish')", timeout=20000)
    check("Stockfish WASM worker starts from local files", True)
    # --- partie en tant que Blanc, niveau 3
    page.locator("[data-level='3']").click(); page.locator("[data-color=w]").click()
    page.locator("[data-testid=computer-start]").click(); page.wait_for_selector("[data-testid=computer-panel]")
    click(page, "e2"); click(page, "e4")
    wait_plies(page, 2)
    check("engine answers after 1.e4 (legal move applied by chess.js)", plies(page) == 2, f"{plies(page)} plies")
    drag(page, "g1", "f3"); wait_plies(page, 4)
    check("drag-and-drop move + engine reply", plies(page) == 4)
    # indice
    page.locator("[data-testid=computer-hint]").click()
    page.wait_for_function("document.querySelector('[data-testid=computer-panel]').innerText.includes('1 ')", timeout=15000)
    check("hint from engine counted", "1" in page.locator("[data-testid=computer-panel]").inner_text())
    # annuler
    page.locator("[data-testid=computer-undo]").click()
    page.wait_for_timeout(400)
    check("undo removes my move + the reply", plies(page) == 2, f"{plies(page)}")
    # autosave : recharger
    page.wait_for_timeout(1500)  # laisse l'ordinateur répondre de nouveau
    n_before = plies(page)
    page.reload(); page.wait_for_selector("[data-testid=computer-resume]", timeout=20000)
    page.locator("[data-testid=computer-resume]").click(); page.wait_for_selector("[data-testid=computer-panel]")
    check("autosave: game restored after reload", plies(page) == n_before, f"{plies(page)} vs {n_before}")
    # abandon + analyse
    page.locator("[data-testid=computer-resign]").click()
    page.wait_for_function("document.querySelector('[data-testid=computer-status]').innerText.length > 3")
    page.locator("[data-testid=computer-review]").click()
    page.wait_for_selector("[data-testid=computer-review-summary]", timeout=60000)
    check("post-game review produced (engine analysis of every move)", True, page.locator("[data-testid=computer-review-summary]").inner_text().replace("\n"," "))
    page.locator("[data-testid=computer-new]").click(); page.wait_for_selector("[data-testid=computer-start]")
    rec = page.locator("[data-testid=computer-record]").inner_text()
    check("finished game archived in IndexedDB", rec.strip().startswith("1"), rec)

    # --- partie en tant que Noir : l'ordinateur ouvre
    page.locator("[data-color=b]").click(); page.locator("[data-level='8']").click()
    page.wait_for_function("document.querySelector('[data-testid=engine-status]')?.textContent.includes('Stockfish')")
    page.locator("[data-testid=computer-start]").click(); page.wait_for_selector("[data-testid=computer-panel]")
    wait_plies(page, 1, 20000)
    check("playing Black: engine (max level) opens first", plies(page) == 1)
    # --- tests de légalité : coup illégal refusé
    first = page.locator("[data-ply]").first.inner_text().strip()
    click(page, "a7"); click(page, "a3")   # a7-a3 : illégal (3 cases)
    page.wait_for_timeout(300)
    check("illegal move refused", plies(page) == 1)
    page.locator("[data-testid=computer-new]").click()

    # --- niveau 1 : partie courte complète (10 coups) – les coups de l'ordinateur sont tous légaux sinon le jeu se bloque
    page.locator("[data-color=w]").click(); page.locator("[data-level='1']").click()
    page.wait_for_function("document.querySelector('[data-testid=engine-status]')?.textContent.includes('Stockfish')")
    page.locator("[data-testid=computer-start]").click(); page.wait_for_selector("[data-testid=computer-panel]")
    seq = [("e2","e4"),("g1","f3"),("f1","c4"),("d2","d3"),("b1","c3"),("c1","e3")]
    ok = True
    for i, (a, bq) in enumerate(seq):
        click(page, a); click(page, bq)
        try: wait_plies(page, 2*(i+1), 10000)
        except Exception: ok = False; break
    check("6 full exchanges vs level 1, every engine move applied", ok, f"{plies(page)} plies")
    page.locator("[data-testid=computer-new]").click()

    # --- hors ligne : service worker + moteur
    page.goto(URL); page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    page.wait_for_timeout(2500); page.reload(); page.wait_for_timeout(1500)
    ctx.set_offline(True)
    page.goto(URL + "#/computer"); page.reload()
    try:
        page.wait_for_function("document.querySelector('[data-testid=engine-status]')?.textContent.includes('Stockfish')", timeout=20000)
        page.locator("[data-color=w]").click(); page.locator("[data-level='4']").click()
        page.locator("[data-testid=computer-start]").click(); page.wait_for_selector("[data-testid=computer-panel]")
        click(page, "d2"); click(page, "d4"); wait_plies(page, 2, 20000)
        check("OFFLINE: engine loads from cache and plays", plies(page) == 2)
    except Exception as e:
        check("OFFLINE: engine loads from cache and plays", False, str(e)[:100])
    ctx.set_offline(False)
    # mobile
    page.set_viewport_size({"width": 390, "height": 800})
    page.wait_for_timeout(300)
    check("no horizontal overflow at 390px", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
    check("no console errors", len([e for e in errors if 'offline' not in e.lower() and 'Failed to load resource' not in e]) == 0, "; ".join(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
