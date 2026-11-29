// Cherche une interférence « matérielle » : un coup tranquille qui s'interpose entre un défenseur noir X et la pièce Y qu'il protège,
// sans que la pièce interposée puisse être prise gratuitement ; Stockfish confirme que c'est le meilleur coup (≥ +250 cp).
import { Chess } from 'chess.js'
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const { analyse, stop } = createRequire(import.meta.url)('./engine.cjs')

const FILES = 'abcdefgh'
const rnd = (n) => Math.floor(Math.random() * n)
const sq = (f, r) => FILES[f] + (r + 1)
const lineBetween = (a, b) => {
  const af = a.charCodeAt(0) - 97, ar = +a[1] - 1, bf = b.charCodeAt(0) - 97, br = +b[1] - 1
  const df = Math.sign(bf - af), dr = Math.sign(br - ar)
  if (!(af === bf || ar === br || Math.abs(bf - af) === Math.abs(br - ar))) return null
  const out = []; let f = af + df, r = ar + dr
  while (f !== bf || r !== br) { out.push(sq(f, r)); f += df; r += dr }
  return out
}
function randomFen() {
  const b = new Map()
  const put = (s, p) => { if (b.has(s)) return false; b.set(s, p); return true }
  const free = (lo = 0, hi = 8) => sq(rnd(8), lo + rnd(hi - lo))
  for (let t = 0; t < 50 && !put(free(), 'K'); t++);
  for (let t = 0; t < 50 && !put(free(), 'k'); t++);
  const W = ['R', 'R', 'B', 'N', 'Q'], K = ['r', 'r', 'b', 'n', 'q']
  for (let i = 0, n = 1 + rnd(2); i < n; i++) for (let t = 0; t < 30 && !put(free(), W[rnd(5)]); t++);
  for (let i = 0, n = 2 + rnd(2); i < n; i++) for (let t = 0; t < 30 && !put(free(), K[rnd(5)]); t++);
  if (Math.random() < 0.5) for (let t = 0; t < 30 && !put(free(1, 7), 'P'); t++);
  let fen = ''
  for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const p = b.get(sq(f, r)); if (p) { if (e) fen += e; e = 0; fen += p } else e++ } if (e) fen += e; if (r) fen += '/' }
  return `${fen} w - - 0 1`
}
const val = { p: 1, n: 3, b: 3, r: 5, q: 9 }
const results = []
const t0 = Date.now(); let tested = 0, structural = 0
const secs = Number(process.argv[2] || 120)
;(async () => {
  while ((Date.now() - t0) / 1000 < secs) {
    const fen = randomFen(); tested++
    let c; try { c = new Chess(fen); if (c.isGameOver() || new Chess(fen.replace(' w ', ' b ')).inCheck()) continue } catch { continue }
    const board = c.board().flat().filter(Boolean)
    const blacks = board.filter((p) => p.color === 'b' && p.type !== 'k')
    for (const m of c.moves({ verbose: true })) {
      if (m.captured || m.san.includes('+') || m.piece === 'k') continue
      const d = new Chess(c.fen()); d.move(m.san)
      // la pièce interposée ne doit pas être prenable gratuitement
      const att = d.attackers(m.to, 'b')
      if (att.length && d.attackers(m.to, 'w').length === 0) continue
      for (const Y of blacks) {
        if (Y.type === 'p') continue
        const defBefore = c.attackers(Y.square, 'b')
        for (const X of defBefore) {
          const path = lineBetween(X, Y.square)
          if (!path || !path.includes(m.to)) continue
          if (d.attackers(Y.square, 'b').includes(X)) continue
          if (d.attackers(Y.square, 'b').length) continue         // Y doit rester sans défenseur
          if (!d.attackers(Y.square, 'w').length) continue         // et être attaquée
          if (val[Y.type] < 3) continue
          structural++
          const r = await analyse(fen, 12, 1)
          const l = r.lines['1']
          if (l && l.kind === 'cp' && r.best === m.from + m.to && l.value >= 250) {
            results.push({ fen, solution: m.san, from: m.from, to: m.to, target: Y.square, defender: X, cp: l.value, pieces: board.length })
          }
          break
        }
      }
    }
  }
  results.sort((a, b) => a.pieces - b.pieces)
  writeFileSync(process.argv[3] || 'interference.json', JSON.stringify(results, null, 1))
  console.log(`testées ${tested}, structurelles ${structural}, confirmées par moteur ${results.length}`)
  stop(); process.exit(0)
})()
