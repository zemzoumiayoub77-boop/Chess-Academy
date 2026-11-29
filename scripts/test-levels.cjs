// Mini-tournoi : vérifie que les niveaux de difficulté sont ordonnés (le niveau supérieur bat l'inférieur).
// Usage : npx vite-node scripts/dump-levels.ts cfg.json && LV_CFG=cfg.json LV_N=3 LV_OUT=out.json node scripts/test-levels.cjs
// (paramètres par variables d'environnement : Stockfish.js lit process.argv comme des commandes UCI)
const fs = require('fs')
const { Chess } = require('chess.js')
const LEVELS = JSON.parse(fs.readFileSync(process.env.LV_CFG, 'utf8'))
const lv = (id) => LEVELS.find((l) => l.id === id)
const mk = () => {
  let h = () => {}
  const sf = require('stockfish')('lite-single', (l) => h(String(l)))
  const ready = new Promise((res) => {
    h = (l) => { if (l === 'readyok') res() }
    const go = () => (typeof sf.processCommand === 'function' ? (sf.processCommand('uci'), sf.processCommand('isready')) : setTimeout(go, 50))
    go()
  })
  const move = async (fen, id) => {
    await ready
    const L = lv(id)
    if (L.random && Math.random() < L.random) { const legal = new Chess(fen).moves({ verbose: true }); const m = legal[Math.floor(Math.random() * legal.length)]; return m.from + m.to + (m.promotion || '') }
    return new Promise((resolve) => {
      h = (l) => { const b = /^bestmove (\S+)/.exec(l); if (b) resolve(b[1]) }
      sf.processCommand('ucinewgame')
      for (const [k, v] of Object.entries(L.options)) sf.processCommand(`setoption name ${k} value ${v}`)
      sf.processCommand(`position fen ${fen}`)
      sf.processCommand(`go ${L.go.depth ? 'depth ' + L.go.depth + ' ' : ''}${L.go.movetime ? 'movetime ' + L.go.movetime : ''}`)
    })
  }
  return { move, end: () => sf.terminate() }
}
const A = mk(), B = A // une seule instance suffit (Stockfish.js n’autorise qu’un moteur par processus Node) : les options sont renvoyées avant chaque coup
async function game(white, black) {
  const c = new Chess()
  for (let i = 0; i < 2; i++) { const m = c.moves(); c.move(m[Math.floor(Math.random() * m.length)]) }
  for (let ply = 0; ply < 160 && !c.isGameOver(); ply++) {
    const eng = c.turn() === 'w' ? A : B
    const u = await eng.move(c.fen(), c.turn() === 'w' ? white : black)
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
  }
  if (c.isCheckmate()) return c.turn() === 'w' ? 'b' : 'w'
  return 'd'
}
;(async () => {
  const n = Number(process.env.LV_N || 2)
  const pairs = (process.env.LV_PAIRS || '8-1,6-3,5-3,8-5,3-1,7-4').split(',').map((x) => x.split('-').map(Number))
  const out = {}
  for (const [hi, lo] of pairs) {
    let pts = 0, g = 0
    for (let i = 0; i < n; i++) for (const hiWhite of [true, false]) {
      const r = await game(hiWhite ? hi : lo, hiWhite ? lo : hi)
      pts += r === 'd' ? 0.5 : (r === 'w') === hiWhite ? 1 : 0; g++
    }
    out[`L${hi} vs L${lo}`] = { pointsDuNiveauSuperieur: pts, parties: g }
    console.log(`L${hi} vs L${lo}: niveau supérieur ${pts}/${g}`)
    fs.writeFileSync(process.env.LV_OUT, JSON.stringify(out, null, 1))
  }
  A.end(); process.exit(0)
})()
