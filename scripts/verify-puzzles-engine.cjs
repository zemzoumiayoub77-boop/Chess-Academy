// Revérifie TOUS les problèmes avec Stockfish à profondeur 18 : coup unique (écart ≥ 150 cp) et gagnant.
const { Chess } = require('chess.js')
const { analyse, stop } = require('./engine.cjs')
const fs = require('fs')
const { puzzles } = require('../src/content/puzzles.json')
const bads = []
const sc = (l) => (l.kind === 'mate' ? (l.value > 0 ? 100000 - l.value : -100000 - l.value) : l.value)
;(async () => {
  let bad = 0
  for (const p of puzzles) {
    const m = new Chess(p.fen).move(p.solution[0])
    const uci = m.from + m.to + (m.promotion || '')
    const r = await analyse(p.fen, 18, 2)
    const b = sc(r.lines['1']), s = r.lines['2'] ? sc(r.lines['2']) : -99999
    const ok = r.best === uci && (b >= 250) && b - s >= 150
    if (!ok) { bad++; bads.push(p.fen.split(' ').slice(0, 4).join(' ')); console.log('XX', p.id, p.solution[0], 'best=', r.best, b, 'second=', s) }
  }
  if (bads.length) { const f = 'scripts/puzzle-exclusions.json'; const old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : []; fs.writeFileSync(f, JSON.stringify([...new Set([...old, ...bads])], null, 1)) }
  console.log(`${puzzles.length} problèmes revérifiés à la profondeur 18, ${bad} écarts`)
  stop(); process.exit(bad ? 1 : 0)
})()
