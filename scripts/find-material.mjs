// Cherche, avec confirmation Stockfish, des motifs matériels :
//  overload   : un défenseur D protège deux pièces Y1,Y2 ; Y1 est prise, D reprend, Y2 tombe (D est « surchargé »)
//  zwischenzug: la meilleure réponse est un ÉCHEC, alors qu'une reprise directe existe et vaut nettement moins
// Usage : node scripts/find-material.mjs <overload|zwischenzug> <secondes> <sortie.json>
import { Chess } from 'chess.js'
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const { analyse, stop } = createRequire(import.meta.url)('./engine.cjs')
const mode = process.argv[2], secs = Number(process.argv[3] || 120), outFile = process.argv[4]
const FILES = 'abcdefgh'
const rnd = (n) => Math.floor(Math.random() * n)
const sq = (f, r) => FILES[f] + (r + 1)
function randomFen() {
  const b = new Map()
  const put = (s, p) => { if (b.has(s)) return false; b.set(s, p); return true }
  const free = (lo = 0, hi = 8) => sq(rnd(8), lo + rnd(hi - lo))
  for (let t = 0; t < 50 && !put(free(), 'K'); t++);
  for (let t = 0; t < 50 && !put(free(), 'k'); t++);
  const W = ['R', 'R', 'B', 'N', 'Q'], K = ['r', 'r', 'b', 'n', 'q']
  for (let i = 0, n = 2 + rnd(2); i < n; i++) for (let t = 0; t < 30 && !put(free(), W[rnd(5)]); t++);
  for (let i = 0, n = 2 + rnd(2); i < n; i++) for (let t = 0; t < 30 && !put(free(), K[rnd(5)]); t++);
  for (const [c, n] of [['P', rnd(3)], ['p', rnd(3)]]) for (let i = 0; i < n; i++) for (let t = 0; t < 30 && !put(free(1, 7), c); t++);
  let fen = ''
  for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const p = b.get(sq(f, r)); if (p) { if (e) fen += e; e = 0; fen += p } else e++ } if (e) fen += e; if (r) fen += '/' }
  return `${fen} w - - 0 1`
}
const val = { p: 1, n: 3, b: 3, r: 5, q: 9 }
const results = []; let tested = 0, structural = 0
const t0 = Date.now()
;(async () => {
  while ((Date.now() - t0) / 1000 < secs) {
    const fen = randomFen(); tested++
    let c; try { c = new Chess(fen); if (c.isGameOver() || new Chess(fen.replace(' w ', ' b ')).inCheck()) continue } catch { continue }
    const pieces = c.board().flat().filter(Boolean).length
    const moves = c.moves({ verbose: true })
    let cand = []
    if (mode === 'overload') {
      for (const m of moves) {
        if (!m.captured || m.captured === 'p') continue
        const Y1 = m.to
        const d = new Chess(fen); d.move(m.san)
        const defs = c.attackers(Y1, 'b').filter((s) => c.get(s).type !== 'k')
        for (const D of defs) {
          const other = c.board().flat().filter((p) => p && p.color === 'b' && p.type !== 'k' && p.type !== 'p' && p.square !== Y1)
          for (const Y2 of other) {
            const dd = c.attackers(Y2.square, 'b')
            if (dd.length !== 1 || dd[0] !== D) continue
            if (!c.attackers(Y2.square, 'w').length) continue
            if (val[Y2.type] < 3) continue
            cand.push(m)
          }
        }
      }
    } else {
      const check = moves.filter((m) => m.san.includes('+') && !m.captured)
      const recap = moves.filter((m) => m.captured && val[m.captured] >= 3)
      if (check.length && recap.length) cand = check
    }
    if (!cand.length) continue
    structural++
    const r = await analyse(fen, 12, 2)
    const l1 = r.lines['1'], l2 = r.lines['2']
    if (!l1 || l1.kind !== 'cp') continue
    const best = moves.find((m) => m.from + m.to === r.best)
    if (!best || !cand.includes(best)) continue
    if (l1.value < 250) continue
    if (mode === 'zwischenzug' && !(l2 && l2.kind === 'cp' && l1.value - l2.value >= 200)) continue
    if (mode === 'overload' && !(l2 && l2.kind === 'cp' && l1.value - l2.value >= 120)) continue
    results.push({ fen, solution: best.san, from: best.from, to: best.to, cp: l1.value, second: l2 && `${l2.move}:${l2.value}`, pieces })
  }
  results.sort((a, b) => a.pieces - b.pieces)
  writeFileSync(outFile, JSON.stringify(results, null, 1))
  console.log(`${mode}: testées ${tested}, structurelles ${structural}, confirmées ${results.length}`)
  stop(); process.exit(0)
})()
