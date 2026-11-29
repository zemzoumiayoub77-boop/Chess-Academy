from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:4173/"
SHOTS = "shots"
results = []
def check(name, ok, info=""):
    results.append((name, ok, info)); print(("PASS" if ok else "FAIL"), name, info)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width":1366,"height":800})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    external = []
    page.on("request", lambda r: external.append(r.url) if not r.url.startswith(URL) else None)

    page.goto(URL); page.wait_for_selector("h2")
    check("Arabic default + RTL", page.evaluate("document.documentElement.lang") == "ar" and page.evaluate("document.documentElement.dir") == "rtl")
    check("Arabic title shown", "لوحة القيادة" in page.inner_text("h1"))
    page.screenshot(path=f"{SHOTS}/desktop_ar_dark.png")

    # Service worker + offline badge
    page.wait_for_function("navigator.serviceWorker.controller !== null || true")
    page.evaluate("navigator.serviceWorker.ready")
    page.reload(); page.wait_for_selector("h2")
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=10000)
    check("Service worker controls page", True)
    page.wait_for_selector("[role=status]:has-text('جاهز للعمل')", timeout=10000)
    check("Offline-ready badge shown", True)

    # Go fully offline and reload
    ctx.set_offline(True)
    page.reload(); page.wait_for_selector("h2", timeout=10000)
    check("Reload while offline works", "لوحة القيادة" in page.inner_text("h1"))
    page.goto(URL + "#/learn"); page.wait_for_selector("main h2, main h3")
    check("Navigation offline works", True)
    page.screenshot(path=f"{SHOTS}/offline_placeholder.png")
    ctx.set_offline(False)

    # Language switch
    page.select_option("[data-testid=lang-select]", "fr")
    check("French LTR", page.evaluate("document.documentElement.dir") == "ltr" and "Apprendre" in page.inner_text("h1"))
    page.select_option("[data-testid=lang-select]", "en")
    check("English LTR", "Learn Chess" in page.inner_text("h1"))
    page.select_option("[data-testid=lang-select]", "ar")

    # Theme persistence
    page.goto(URL + "#/"); page.click("button[title='الوضع الفاتح']")
    check("Light theme applied", page.evaluate("document.documentElement.dataset.theme") == "light")
    page.screenshot(path=f"{SHOTS}/desktop_ar_light.png")
    page.reload(); page.wait_for_selector("h2")
    check("Theme persists after reload", page.evaluate("document.documentElement.dataset.theme") == "light")

    # Teacher mode shows teacher nav
    n_student = page.locator("nav a").count()
    page.click("header button:has-text('وضع التلميذ')")
    n_teacher = page.locator("nav a").count()
    check("Teacher mode adds nav item", n_teacher == n_student + 1, f"{n_student}->{n_teacher}")

    # Mobile viewport
    m = b.new_context(viewport={"width":390,"height":780}, has_touch=True, is_mobile=True).new_page()
    m.goto(URL); m.wait_for_selector("h2")
    overflow = m.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    check("Mobile: no horizontal overflow", not overflow)
    m.screenshot(path=f"{SHOTS}/mobile_ar_closed.png")
    m.tap("header button[aria-expanded]"); m.wait_for_timeout(400)
    m.screenshot(path=f"{SHOTS}/mobile_ar_menu.png")
    check("Mobile menu opens", m.locator("aside").bounding_box()["x"] >= 0)

    check("No external requests", len(external) == 0, str(external[:3]))
    check("No console errors", len(errors) == 0, str(errors[:3]))
    b.close()
print(sum(1 for r in results if r[1]), "/", len(results), "passed")
