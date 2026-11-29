# Vérifie le paquet livré : serveur local arrêté → l'application fonctionne encore (service worker) + Stockfish répond.
import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
PORT = 4181; URL = f"http://127.0.0.1:{PORT}/"
root = os.path.join(os.path.dirname(__file__), "..", "..", "release", "chess-academy-offline")
srv = subprocess.Popen(["node", "serveur.cjs", str(PORT)], cwd=root, stdout=subprocess.DEVNULL); time.sleep(1)
res = []
def check(n, ok, i=""): res.append(ok); print("PASS" if ok else "FAIL", n, i)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width":1280,"height":800}); page = ctx.new_page()
        errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(URL); page.wait_for_selector("h1")
        page.evaluate("navigator.serviceWorker.ready.then(()=>1)"); page.wait_for_timeout(4000)
        check("service worker actif", page.evaluate("!!navigator.serviceWorker.controller") or page.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!r&&!!r.active)"))
        check("RTL arabe par défaut", page.evaluate("document.documentElement.dir") == "rtl")
        srv.terminate(); srv.wait(); time.sleep(0.5)
        page.reload(); page.wait_for_selector("h1")
        check("rechargement après arrêt du serveur", True)
        for route in ["#/lessons", "#/puzzles", "#/tournament", "#/computer"]:
            page.goto(URL + route); page.wait_for_selector("h1"); 
        check("sections chargées sans serveur", True)
        ok = page.evaluate("fetch('./engine/stockfish-19-lite-single.wasm').then(r=>r.arrayBuffer()).then(b=>b.byteLength>1000000)")
        check("moteur Stockfish (wasm) servi hors ligne", ok)
        check("aucune erreur JS", not errs, str(errs[:2]))
        b.close()
finally:
    if srv.poll() is None: srv.terminate()
print(f"{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
