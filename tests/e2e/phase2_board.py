import tempfile
SHOTDIR = tempfile.gettempdir() + "/chess-academy-shots"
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
    page.mouse.move(x1, y1); page.mouse.down(); page.mouse.move((x1+x2)/2, (y1+y2)/2, steps=4); page.mouse.move(x2, y2, steps=4); page.mouse.up()
def piece_count(page): return page.locator("[data-square] svg").count()
def history(page): return page.locator("ol button").all_inner_texts()
def has_piece(page, sq): return page.locator(f"[data-square={sq}] svg").count() == 1
def btn(page, text): return page.locator(f"button:has-text('{text}')").first

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":900})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL + "#/board"); page.wait_for_selector("[data-square=e2]")
    check("32 pieces on start position", piece_count(page) == 32, str(piece_count(page)))

    # click-to-move + legal move hints
    click(page, "e2")
    dots = page.evaluate("document.querySelectorAll('[data-square=e3] .rounded-full, [data-square=e4] .rounded-full').length")
    check("Legal-move hints on e3/e4", dots == 2, str(dots))
    click(page, "e4")
    check("Click-to-move e2-e4", has_piece(page, "e4") and not has_piece(page, "e2") and history(page) == ["e4"], str(history(page)))

    # illegal: white piece cannot move on black's turn, nor illegal target
    click(page, "e4"); click(page, "e6")
    check("Cannot move out of turn / illegal", has_piece(page, "e4") and history(page) == ["e4"])
    click(page, "b8"); click(page, "b6")
    check("Illegal knight move rejected", not has_piece(page, "b6") and history(page) == ["e4"])

    # drag and drop
    drag(page, "g8", "f6")
    check("Drag and drop g8-f6", has_piece(page, "f6") and history(page) == ["e4", "Nf6"], str(history(page)))
    drag(page, "d2", "d5")
    check("Illegal drag d2-d5 rejected", not has_piece(page, "d5") and has_piece(page, "d2"))

    # undo / redo / reset
    btn(page, "تراجع").click()
    check("Undo", has_piece(page, "g8") and page.locator("ol button.bg-green").count() == 1)
    btn(page, "إعادة").first.click()
    check("Redo", has_piece(page, "f6"))
    page.keyboard.press("ArrowLeft")
    check("Keyboard left = undo", has_piece(page, "g8"))
    page.keyboard.press("ArrowRight")
    check("Keyboard right = redo", has_piece(page, "f6"))
    btn(page, "إعادة الوضع الأصلي").click()
    check("Reset", piece_count(page) == 32 and history(page) == [])

    # flip
    before = center(page, "a1")
    btn(page, "قلب الرقعة").click()
    after = center(page, "a1")
    check("Flip board moves a1 to top-right", after[0] > before[0] and after[1] < before[1])
    btn(page, "قلب الرقعة").click()

    # scholar's mate -> checkmate status
    for a, c in [("e2","e4"),("e7","e5"),("d1","h5"),("b8","c6"),("f1","c4"),("g8","f6"),("h5","f7")]:
        click(page, a); click(page, c)
    check("Checkmate detected", "كش مات! فاز الأبيض" in page.inner_text("[role=status]"), page.inner_text("[role=status]"))
    check("Board locked after mate", (click(page, "a7"), click(page, "a6"), has_piece(page, "a7"))[2])
    page.screenshot(path=SHOTDIR + "/board_mate.png")

    # promotion via FEN
    page.fill("#fen", "8/P6k/8/8/8/8/8/K7 w - - 0 1"); btn(page, "تحميل FEN").click()
    click(page, "a7"); click(page, "a8")
    check("Promotion picker appears", page.locator("[data-promo]").count() == 4)
    page.locator("[data-promo=q]").click()
    check("Promotion to queen", has_piece(page, "a8") and history(page) == ["a8=Q"], str(history(page)))

    # invalid FEN
    page.fill("#fen", "garbage"); btn(page, "تحميل FEN").click()
    check("Invalid FEN rejected with message", "غير صالحة" in page.inner_text("section p[role=status]"))

    # PGN load / export
    page.fill("#pgn", "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"); btn(page, "تحميل PGN").click()
    check("PGN loaded", history(page) == ["e4","e5","Nf3","Nc6","Bb5","a6"], str(history(page)))
    btn(page, "تصدير PGN").click()
    check("PGN exported", "Bb5 a6" in page.input_value("#pgn"))
    page.fill("#pgn", "1. e4 e5 2. Qh8"); btn(page, "تحميل PGN").click()
    check("Illegal PGN rejected", "غير صالح" in page.inner_text("section p[role=status]"))

    # teaching mode
    btn(page, "وضع الشرح").click()
    btn(page, "إعادة الوضع الأصلي").click()
    n = len(history(page))
    click(page, "b8")   # black knight on white's turn
    targets = page.evaluate("document.querySelectorAll('[data-square=a6] .rounded-full, [data-square=c6] .rounded-full').length")
    check("Teaching mode shows moves of off-turn piece", targets == 2, str(targets))
    click(page, "c6")
    check("Teaching mode does not play moves", has_piece(page, "b8") and len(history(page)) == n)
    btn(page, "وضع الشرح").click()

    # annotations: right-click drag arrow + right-click square mark
    x1, y1 = center(page, "e2"); x2, y2 = center(page, "e4")
    page.mouse.move(x1, y1); page.mouse.down(button="right"); page.mouse.move(x2, y2, steps=5); page.mouse.up(button="right")
    check("Right-drag draws arrow", page.locator("svg line").count() == 1)
    page.mouse.click(*center(page, "d4"), button="right")
    check("Right-click colours square", page.evaluate("[...document.querySelectorAll('[data-square=d4] div')].some(d => d.style.opacity === '0.6')"))
    page.mouse.move(x1, y1); page.mouse.down(button="right"); page.mouse.move(x2, y2, steps=5); page.mouse.up(button="right")
    check("Same arrow again removes it", page.locator("svg line").count() == 0)
    btn(page, "وضع الرسم").click()
    drag(page, "g1", "f3")
    check("Annotate mode: drag = arrow, no move", page.locator("svg line").count() == 1 and has_piece(page, "g1"))
    btn(page, "مسح الرسوم").click()
    check("Clear annotations", page.locator("svg line").count() == 0)

    # offline
    ctx.set_offline(True); page.reload(); page.wait_for_selector("[data-square=e2]", timeout=10000)
    check("Board works after offline reload", piece_count(page) == 32)
    click(page, "d2"); click(page, "d4")
    check("Moves work offline", has_piece(page, "d4"))
    ctx.set_offline(False)
    check("No console errors (desktop)", len(errors) == 0, str(errors[:3]))

    # touch on a phone-sized screen
    m = b.new_context(viewport={"width":390,"height":780}, has_touch=True, is_mobile=True).new_page()
    m.goto(URL + "#/board"); m.wait_for_selector("[data-square=e2]")
    box = m.locator("[role=img]").bounding_box()
    check("Mobile: board fits screen", box["width"] <= 390 and box["x"] >= 0, str(box))
    check("Mobile: no horizontal overflow", not m.evaluate("document.documentElement.scrollWidth > window.innerWidth"))
    def tap(sq):
        x, y = center(m, sq); m.touchscreen.tap(x, y)
    tap("e2"); tap("e4")
    check("Touch tap-to-move", has_piece(m, "e4") and not has_piece(m, "e2"))
    tap("g8"); tap("f6")
    check("Touch tap-to-move (black)", has_piece(m, "f6"))
    m.screenshot(path=SHOTDIR + "/board_mobile.png", full_page=False)
    b.close()
print(sum(results), "/", len(results), "passed")
