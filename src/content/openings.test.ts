import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { loadPgn, verifyLine } from '../chess/game'
import { OPENINGS, buildExercises, pgnOf } from './openings'
import { acceptedMoves } from './lessons'

const has = (t?: { ar: string; fr: string }) => Boolean(t && t.ar.trim() && t.fr.trim())

/** chess.js doit reproduire exactement la notation stockée (ex. « Bxc4 », « exd5 », « O-O »). */
function canonical(moves: string[]): { ok: boolean; at?: number; got?: string } {
  const chess = new Chess()
  for (let i = 0; i < moves.length; i++) {
    try {
      const m = chess.move(moves[i])
      if (m.san !== moves[i]) return { ok: false, at: i, got: m.san }
    } catch {
      return { ok: false, at: i, got: 'ILLÉGAL' }
    }
  }
  return { ok: true }
}

describe('bibliothèque d’ouvertures : toutes les lignes sont vérifiées par chess.js', () => {
  it('contient 8 ouvertures blanches et 9 défenses noires, aux trois niveaux', () => {
    expect(OPENINGS.filter((o) => o.side === 'white')).toHaveLength(8)
    expect(OPENINGS.filter((o) => o.side === 'black')).toHaveLength(9)
    expect(new Set(OPENINGS.map((o) => o.id)).size).toBe(17)
    for (const lv of [1, 2, 3]) expect(OPENINGS.some((o) => o.level === lv)).toBe(true)
  })

  for (const op of OPENINGS) {
    describe(op.id, () => {
      const moves = op.line.map((m) => m.san)

      it('nom en 3 langues, histoire, ECO', () => {
        expect(has(op.name) && op.name.en).toBeTruthy()
        expect(has(op.history)).toBe(true)
        expect(op.eco).toMatch(/^[A-E]\d\d$/)
      })

      it('la ligne principale est légale et en SAN canonique (≥ 10 demi-coups)', () => {
        expect(moves.length).toBeGreaterThanOrEqual(10)
        expect(verifyLine(new Chess().fen(), moves)).toEqual({ ok: true })
        expect(canonical(moves)).toEqual({ ok: true })
      })

      it('chaque coup a une idée stratégique en arabe et en français', () => {
        op.line.forEach((m, i) => expect(has(m.idea), `coup ${i + 1} (${m.san})`).toBe(true))
      })

      it('les variantes sont légales et canoniques', () => {
        expect(op.variations.length).toBeGreaterThanOrEqual(1)
        for (const v of op.variations) {
          expect(has(v.name) && has(v.note)).toBe(true)
          expect(canonical(v.moves), `variante ${v.name.fr}`).toEqual({ ok: true })
        }
      })

      it('erreurs fréquentes présentes', () => {
        expect(op.mistakes.length).toBeGreaterThanOrEqual(2)
        op.mistakes.forEach((m) => expect(has(m)).toBe(true))
      })

      it('PGN : export puis import redonnent la même ligne', () => {
        const r = loadPgn(pgnOf(moves, { Event: op.name.en! }))
        expect(r.ok && r.state.moves).toEqual(moves)
      })

      it('exercices : 3 niveaux, trait du bon camp, une seule solution légale', () => {
        const exs = buildExercises(op)
        expect(new Set(exs.map((e) => e.level))).toEqual(new Set([1, 2, 3]))
        for (const e of exs) {
          expect(new Chess(e.fen).turn()).toBe(op.side === 'white' ? 'w' : 'b')
          expect(acceptedMoves(e)).toHaveLength(1)
        }
      })
    })
  }
})
