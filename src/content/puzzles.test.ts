import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { PUZZLES } from './puzzles'
import { forcedMate } from '../chess/solver'

describe('problèmes', () => {
  it('au moins 100 problèmes, ids et positions uniques', () => {
    expect(PUZZLES.length).toBeGreaterThanOrEqual(100)
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
    expect(new Set(PUZZLES.map((p) => p.fen.split(' ').slice(0, 4).join(' '))).size).toBe(PUZZLES.length)
  })
  it('les 3 niveaux sont représentés', () => {
    for (const lv of [1, 2, 3]) expect(PUZZLES.some((p) => p.level === lv), `niveau ${lv}`).toBe(true)
  })
  for (const p of PUZZLES) {
    it(`${p.id} : FEN valide, trait cohérent, solution légale, indices et explication`, () => {
      const c = new Chess(p.fen)
      expect(c.turn()).toBe(p.turn)
      expect(c.isGameOver()).toBe(false)
      expect(p.solution.length % 2).toBe(1) // commence et finit par le joueur
      for (const san of p.line) expect(c.move(san).san).toBe(san)
      expect(p.solution).toEqual(p.line.slice(0, p.solution.length))
      for (const t of [p.hint1, p.hint2, p.why]) { expect(t.fr.length).toBeGreaterThan(5); expect(t.ar.length).toBeGreaterThan(5) }
      expect(p.theme.length).toBeGreaterThan(0)
    })
    if (p.theme[0].startsWith('mate-in-')) {
      it(`${p.id} : mat en ${p.theme[0].slice(8)} prouvé par recherche exhaustive`, () => {
        const n = Number(p.theme[0].slice(8))
        expect(forcedMate(p.fen, n).map((m) => m.san)).toContain(p.solution[0])
        const c = new Chess(p.fen)
        for (const m of p.solution) c.move(m)
        expect(c.isCheckmate()).toBe(true)
      }, 180_000)
    }
  }
})
