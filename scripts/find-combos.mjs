// Cherche des positions « mat en 2 forcé » et classe le thème de façon structurelle :
//  décoy (attraction)   : le roi noir capture la pièce sacrifiée, puis mat
//  déviation            : un défenseur (non-roi) capture la pièce sacrifiée alors qu'il gardait la case du mat
//  dégagement           : la case de départ du 1er coup se trouve sur la ligne du coup de mat
//  interférence         : le 1er coup se place entre un défenseur noir et la case du mat, qu'il ne garde plus
// Usage : node scripts/find-combos.mjs <secondes> <fichier-sortie>
import { Chess } from 'chess.js'
import { writeFileSync } from 'node:fs'

const FILES = 'abcdefgh'
const rnd = (n) => Math.floor(Math.random() * n)
const sq = (f, r) => FILES[f] + (r + 1)
const between = (a, b) => {
  const df = Math.sign(b.charCodeAt(0) - a.charCodeAt(0)), dr = Math.sign(+b[1] - +a[1])
  const out = []; let f = a.charCodeAt(0) - 97 + df, r = +a[1] - 1 + dr
  const tf = b.charCodeAt(0) - 97, tr = +b[1] - 1
  if (!((df === 0 || dr === 0) || Math.abs(tf - (a.charCodeAt(0) - 97)) === Math.abs(tr - (+a[1] - 1)))) return null
  while (f !== tf || r !== tr) { out.push(sq(f, r)); f += df; r += dr }
  return out
}

function randomFen() {
  const b = new Map()
  const put = (s, p) => { if (b.has(s)) return false; b.set(s, p); return true }
  put('g1', 'K'); put('g8', 'k')
  for (const s of ['f2', 'g2', 'h2']) if (Math.random() < 0.8) put(s, 'P')
  for (const s of ['f7', 'g7', 'h7']) if (Math.random() < 0.8) put(s, 'p')
  const W = ['Q', 'R', 'R', 'B', 'N'], Bk = ['q', 'r', 'r', 'b', 'n']
  const nw = 2 + rnd(2), nb = 1 + rnd(2)
  for (let i = 0; i < nw; i++) { for (let t = 0; t < 20 && !put(sq(rnd(8), rnd(8)), W[rnd(5)]); t++); }
  for (let i = 0; i < nb; i++) { for (let t = 0; t < 20 && !put(sq(rnd(8), 1 + rnd(7)), Bk[rnd(5)]); t++); }
  let fen = ''
  for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const p = b.get(sq(f, r)); if (p) { if (e) fen += e; e = 0; fen += p } else e++ } if (e) fen += e; if (r) fen += '/' }
  return `${fen} w - - 0 1`
}
const valid = (fen) => {
  try {
    const c = new Chess(fen)
    if (c.isGameOver()) return null
    const flipped = new Chess(fen.replace(' w ', ' b '))
    if (flipped.inCheck()) return null // les noirs ne peuvent pas déjà être en échec
    return c
  } catch { return null }
}
const hasMate1 = (c) => c.moves({ verbose: true }).some((m) => { const d = new Chess(c.fen()); d.move(m.san); return d.isCheckmate() })
const mate1Moves = (c) => c.moves({ verbose: true }).filter((m) => { const d = new Chess(c.fen()); d.move(m.san); return d.isCheckmate() })

function solve(c) {
  const sols = []
  for (const m of c.moves({ verbose: true })) {
    const quiet = !m.san.includes('+')
    if (quiet && !process.env.QUIET) continue
    const c2 = new Chess(c.fen()); c2.move(m.san)
    const replies = c2.moves({ verbose: true })
    if (!replies.length || (quiet && replies.length > 4)) continue
    let ok = true; const mates = []
    for (const r of replies) {
      const c3 = new Chess(c2.fen()); c3.move(r.san)
      const mm = mate1Moves(c3)
      if (!mm.length) { ok = false; break }
      mates.push({ reply: r, mate: mm[0], all: mm.length })
    }
    if (ok) sols.push({ m, c2, replies, mates })
  }
  return sols
}

function classify(c, s) {
  const { m, c2, mates } = s
  const out = new Set()
  // attraction / déviation : une réponse capture la pièce jouée
  for (const x of mates) {
    if (x.reply.to === m.to && x.reply.captured) {
      if (x.reply.piece === 'k') out.add('decoy')
      else {
        const T = x.mate.to
        const defs = c2.attackers(T, 'b')
        if (defs.includes(x.reply.from)) out.add('deflection')
      }
    }
  }
  // dégagement : la case de départ barre la route du coup de mat
  for (const x of mates) {
    const path = between(x.mate.from, x.mate.to)
    if (path && path.includes(m.from) && !['n'].includes(x.mate.piece)) out.add('clearance')
  }
  // interférence : le coup coupe une ligne noire vers la case du mat
  for (const x of mates) {
    const T = x.mate.to
    const before = c.attackers(T, 'b')
    const after = c2.attackers(T, 'b')
    for (const f of before) {
      if (after.includes(f)) continue
      const path = between(f, T)
      if (path && path.includes(m.to)) out.add('interference')
    }
  }
  return [...out]
}

const [secs, outFile] = [Number(process.argv[2] || 60), process.argv[3] || 'combos.json']
const found = []
const t0 = Date.now(); let n = 0
while ((Date.now() - t0) / 1000 < secs) {
  const fen = randomFen(); n++
  const c = valid(fen); if (!c) continue
  if (hasMate1(c)) continue
  const sols = solve(c)
  if (sols.length !== 1) continue
  const s = sols[0]
  const themes = classify(c, s)
  if (!themes.length) continue
  const pieces = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length
  found.push({ fen, solution: s.m.san, from: s.m.from, to: s.m.to, themes, pieces, replies: s.replies.map((r) => r.san), mates: s.mates.map((x) => `${x.reply.san} ${x.mate.san}`) })
}
found.sort((a, b) => a.pieces - b.pieces)
writeFileSync(outFile, JSON.stringify(found, null, 1))
const count = {}; found.forEach((f) => f.themes.forEach((t) => (count[t] = (count[t] || 0) + 1)))
console.log(`positions testées : ${n} ; trouvées : ${found.length}`, count)
