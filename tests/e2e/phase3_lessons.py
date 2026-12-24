import json, sys
import tempfile
SHOTDIR = tempfile.gettempdir() + "/chess-academy-shots"
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
PLAN = json.load(open(sys.argv[1], encoding="utf-8"))
# 2e argument facultatif « k/n » : partie k sur n. La partie 1 joue les 17 leçons de base et tous les autres contrôles.
PART, PARTS = map(int, (sys.argv[2] if len(sys.argv) > 2 else "1/1").split("/"))
BASE = [l for l in PLAN if l["id"].split("-")[0] not in ("tac", "str", "mid", "end")]
OTHERS = [l for l in PLAN if l not in BASE]
TODO = PLAN if PARTS == 1 else BASE if PART == 1 else OTHERS[PART - 2::PARTS - 1]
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

    page.goto(URL + "#/learn"); page.wait_for_selector("[data-lesson]")
    check("Learn list shows 17 lessons", page.locator("[data-lesson]").count() == 17)
    page.goto(URL + "#/pieces"); page.wait_for_selector("[data-lesson]")
    n_p = page.locator("[data-lesson]").count()
    page.goto(URL + "#/rules"); page.wait_for_selector("[data-lesson]")
    n_r = page.locator("[data-lesson]").count()
    check("Pieces (9) + Rules (8) split", (n_p, n_r) == (9, 8), f"{n_p},{n_r}")

    # play every lesson with the correct answers
    for lp in TODO:
        score = play_lesson(page, lp)
        total = len(lp["quiz"])
        check(f"Lesson {lp['id']}: full run, quiz {score}", score == f"{total}/{total}")
    if PART > 1:
        check("No console errors", len(errors) == 0, str(errors[:3])); b.close()
        print(sum(results), "/", len(results), "passed"); sys.exit(0 if all(results) else 1)
    page.goto(URL + "#/learn"); page.wait_for_selector("[data-lesson]")
    page.wait_for_function("document.querySelector('[data-testid=done-count]').innerText.startsWith('17/17')", timeout=5000)
    check("All 17 lessons recorded as completed", True)

    # persistence after a full reload (IndexedDB)
    page.reload(); page.wait_for_selector("[data-testid=done-count]")
    page.wait_for_function("document.querySelector('[data-testid=done-count]').innerText.startsWith('17/17')", timeout=5000)
    check("Progress persists after reload (IndexedDB)", True)
    page.screenshot(path=SHOTDIR + "/lessons_list_done.png")

    # wrong answers: feedback, hint, solution reveal, failing quiz
    page.goto(URL + "#/lesson/king"); page.wait_for_selector("[data-testid=step-text]")
    page.locator("button:has-text('التالي')").click(); page.locator("button:has-text('إلى التمارين')").click()
    page.wait_for_selector("[data-exercise='0']")
    click(page, "a1")       # wrong square (tap exercise)
    check("Wrong tap shows error", page.locator("[data-testid=wrong]").count() == 1)
    page.locator("button:has-text('تلميح')").click()
    check("Hint appears", page.locator("[data-testid=hint]").count() == 1)
    click(page, "h8")
    check("Solution button after 2 mistakes", page.locator("button:has-text('أرني الحل')").count() == 1)
    page.locator("button:has-text('أرني الحل')").click()
    check("Solution reveals explanation", page.locator("[data-testid=feedback]").count() == 1)
    page.screenshot(path=SHOTDIR + "/lesson_exercise.png")

    # illegal move in a move exercise does not count as an attempt / does not pass
    page.goto(URL + "#/lesson/pawn"); page.wait_for_selector("[data-testid=step-text]")
    for _ in range(2): page.locator("button:has-text('التالي')").click()
    page.locator("button:has-text('إلى التمارين')").click()
    page.wait_for_selector("[data-exercise='0']"); click(page, "e2"); click(page, "e3")
    page.wait_for_selector("[data-testid=feedback]"); page.locator("[data-exercise] button.bg-green").click()
    page.wait_for_selector("[data-exercise='1']")
    drag(page, "e4", "e5")  # white pawn? not on board in this position: fen has pawn e4 -> e5 is legal but wrong
    check("Legal-but-wrong move rejected", page.locator("[data-testid=feedback]").count() == 0)

    # a failed quiz is not recorded as completed (fresh context)
    c2 = b.new_context(viewport={"width":1366,"height":900}); p2 = c2.new_page()
    score = play_lesson(p2, [x for x in PLAN if x["id"] == "board"][0], quiz_correct=False)
    check("Failed quiz shows low score", score == "0/3", score)
    p2.goto(URL + "#/learn"); p2.wait_for_selector("[data-testid=done-count]")
    check("Failed quiz does not complete lesson", p2.inner_text("[data-testid=done-count]").startswith("0/17"))

    # languages
    page.goto(URL + "#/lesson/knight"); page.wait_for_selector("[data-testid=step-text]")
    page.select_option("[data-testid=lang-select]", "fr")
    check("French lesson text", "L" in page.inner_text("[data-testid=step-text]") and "cavalier" in page.inner_text("[data-testid=step-text]").lower())
    page.select_option("[data-testid=lang-select]", "en")
    check("English title falls back properly", "knight" in page.inner_text("h2").lower())
    page.select_option("[data-testid=lang-select]", "ar")

    # offline
    ctx.set_offline(True)
    page.goto(URL + "#/lesson/rook"); page.reload(); page.wait_for_selector("[data-testid=step-text]", timeout=10000)
    check("Lesson loads offline", True)
    page.locator("button:has-text('التالي')").click(); page.locator("button:has-text('إلى التمارين')").click()
    page.wait_for_selector("[data-exercise='0']")
    ctx.set_offline(False)

    # mobile touch
    m = b.new_context(viewport={"width":390,"height":780}, has_touch=True, is_mobile=True).new_page()
    m.goto(URL + "#/lesson/queen"); m.wait_for_selector("[data-testid=step-text]")
    check("Mobile: no horizontal overflow (lesson)", not m.evaluate("document.documentElement.scrollWidth > window.innerWidth"))
    m.screenshot(path=SHOTDIR + "/lesson_mobile_steps.png")
    m.locator("button:has-text('التالي')").click(); m.locator("button:has-text('إلى التمارين')").click()
    m.wait_for_selector("[data-exercise='0']")
    ex0 = [x for x in PLAN if x["id"] == "queen"][0]["exercises"][0]
    x, y = center(m, ex0["squares"][0]); m.touchscreen.tap(x, y)
    m.wait_for_selector("[data-testid=feedback]", timeout=3000)
    check("Mobile: touch tap answers exercise", True)
    m.screenshot(path=SHOTDIR + "/lesson_mobile_exercise.png")

    check("No console errors", len(errors) == 0, str(errors[:3]))
    b.close()
print(sum(results), "/", len(results), "passed")
sys.exit(0 if all(results) else 1)
