// Vérifie avec Stockfish que le coup de solution des exercices tactiques est le meilleur coup (ou à ≤ 50 cp).
// Usage : node scripts/verify-lessons-engine.cjs
const fs = require('fs')
const { Chess } = require('chess.js')
const { analyse, stop } = require('./engine.cjs')
;(async () => {
  let bad = 0, n = 0
  for (const file of ['tactics', 'strategy', 'endgames']) {
    const { lessons } = JSON.parse(fs.readFileSync(`src/content/${file}.json`, 'utf8'))
    for (const l of lessons) for (const ex of l.exercises) {
      if (ex.type !== 'move' || ex.goal === 'doublecheck' && false) continue
      const c = new Chess(ex.fen)
      const accepted = (ex.accept || [])
      const first = ex.line ? ex.line[0] : accepted[0]
      if (!first) continue
      const r = await analyse(ex.fen, 14, 20)
      const uci = (san) => { const m = new Chess(ex.fen).move(san); return m.from + m.to + (m.promotion || '') }
      const sols = (ex.line ? [ex.line[0]] : accepted).map(uci)
      const sol = sols[0]
      const sc = (x) => x ? (x.kind === 'mate' ? (x.value > 0 ? 10000 - x.value : -10000 - x.value) : x.value) : -99999
      const best = sc(r.lines['1'])
      const ok = sols.every((u) => r.best === u || Object.values(r.lines).some((x) => x.move === u && best - sc(x) <= 50))
      n++
      if (!ok) { bad++; console.log('XX', l.id, first, 'best=', r.best, best) } else console.log('OK', l.id, first)
    }
  }
  console.log(`${n} exercices testés, ${bad} écarts`)
  stop(); process.exit(bad ? 1 : 0)
})()
