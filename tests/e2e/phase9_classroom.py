import json, sys, os, tempfile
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
def solve(page, idx):
    pz = PLAN[idx]
    page.goto(URL + f"#/puzzles/{pz['id']}"); page.wait_for_selector("[data-testid=puzzle-panel]")
    for j, m in enumerate(pz["user"]):
        if j > 0: page.wait_for_timeout(700)
        click(page, m["from"]); click(page, m["to"])
        if m["promotion"]:
            page.wait_for_selector("[data-promo]"); page.locator(f"[data-promo={m['promotion']}]").click()
    page.wait_for_selector("[data-testid=puzzle-result]", timeout=4000)
    page.wait_for_timeout(300)
def add_student(page, name):
    page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=profile-panel]")
    page.locator("[data-testid=profile-new-name]").fill(name); page.locator("[data-testid=profile-add]").click()
    page.wait_for_selector(f"[data-profile]:has-text('{name}')")
def solved_text(page):
    return page.locator("[data-testid=progress-view]").inner_text()

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":900}, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())

    add_student(page, "Amina"); add_student(page, "Yassine")
    page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=profile-panel]")
    page.locator("[data-profile]:has-text('Amina')").click()
    solve(page, 0); solve(page, 1)
    page.goto(URL + "#/progress"); page.wait_for_selector("[data-testid=progress-view]"); page.wait_for_timeout(300)
    check("Amina's progress page shows 2 puzzles solved", "2/140" in solved_text(page).replace(" ", ""), "")
    page.goto(URL + "#/settings"); page.locator("[data-profile]:has-text('Yassine')").click()
    solve(page, 2)
    page.goto(URL + "#/progress"); page.wait_for_selector("[data-testid=progress-view]"); page.wait_for_timeout(300)
    t = solved_text(page).replace(" ", "")
    check("Yassine sees only his own progress (1/140, not 2 or 3)", "1/140" in t and "2/140" not in t and "3/140" not in t)
    page.reload(); page.wait_for_selector("[data-testid=progress-view]")
    check("active profile persists after reload", "Yassine" in page.locator("h2").first.inner_text())
    page.locator("[data-testid=profile-select]").select_option(label="Amina"); page.wait_for_timeout(600)
    check("header profile switcher changes the displayed progress", "Amina" in page.locator("h2").first.inner_text() and "2/140" in solved_text(page).replace(" ", ""))

    page.goto(URL + "#/teacher")
    check("teacher page is gated in student mode", page.locator("[data-testid=teacher-switch]").count() == 1)
    page.locator("[data-testid=teacher-switch]").click(); page.wait_for_selector("[data-testid=teacher-table]")
    page.wait_for_selector("[data-student='Amina'] [data-col=puzzles]")
    a = page.locator("[data-student='Amina'] [data-col=puzzles]").inner_text()
    y = page.locator("[data-student='Yassine'] [data-col=puzzles]").inner_text()
    check("class table: Amina 2 puzzles, Yassine 1", a.startswith("2/") and y.startswith("1/"), f"{a} | {y}")
    page.locator("[data-open='Amina']").click(); page.wait_for_selector("[data-testid=teacher-detail]")
    check("teacher can open a student's detailed progress", True)
    with page.expect_download() as dl:
        page.locator("[data-testid=teacher-csv]").click()
    path = dl.value.path()
    raw = open(path, "rb").read()
    csv = raw.decode("utf-8-sig")
    check("CSV export has both students and UTF-8 BOM", "Amina" in csv and "Yassine" in csv and raw[:3] == b"\xef\xbb\xbf", csv.splitlines()[1][:40])

    page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=backup-panel]")
    page.locator("[data-profile]:has-text('Amina')").click()
    with page.expect_download() as dl2:
        page.locator("[data-testid=backup-export-mine]").click()
    f = os.path.join(tempfile.mkdtemp(), "amina.json"); dl2.value.save_as(f)
    data = json.load(open(f))
    check("exported file = Amina only, 2 puzzle records", [x["name"] for x in data["profiles"]] == ["Amina"] and len(data["puzzleStats"]) == 2)
    page.locator("[data-testid=profile-delete]").click()
    page.wait_for_function("![...document.querySelectorAll('[data-profile]')].some(e => e.textContent.includes('Amina'))")
    page.goto(URL + "#/teacher"); page.wait_for_selector("[data-testid=teacher-table]")
    check("deleted student gone from class table", page.locator("[data-student='Amina']").count() == 0)
    page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=backup-panel]")
    page.locator("[data-testid=backup-file]").set_input_files(f)   # mode fusion par défaut
    page.wait_for_selector("[data-testid=backup-msg]")
    check("import restores the student (transfer by file)", page.locator("[data-profile]:has-text('Amina')").count() == 1)
    page.goto(URL + "#/teacher"); page.wait_for_selector("[data-student='Amina'] [data-col=puzzles]")
    check("restored progress is exact (2 puzzles)", page.locator("[data-student='Amina'] [data-col=puzzles]").inner_text().startswith("2/"))
    bad = os.path.join(tempfile.mkdtemp(), "bad.json"); open(bad, "w").write('{"app":"chess-academy","version":1,"exportedAt":1,"profiles":[],"lessonProgress":[{"key":"x"}],"puzzleStats":[],"computerGames":[]}')
    page.goto(URL + "#/settings"); page.wait_for_selector("[data-testid=backup-panel]")
    n_before = page.locator("[data-profile]").count()
    page.locator("[data-testid=backup-file]").set_input_files(bad)
    page.wait_for_selector("[data-testid=backup-msg]")
    check("invalid file refused, nothing changed", "text-danger" in (page.locator("[data-testid=backup-msg]").get_attribute("class") or "") and page.locator("[data-profile]").count() == n_before)
    with page.expect_download() as dl3:
        page.locator("[data-testid=backup-export-all]").click()
    full = os.path.join(tempfile.mkdtemp(), "all.json"); dl3.value.save_as(full)
    page.locator("[data-profile]:has-text('Yassine')").click(); page.locator("[data-testid=profile-delete]").click()
    page.wait_for_function("![...document.querySelectorAll('[data-profile]')].some(e => e.textContent.includes('Yassine'))")
    page.locator("[data-testid=backup-import-replace]").click()
    page.locator("[data-testid=backup-file]").set_input_files(full)
    page.wait_for_selector("[data-profile]:has-text('Yassine')", timeout=5000)
    check("full restore brings every student back", page.locator("[data-profile]:has-text('Yassine')").count() == 1)

    page2 = ctx.new_page(); page2.on("pageerror", lambda e: errors.append(str(e)))
    page2.clock.install()
    page2.goto(URL + "#/two-players"); page2.wait_for_selector("[data-testid=two-start]")
    page2.locator("[data-preset='5+0']").click(); page2.locator("[data-testid=two-start]").click(); page2.wait_for_selector("[data-testid=two-panel]")
    check("clock shows 5:00 each before the first move", page2.locator("[data-testid=clock-w]").inner_text() == "5:00" and page2.locator("[data-testid=clock-b]").inner_text() == "5:00")
    click(page2, "e2"); click(page2, "e4")
    page2.clock.run_for(10_000)
    bt = page2.locator("[data-testid=clock-b]").inner_text()
    check("after White's move Black's clock runs, White's frozen", bt in ("4:50", "4:51") and page2.locator("[data-testid=clock-w]").inner_text() == "5:00", bt)
    click(page2, "e7"); click(page2, "e5")
    page2.locator("[data-testid=two-pause]").click(); t1 = page2.locator("[data-testid=clock-w]").inner_text()
    page2.clock.run_for(30_000)
    check("pause freezes the clock", page2.locator("[data-testid=clock-w]").inner_text() == t1, t1)
    page2.locator("[data-testid=two-pause]").click()
    page2.clock.run_for(400_000)
    zero = page2.locator("[data-testid=clock-w]").inner_text() == "0:00"
    check("flag fall: White's clock reaches 0:00 and the game ends", zero and page2.locator("[data-testid=two-resign-w]").count() == 0, page2.locator("[data-testid=two-status]").inner_text())
    page2.locator("[data-testid=two-new]").click(); page2.wait_for_selector("[data-testid=two-start]")
    page2.locator("[data-preset=none]").click(); page2.locator("[data-testid=two-start]").click(); page2.wait_for_selector("[data-testid=two-panel]")
    for a_, b_ in [("e2","e4"),("e7","e5"),("d1","h5"),("b8","c6"),("f1","c4"),("g8","f6"),("h5","f7")]:
        click(page2, a_); click(page2, b_)
    page2.wait_for_timeout(300)
    st = page2.locator("[data-testid=two-status]").inner_text()
    check("Scholar's mate with real clicks: checkmate detected", "كش مات" in st, st)
    check("no clock in untimed game", page2.locator("[data-testid=clock-w]").count() == 0)
    page.set_viewport_size({"width": 390, "height": 800}); page.goto(URL + "#/teacher"); page.wait_for_selector("[data-testid=teacher-table]")
    check("teacher dashboard: no horizontal page overflow at 390px", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
    check("no console errors", len([e for e in errors if 'Failed to load resource' not in e]) == 0, "; ".join(errors[:3]))
    b.close()
print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
