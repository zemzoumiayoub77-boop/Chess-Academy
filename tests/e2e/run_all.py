# Lance toute la suite navigateur, plusieurs scripts à la fois.
#   npm run build && python tests/e2e/run_all.py          (tout)
#   python tests/e2e/run_all.py phase13 phase2_board      (seulement ces scripts)
# Prérequis : pip install playwright ; playwright install chromium. Variable E2E_JOBS : nombre de scripts simultanés (5).
import os, subprocess, sys, tempfile, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TMP = Path(tempfile.mkdtemp(prefix="chess-e2e-"))
ENV = {**os.environ, "PYTHONUTF8": "1"}
sys.stdout.reconfigure(encoding="utf-8")
# (script, plan de solutions ou None, partie ou None) ; les plus longs d'abord
JOBS = [("phase13_design", None, x) for x in ("base", "ar", "fr", "en", "contrast")]
JOBS += [("phase12_pin_and_screens", None, x) for x in ("ar", "fr", "en", "pin")]
JOBS += [("phase4_openings", "openings", f"{k}/3") for k in (1, 2, 3)] + [("phase3_lessons", "solution", f"{k}/3") for k in (1, 2, 3)]
JOBS += [("phase7_puzzles", "puzzle", None), ("phase5_tactics", "solution", None), ("phase9_classroom", "puzzle", None),
         ("phase8_computer", None, None), ("phase6_endgames", "solution", None), ("phase2_board", None, None),
         ("phase10_tournament", None, None), ("phase1_shell", None, None)]
if (ROOT / "release" / "chess-academy-offline").exists(): JOBS.append(("phase11_packaged_offline", None, None))
else: print("phase11 ignoré : lancer d'abord « npm run package »")
if sys.argv[1:]: JOBS = [j for j in JOBS if any(j[0].startswith(f) for f in sys.argv[1:])]

def run(job):
    script, plan, part = job
    args = [str(TMP / f"{plan}.json")] if plan else []
    t = time.time()
    try:
        r = subprocess.run([sys.executable, f"tests/e2e/{script}.py", *args, *([part] if part else [])], cwd=ROOT, env=ENV,
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=300)
        lines, code = r.stdout.splitlines(), r.returncode
        if code and not any(l.startswith("FAIL") for l in lines): lines.append("FAIL script interrompu : " + r.stderr.strip()[-600:])
    except subprocess.TimeoutExpired: lines, code = ["FAIL délai de 300 s dépassé"], 1
    # certains scripts anciens sortent toujours avec le code 0 : on compte aussi les lignes FAIL
    ok, bad = sum(l.startswith("PASS") for l in lines), [l for l in lines if l.startswith("FAIL")]
    print(f"{'OK ' if not bad and not code else 'KO '} {script} {part or ''} : {ok} contrôles, {time.time() - t:.0f} s", *(f"\n     {l[:500]}" for l in bad), flush=True)
    return ok, len(bad) or int(code != 0)

t0 = time.time()
for name in {j[1] for j in JOBS if j[1]}:
    subprocess.run(["node", "scripts/run-ts.mjs", f"scripts/export-{name}-plan.ts", str(TMP / f"{name}.json")], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
server = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "preview", "--port", "4173", "--host", "127.0.0.1", "--strictPort"],
                          cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
try:
    for _ in range(60):
        if server.poll() is not None: sys.exit("Serveur d'aperçu non démarré (port 4173 occupé ?)\n" + server.stderr.read().decode(errors="replace")[:400])
        try: urllib.request.urlopen("http://127.0.0.1:4173/", timeout=1); break
        except OSError: time.sleep(0.25)
    with ThreadPoolExecutor(int(os.environ.get("E2E_JOBS", 5))) as pool: res = list(pool.map(run, JOBS))
finally:
    server.terminate(); server.wait()
ok, bad = sum(r[0] for r in res), sum(r[1] for r in res)
print(f"\n{ok} contrôles réussis, {bad} en échec, {len(JOBS)} parties, {time.time() - t0:.0f} s")
sys.exit(1 if bad else 0)
