import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import raw from './endgames.json'
import { acceptedMoves, ENDGAMES } from './lessons'
import type { Lesson, MoveExercise } from './types'

const lessons = (raw as unknown as { lessons: Lesson[] }).lessons

describe('finales', () => {
  it('6 leçons, ids uniques, exposées par le chargeur', () => {
    expect(lessons.length).toBe(6)
    expect(ENDGAMES.length).toBe(6)
    expect(new Set(lessons.map((l) => l.id)).size).toBe(6)
  })
  for (const l of lessons) {
    it(`${l.id} : positions, statuts, exercices et quiz valides`, () => {
      for (const s of l.steps) {
        const c = new Chess(s.fen)
        expect(s.text.ar.length).toBeGreaterThan(5)
        if (s.expect === 'stalemate') expect(c.isStalemate(), 'pat attendu').toBe(true)
        if (s.expect === 'checkmate') expect(c.isCheckmate()).toBe(true)
      }
      for (const ex of l.exercises as MoveExercise[]) {
        const c = new Chess(ex.fen)
        for (const a of ex.accept ?? []) expect(c.moves(), a).toContain(a)
        const ok = acceptedMoves(ex)
        expect(ok.length).toBeGreaterThan(0)
        if (ex.goal === 'mate') for (const m of ok) { const d = new Chess(ex.fen); d.move(m.san); expect(d.isCheckmate()).toBe(true) }
      }
      for (const q of l.quiz) expect(q.correct).toBeLessThan(q.options.length)
    })
  }
  it('le piège du pat est réel : la « mauvaise » dame donne pat, pas mat', () => {
    const a = new Chess('k7/8/1K6/8/8/8/2Q5/8 w - - 0 1'); a.move('Qc7'); expect(a.isStalemate()).toBe(true)
    const b = new Chess('7k/8/5K2/6Q1/8/8/8/8 w - - 0 1'); b.move('Qg6'); expect(b.isStalemate()).toBe(true)
    const c = new Chess('7k/8/5K2/6Q1/8/8/8/8 w - - 0 1'); c.move('Qg7'); expect(c.isCheckmate()).toBe(true)
  })
  it('promotion : e8=Q légal, la promotion en roi n’existe pas', () => {
    const c = new Chess('8/4P1k1/8/8/8/8/8/K7 w - - 0 1')
    expect(c.moves()).toContain('e8=Q')
    expect(c.moves().some((m) => m.includes('=K'))).toBe(false)
  })
})
