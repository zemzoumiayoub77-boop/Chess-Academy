// Génère des candidats de problèmes à partir de parties auto-jouées (Stockfish) légèrement bruitées.
// Un candidat = position où le coup du moteur est unique (écart ≥ 200 cp avec le 2e meilleur) et gagnant (≥ +300 cp ou mat ≤ 4).
// Usage : node scripts/gen-puzzles.mjs <secondes> <sortie.json> [graine]
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { Chess } = require('chess.js')
const { analyse, stop } = require('./engine.cjs')
const secs = Number(process.argv[2] || 300), out = process.argv[3], seed0 = Number(process.argv[4] || 1)
let seed = seed0 * 9301 + 49297
const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
const sc = (l) => (l.kind === 'mate' ? (l.value > 0 ? 100000 - l.value : -100000 - l.value) : l.value)
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const mat = (c, col) => c.board().flat().reduce((a, p) => a + (p ? (p.color === col ? 1 : -1) * VAL[p.type] : 0), 0)
const found = [], seen = new Set()
const t0 = Date.now()
let games = 0, tested = 0
;(async () => {
  while ((Date.now() - t0) / 1000 < secs) {
    games++
    const c = new Chess()
    const maxPly = 16 + Math.floor(rnd() * 40)
    for (let ply = 0; ply < maxPly && !c.isGameOver(); ply++) {
      const fen = c.fen()
      const r = await analyse(fen, 10, 4)
      const L = Object.values(r.lines)
      if (!L.length) break
      // test puzzle (après ply >= 10, hors positions déjà vues)
      if (ply >= 10 && L.length >= 2 && !seen.has(fen.split(' ').slice(0, 4).join(' '))) {
        const best = sc(r.lines['1']), second = sc(r.lines['2'])
        const mateBest = r.lines['1'].kind === 'mate' && r.lines['1'].value > 0 && r.lines['1'].value <= 4
        if ((best >= 300 || mateBest) && best - second >= 200) {
          tested++
          const d = await analyse(fen, 16, 2)
          const b2 = sc(d.lines['1']), s2 = d.lines['2'] ? sc(d.lines['2']) : -99999
          const ok = d.best === r.best && (b2 >= 300 || (d.lines['1'].kind === 'mate' && d.lines['1'].value > 0 && d.lines['1'].value <= 4)) && b2 - s2 >= 200
          // l'avantage ne doit pas être déjà écrasant en matériel (pas de « prends la dame pendue »)
          const m = mat(c, c.turn())
          if (ok && m < 6) {
            seen.add(fen.split(' ').slice(0, 4).join(' '))
            found.push({ fen, pv: d.lines['1'].pv, kind: d.lines['1'].kind, value: d.lines['1'].value, second: d.lines['2'] ? `${d.lines['2'].kind}:${d.lines['2'].value}` : null, material: m, ply })
            console.log(`#${found.length} ply ${ply} ${r.best} ${d.lines['1'].kind}${d.lines['1'].value}`)
            writeFileSync(out, JSON.stringify(found, null, 1))
            break // une position par partie
          }
        }
      }
      // choix du coup : surtout bons coups, parfois une erreur pour créer des occasions tactiques
      const lines = Object.keys(r.lines).sort().map((k) => r.lines[k])
      let pick
      const x = rnd()
      if (x < 0.78 || lines.length === 1) pick = lines[Math.floor(rnd() * Math.min(2, lines.length))]
      else pick = lines[1 + Math.floor(rnd() * (lines.length - 1))]
      const u = pick.move
      try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }) } catch { break }
    }
  }
  console.log(`parties ${games}, candidats testés ${tested}, retenus ${found.length}`)
  writeFileSync(out, JSON.stringify(found, null, 1))
  stop(); process.exit(0)
})()
