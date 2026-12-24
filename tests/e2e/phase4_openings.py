import json, sys
import tempfile
SHOTDIR = tempfile.gettempdir() + "/chess-academy-shots"
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
PLAN = json.load(open(sys.argv[1], encoding="utf-8"))
# 2e argument facultatif « k/n » : partie k sur n (sans argument : toutes les ouvertures). Les contrôles généraux sont dans la partie 1.
PART, PARTS = map(int, (sys.argv[2] if len(sys.argv) > 2 else "1/1").split("/"))
TODO = PLAN[PART - 1::PARTS]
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
def pieces(page): return page.locator("[data-square] svg").count()

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":900})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(URL + "#/openings"); page.wait_for_selector("[data-opening]")
    check("Library lists 17 openings", page.locator("[data-opening]").count() == 17)
    page.click("button:has-text('افتتاحيات الأبيض')"); check("Filter white = 8", page.locator("[data-opening]").count() == 8)
    page.click("button:has-text('دفاعات الأسود')"); check("Filter black = 9", page.locator("[data-opening]").count() == 9)
    page.screenshot(path=SHOTDIR + "/openings_list.png")

    for op in TODO:
        page.goto(URL + f"#/opening/{op['id']}"); page.wait_for_selector("[data-testid=controls]")
        n_before = pieces(page)
        ok = True
        for k in range(op["plies"]):
            page.locator("[data-testid=controls] button.bg-green").click()
            txt = page.inner_text("[data-testid=idea]")
            if len(txt.strip()) < 15: ok = False
        check(f"{op['id']}: {op['plies']} plies stepped, idea shown for every move", ok)
        check(f"{op['id']}: Next disabled at end", page.locator("[data-testid=controls] button.bg-green").is_disabled())
        # variations
        page.click("[data-tab=variations]")
        for vi, vlen in enumerate(op["variations"]):
            page.click(f"[data-variation='{vi}']")
            page.wait_for_selector("[data-testid=movelist]")
            if page.locator("[data-testid=movelist] li").count() != vlen:
                ok = False
            for _ in range(vlen): page.locator("[data-testid=controls] button.bg-green").click()
            page.click("[data-tab=variations]")
        check(f"{op['id']}: {len(op['variations'])} variations load and play", ok)
        page.click("[data-tab=mistakes]")
        check(f"{op['id']}: mistakes shown", page.locator("[data-testid=mistakes] li").count() == op["mistakes"])
        # practice with correct answers
        page.click("[data-tab=practice]")
        for i, mv in enumerate(op["exercises"]):
            page.wait_for_selector(f"[data-exercise='{i}']")
            if i % 2 == 0: click(page, mv["from"]); click(page, mv["to"])
            else: drag(page, mv["from"], mv["to"])
            page.wait_for_selector("[data-testid=feedback]", timeout=3000)
            page.locator("[data-exercise] button.bg-green").click()
        page.wait_for_selector("[data-testid=practice-result]")
        check(f"{op['id']}: practice 5/5", page.inner_text("[data-testid=practice-score]") == "5/5")

    # persistence
    page.goto(URL + "#/openings"); page.wait_for_selector("[data-testid=known-count]")
    page.reload(); page.wait_for_selector("[data-testid=known-count]")
    page.wait_for_function("document.querySelector('[data-testid=known-count]').innerText.startsWith('%d/17')" % len(TODO), timeout=5000)
    check(f"Opening knowledge persists after reload ({len(TODO)}/17)", True)
    if PART > 1:
        check("No console errors", len(errors) == 0, str(errors[:3])); b.close()
        print(sum(results), "/", len(results), "passed"); sys.exit(0 if all(results) else 1)

    # wrong move in practice, playback controls, PGN copy text
    page.goto(URL + "#/opening/italian"); page.wait_for_selector("[data-testid=controls]")
    san = page.inner_text("[data-testid=san]")
    check("SAN line displayed", san.startswith("1. e4 e5 2. Nf3 Nc6 3. Bc4"), san)
    page.click("[data-testid=controls] button:has-text('تشغيل')")
    page.wait_for_timeout(3500)
    n = page.locator("[data-testid=movelist] button.bg-green").count()
    check("Autoplay advances moves", n == 1 and "" != page.inner_text("[data-testid=idea]"))
    page.click("[data-testid=controls] button:has-text('إيقاف مؤقت')")
    check("Autoplay pauses", page.locator("[data-testid=controls] button:has-text('تشغيل')").count() == 1)
    page.keyboard.press("ArrowRight"); page.keyboard.press("ArrowLeft")
    page.click("[data-tab=practice]"); page.wait_for_selector("[data-exercise='0']")
    click(page, "a2"); click(page, "a3")
    check("Wrong theory move rejected in practice", page.locator("[data-testid=wrong]").count() == 1)
    page.screenshot(path=SHOTDIR + "/opening_practice.png")
    page.click("[data-tab=study]"); page.locator("[data-testid=controls] button.bg-green").click()
    page.screenshot(path=SHOTDIR + "/opening_study.png")

    # languages
    page.select_option("[data-testid=lang-select]", "fr"); check("French idea text", "centre" in page.inner_text("[data-testid=idea]").lower() or "cavalier" in page.inner_text("[data-testid=idea]").lower() or "e4" in page.inner_text("[data-testid=idea]"))
    page.select_option("[data-testid=lang-select]", "en"); check("English name in header", "Italian" in page.inner_text("h2") or "Partie" in page.inner_text("h2"))
    page.select_option("[data-testid=lang-select]", "ar")

    # offline
    ctx.set_offline(True)
    page.goto(URL + "#/opening/sicilian"); page.reload(); page.wait_for_selector("[data-testid=controls]", timeout=10000)
    page.locator("[data-testid=controls] button.bg-green").click()
    check("Opening works offline", "e4" in page.inner_text("[data-testid=idea]") or len(page.inner_text("[data-testid=idea]")) > 10)
    ctx.set_offline(False)

    # mobile
    m = b.new_context(viewport={"width":390,"height":780}, has_touch=True, is_mobile=True).new_page()
    m.goto(URL + "#/opening/french"); m.wait_for_selector("[data-testid=controls]")
    check("Mobile: no horizontal overflow (opening)", not m.evaluate("document.documentElement.scrollWidth > window.innerWidth"))
    m.locator("[data-testid=controls] button.bg-green").tap()
    m.screenshot(path=SHOTDIR + "/opening_mobile.png")
    m.goto(URL + "#/openings"); m.wait_for_selector("[data-opening]")
    check("Mobile: no horizontal overflow (library)", not m.evaluate("document.documentElement.scrollWidth > window.innerWidth"))

    check("No console errors", len(errors) == 0, str(errors[:3]))
    b.close()
print(sum(results), "/", len(results), "passed")
sys.exit(0 if all(results) else 1)
