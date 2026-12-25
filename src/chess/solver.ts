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

/** Coups qui donnent mat immédiatement (chess.js suffixe « # » si et seulement si la position est mat). */
export function mateInOne(fen: string): Move[] {
  return new Chess(fen).moves({ verbose: true }).filter((m) => m.san.endsWith('#'))
}

/** Échecs d'abord : l'ordre ne change pas le résultat, seulement la vitesse. */
const checksFirst = (sans: string[]) => [...sans.filter((s) => s.endsWith('+')), ...sans.filter((s) => !s.endsWith('+'))]

/** Le camp au trait peut-il forcer le mat en au plus n coups ? S'arrête à la première preuve. */
function canForceMate(c: Chess, n: number): boolean {
  const sans = c.moves()
  if (sans.some((s) => s.endsWith('#'))) return true
  if (n <= 1) return false
  return checksFirst(sans).some((san) => forcesMateAfter(c, san, n))
}

/** Après `san`, toutes les défenses perdent-elles en au plus n − 1 coups ? S'arrête à la première réfutation. */
function forcesMateAfter(c: Chess, san: string, n: number): boolean {
  c.move(san)
  const replies = c.moves()
  // aucune réponse : mat (réussi) ou pat (raté)
  const ok = replies.length === 0
    ? c.inCheck()
    : n > 1 && replies.every((r) => {
      c.move(r)
      const forced = canForceMate(c, n - 1)
      c.undo()
      return forced
    })
  c.undo()
  return ok
}

/**
 * Coups du camp au trait qui forcent le mat en au plus n coups, quelle que soit la défense.
 * Recherche exhaustive : réservée aux petites positions pédagogiques (n ≤ 3).
 */
export function forcedMate(fen: string, n: number): Move[] {
  if (n <= 1) return mateInOne(fen)
  const c = new Chess(fen)
  return c.moves({ verbose: true }).filter((m) => forcesMateAfter(c, m.san, n))
}

/** Preuve exhaustive pour un seul coup : bien plus rapide que de chercher tous les coups gagnants. */
export function isForcedMateMove(fen: string, san: string, n: number): boolean {
  return forcesMateAfter(new Chess(fen), san, n)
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
