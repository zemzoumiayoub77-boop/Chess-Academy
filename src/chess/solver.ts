import { Chess, type Move } from 'chess.js'

/** Valeurs matérielles classiques (en pions). Le roi ne compte pas. */
export const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

/** Matériel blanc − matériel noir pour une FEN. */
export function materialBalance(fen: string): number {
  let total = 0
  for (const row of new Chess(fen).board()) {
    for (const p of row) if (p) total += (p.color === 'w' ? 1 : -1) * VALUE[p.type]
  }
  return total
}

/** Coups qui donnent mat immédiatement. */
export function mateInOne(fen: string): Move[] {
  const c = new Chess(fen)
  return c.moves({ verbose: true }).filter((m) => {
    const d = new Chess(fen)
    d.move(m.san)
    return d.isCheckmate()
  })
}

/**
 * Coups du camp au trait qui forcent le mat en au plus n coups, quelle que soit la défense.
 * Recherche exhaustive : réservée aux petites positions pédagogiques (n ≤ 3).
 */
export function forcedMate(fen: string, n: number): Move[] {
  if (n <= 1) return mateInOne(fen)
  const c = new Chess(fen)
  const out: Move[] = []
  for (const m of c.moves({ verbose: true })) {
    const d = new Chess(fen)
    d.move(m.san)
    if (d.isCheckmate()) { out.push(m); continue }
    const replies = d.moves()
    if (replies.length === 0) continue // pat : pas un mat
    const all = replies.every((r) => {
      const e = new Chess(d.fen())
      e.move(r)
      return forcedMate(e.fen(), n - 1).length > 0
    })
    if (all) out.push(m)
  }
  return out
}

/** Nombre de pièces qui donnent échec au roi du camp au trait. */
export function checkerCount(fen: string): number {
  const c = new Chess(fen)
  if (!c.inCheck()) return 0
  const turn = c.turn()
  for (const row of c.board()) {
    for (const p of row) {
      if (p && p.type === 'k' && p.color === turn) return c.attackers(p.square, turn === 'w' ? 'b' : 'w').length
    }
  }
  return 0
}
