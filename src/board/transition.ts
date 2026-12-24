import { Chess, type PieceSymbol, type Square } from 'chess.js'

export type BoardSound = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'end'
export interface Slide { from: Square; to: Square }

const FILES = 'abcdefgh'

/** Placement d'une FEN : case → lettre de pièce (majuscule = Blancs). */
function placement(fen: string): Map<Square, string> {
  const map = new Map<Square, string>()
  fen.split(' ')[0].split('/').forEach((row, i) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch)
      else map.set(`${FILES[f++]}${8 - i}` as Square, ch)
    }
  })
  return map
}

const dist = (a: Square, b: Square) => Math.hypot(FILES.indexOf(a[0]) - FILES.indexOf(b[0]), Number(a[1]) - Number(b[1]))

/**
 * Pièces à faire glisser pour passer d'une position à l'autre (coup joué, annulé, ou réponse).
 * Purement visuel. Renvoie [] si les positions sont trop différentes (nouvelle leçon, FEN chargée).
 */
export function slides(prevFen: string, nextFen: string): Slide[] {
  const a = placement(prevFen), b = placement(nextFen)
  const gone: [Square, string][] = [], come: [Square, string][] = []
  for (const [sq, p] of a) if (b.get(sq) !== p) gone.push([sq, p])
  for (const [sq, p] of b) if (a.get(sq) !== p) come.push([sq, p])
  if (come.length === 0 || new Set([...gone, ...come].map(([s]) => s)).size > 6) return []
  const out: Slide[] = []
  const take = (to: Square, piece: string) => {
    const i = gone.reduce((best, [sq, p], k) => (p === piece && (best < 0 || dist(sq, to) < dist(gone[best][0], to)) ? k : best), -1)
    if (i < 0) return false
    out.push({ from: gone[i][0], to })
    gone.splice(i, 1)
    return true
  }
  const rest = come.filter(([to, p]) => !take(to, p))
  // Promotion (ou son annulation) : la pièce change de nature entre l'avant-dernière et la dernière rangée.
  for (const [to, p] of rest) {
    const white = p === p.toUpperCase()
    const i = gone.findIndex(([sq, g]) => (g === g.toUpperCase()) === white && (g.toLowerCase() === 'p') !== (p.toLowerCase() === 'p')
      && Math.abs(FILES.indexOf(sq[0]) - FILES.indexOf(to[0])) <= 1 && new Set([sq[1], to[1]]).size === 2
      && [sq[1], to[1]].every((r) => (white ? '78' : '12').includes(r)))
    if (i >= 0) { out.push({ from: gone[i][0], to }); gone.splice(i, 1) }
  }
  return out
}

/**
 * Son à jouer si `nextFen` suit `prevFen` par UN coup légal (validé par chess.js), sinon null.
 * Une annulation ou un changement de leçon reste donc silencieux.
 */
export function soundOf(prevFen: string, nextFen: string): BoardSound | null {
  const moved = slides(prevFen, nextFen)
  const target = nextFen.split(' ')[0]
  for (const { from, to } of moved) {
    for (const promotion of [undefined, 'q', 'r', 'b', 'n'] as (PieceSymbol | undefined)[]) {
      const c = new Chess(prevFen)
      let m
      try { m = c.move({ from, to, promotion }) } catch { continue }
      if (c.fen().split(' ')[0] !== target) continue
      if (c.isGameOver()) return 'end'
      if (c.inCheck()) return 'check'
      if (m.promotion) return 'promote'
      if (m.isKingsideCastle() || m.isQueensideCastle()) return 'castle'
      return m.captured ? 'capture' : 'move'
    }
  }
  return null
}
