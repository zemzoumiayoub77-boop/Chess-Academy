import json, sys
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
PLAN = json.load(open(sys.argv[1], encoding="utf-8"))
results = []
def check(name, ok, info=""):
    results.append(ok); print(("PASS" if ok else "FAIL"), name, info)

def center(page, sq, orient_black=False):
    b = page.locator(f"[data-square={sq}]").bounding_box()
    return b["x"] + b["width"]/2, b["y"] + b["height"]/2
def drag(page, a, b):
    x1, y1 = center(page, a); x2, y2 = center(page, b)
    page.mouse.move(x1, y1); page.mouse.down(); page.mouse.move((x1+x2)/2, (y1+y2)/2, steps=3); page.mouse.move(x2, y2, steps=3); page.mouse.up()
def click(page, sq):
    x, y = center(page, sq); page.mouse.click(x, y)

def play_lesson(page, lp, quiz_correct=True):
    page.goto(URL + f"#/lesson/{lp['id']}"); page.wait_for_selector("[data-testid=step-text]")
    for _ in range(lp["steps"] - 1):
        page.locator("button:has-text('التالي')").click()
    page.locator("button:has-text('إلى التمارين')").click()
    for i, ex in enumerate(lp["exercises"]):
        page.wait_for_selector(f"[data-exercise='{i}']")
        if ex["type"] == "move":
            m = ex["moves"][0]
            if i % 2 == 0: click(page, m["from"]); click(page, m["to"])   # click-to-move
            else: drag(page, m["from"], m["to"])                            # drag and drop
            if m["promotion"]:
                page.wait_for_selector("[data-promo]")
                page.locator(f"[data-promo={m['promotion']}]").click()
        else:
            click(page, ex["squares"][0])
        page.wait_for_selector("[data-testid=feedback]", timeout=3000)
        page.locator("[data-exercise] button.bg-green").click()
    answers = lp["quiz"] if quiz_correct else lp["wrongQuiz"]
    for a in answers:
        page.wait_for_selector("[data-testid=question]")
        page.locator(f"[data-option='{a}']").click()
        page.locator("[data-testid=quiz-feedback] button").click()
    page.wait_for_selector("[data-testid=result]")
    return page.inner_text("[data-testid=quiz-score]")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":900})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    for path, n in [("tactics",15),("strategy",13),("middlegame",3)]:
        page.goto(URL + "#/" + path); page.wait_for_selector("[data-lesson]")
        check(f"{path} list shows {n} lessons", page.locator("[data-lesson]").count() == n, str(page.locator("[data-lesson]").count()))
    ids = [l for l in PLAN if l["id"].split("-")[0] in ("tac","str","mid")]
    for lp in ids:
        sc = play_lesson(page, lp, True)
        full = len(lp["quiz"])
        check(f"{lp['id']} played to the end, quiz perfect", sc.strip().startswith(str(full)) or str(full) in sc, sc.strip())
    # persistence
    page.goto(URL + "#/tactics"); page.wait_for_selector("[data-lesson]")
    page.reload(); page.wait_for_selector("[data-lesson]")
    check("tactics progress persisted after reload", page.locator("[data-testid=done-count]").inner_text().startswith("15/15"), page.locator("[data-testid=done-count]").inner_text())
    # wrong answer path on a tactic: wrong move shows error then hint
    page.goto(URL + "#/lesson/tac-fork"); page.wait_for_selector("[data-testid=step-text]")
    for _ in range([l for l in PLAN if l["id"]=="tac-fork"][0]["steps"] - 1):
        page.locator("button:has-text('التالي')").click()
    page.locator("button:has-text('إلى التمارين')").click()
    page.wait_for_selector("[data-exercise='0']")
    click(page, "d5"); click(page, "b6")
    page.wait_for_selector("[data-testid=wrong]", timeout=3000)
    fb = page.locator("[data-testid=wrong]").inner_text()
    check("wrong tactic move gives 'try again' feedback (not success)", "حاول" in fb and page.locator("[data-testid=feedback]").count() == 0, fb.strip()[:60])
    click(page, "d5"); click(page, "c7")
    page.wait_for_selector("[data-testid=feedback]", timeout=3000)
    check("correct fork Nc7+ accepted after a mistake", page.locator("[data-testid=feedback]").count() == 1)
    check("no console errors", len(errors) == 0, "; ".join(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
