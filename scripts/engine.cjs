// Analyse d'une position avec Stockfish (Node). Sert à vérifier le contenu pédagogique, pas à l'exécution de l'appli.
// Usage : node scripts/engine.cjs "<FEN>" [profondeur]   → {"best":"d5c7","cp":..,"mate":..}
let handler = () => {}
const sf = require('stockfish')('lite-single', (line) => handler(String(line)))
let ready = null
const whenReady = () => (ready ??= new Promise((res) => {
  handler = (l) => { if (l.startsWith('readyok')) res() }
  sf.processCommand('uci'); sf.processCommand('isready')
}))

async function analyse(fen, depth = 16, multipv = 1) {
  await whenReady()
  return new Promise((resolve) => {
    const lines = {}
    handler = (line) => {
      const m = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)$/.exec(line)
      if (m) { const pv = m[5].trim().split(/\s+/); lines[m[2]] = { depth: +m[1], kind: m[3], value: +m[4], move: pv[0], pv } }
      const b = /^bestmove (\S+)/.exec(line)
      if (b) resolve({ best: b[1], lines })
    }
    sf.processCommand('ucinewgame')
    sf.processCommand(`setoption name MultiPV value ${multipv}`)
    sf.processCommand(`position fen ${fen}`)
    sf.processCommand(`go depth ${depth}`)
  })
}
module.exports = { analyse, stop: () => sf.terminate() }

if (require.main === module) {
  analyse(process.argv[2], Number(process.argv[3] || 16)).then((r) => {
    const l = r.lines['1'] || {}
    console.log(JSON.stringify({ best: r.best, cp: l.kind === 'cp' ? l.value : null, mate: l.kind === 'mate' ? l.value : null }))
    process.exit(0)
  })
}
