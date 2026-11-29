// Transforme les candidats moteur en src/content/puzzles.json (positions, solution vérifiée par chess.js, indices, explication factuelle).
// Usage : node scripts/build-puzzles.mjs cand1.json cand2.json ...
import { createRequire } from 'node:module'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { Chess } = require('chess.js')
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const PIECE = { p: ['pion', 'البيدق'], n: ['cavalier', 'الحصان'], b: ['fou', 'الفيل'], r: ['tour', 'الرخ'], q: ['dame', 'الوزير'], k: ['roi', 'الملك'] }
const ART = { p: 'un pion', n: 'un cavalier', b: 'un fou', r: 'une tour', q: 'la dame', k: 'le roi' }
const mat = (c) => c.board().flat().reduce((a, p) => a + (p ? (p.color === 'w' ? 1 : -1) * VAL[p.type] : 0), 0)
const all = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')))
const seen = new Set(), out = []
// Coups du camp au trait qui forcent le mat en ≤ n coups (recherche exhaustive).
function forcedSet(fen, n) {
  const c = new Chess(fen), res = []
  for (const m of c.moves()) {
    const d = new Chess(fen); d.move(m)
    if (d.isCheckmate()) { res.push(m); continue }
    if (n > 1 && !d.isGameOver() && d.moves().every((r) => { const e = new Chess(d.fen()); e.move(r); return forcedSet(e.fen(), n - 1).length > 0 })) res.push(m)
  }
  return res
}
const EXCL = new Set(existsSync('scripts/puzzle-exclusions.json') ? JSON.parse(readFileSync('scripts/puzzle-exclusions.json', 'utf8')) : [])
for (const cand of all) {
  const key = cand.fen.split(' ').slice(0, 4).join(' ')
  if (seen.has(key) || EXCL.has(key)) continue
  const c = new Chess(cand.fen)
  const color = c.turn()
  // convertir la PV en SAN
  const san = []
  let okPv = true
  const d = new Chess(cand.fen)
  for (const u of cand.pv) {
    try { san.push(d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san) } catch { okPv = false; break }
  }
  if (!okPv || san.length === 0) continue
  const isMate = cand.kind === 'mate'
  const n = isMate ? cand.value : 0
  let solution, theme, level
  const first = new Chess(cand.fen).move({ from: cand.pv[0].slice(0, 2), to: cand.pv[0].slice(2, 4), promotion: cand.pv[0][4] })
  if (isMate) {
    if (n > 3) continue
    const len = 2 * n - 1
    solution = san.slice(0, len)
    const e = new Chess(cand.fen); for (const m of solution) e.move(m)
    if (!e.isCheckmate()) continue
    if (!forcedSet(cand.fen, n).includes(solution[0])) continue // preuve exhaustive par chess.js
    theme = [`mate-in-${n}`]; level = n
  } else {
    solution = [san[0]]
    theme = [first.captured ? 'win-material' : first.san.includes('+') ? 'check' : 'quiet-move']
    level = first.captured ? 1 : first.san.includes('+') ? 2 : 3
    // fourchette : la pièce jouée attaque ≥ 2 pièces adverses de valeur ≥ à elle (ou le roi)
    const e = new Chess(cand.fen); e.move(first.san)
    const tgt = []
    for (const row of e.board()) for (const p of row) if (p && p.color !== color && (p.type === 'k' || VAL[p.type] >= VAL[first.piece])) {
      if (e.attackers(p.square, color).some(() => true)) {
        // vérifier que l'attaquant est bien la pièce jouée
        const a = e.attackers(p.square, color)
        if (a.includes(first.to)) tgt.push(p.square)
      }
    }
    if (tgt.length >= 2 && first.piece !== 'p' && first.piece !== 'k') { theme.push('fork'); level = Math.max(level, 2) }
  }
  seen.add(key)
  const before = mat(new Chess(cand.fen)), e2 = new Chess(cand.fen); for (const m of san) e2.move(m)
  const gain = (mat(e2) - before) * (color === 'w' ? 1 : -1)
  const side = color === 'w'
  const ev = isMate ? null : (cand.value / 100) * 1
  out.push({
    id: '', level, theme, fen: cand.fen, turn: color, solution, line: san,
    pieceFrom: first.from, piece: first.piece,
    gain, eval: isMate ? null : Math.round((cand.value) ) ,
    hint1: isMate
      ? { fr: 'Cherche d’abord les échecs : combien de cases de fuite reste-t-il au roi ?', ar: 'ابحث أولًا عن الكشات: كم مربعًا بقي للملك؟' }
      : { fr: 'Cherche les captures, les échecs et les menaces avant de jouer.', ar: 'ابحث عن الأكل والكشات والتهديدات قبل أن تلعب.' },
    hint2: { fr: `Le coup se joue avec ${ART[first.piece]}.`, ar: `النقلة تُلعب بقطعة: ${PIECE[first.piece][1]}.` },
    why: isMate
      ? { fr: `Mat en ${n} coup${n > 1 ? 's' : ''} : ${san.slice(0, 2 * n - 1).join(' ')}. Vérifié exhaustivement par le moteur de règles et par Stockfish.`, ar: `كش مات في ${n} نقلات: ${solution.join(' ')}. تم التحقق بالبحث الكامل وبمحرك ستوكفيش.` }
      : { fr: `${solution[0]} est le seul coup gagnant selon Stockfish (écart ≥ 2 pions avec le 2e meilleur coup). Ligne probable : ${san.slice(0, 4).join(' ')}. Gain de matériel sur la ligne : ${gain >= 0 ? '+' : ''}${gain}.`, ar: `${solution[0]} هي النقلة الرابحة الوحيدة بحسب ستوكفيش. الخط المحتمل: ${san.slice(0, 4).join(' ')}.` },
  })
}
out.sort((a, b) => a.level - b.level)
out.forEach((p, i) => { p.id = `pz${String(i + 1).padStart(3, '0')}` })
writeFileSync('src/content/puzzles.json', JSON.stringify({ puzzles: out }, null, 1))
const by = {}; out.forEach((p) => (by[p.level] = (by[p.level] || 0) + 1))
console.log(out.length, 'problèmes', by)
