import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { FUNDAMENTALS, acceptedMoves, acceptedSquares } from './lessons'
import { statusOfChess } from '../chess/game'
import type { Text } from './types'

const SQUARE = /^[a-h][1-8]$/
const hasText = (t: Text | undefined) => Boolean(t && t.ar.trim() && t.fr.trim())

describe('leçons fondamentales : contenu vérifié par le moteur de règles', () => {
  it('contient les 17 leçons demandées, avec identifiants uniques', () => {
    expect(FUNDAMENTALS).toHaveLength(17)
    expect(new Set(FUNDAMENTALS.map((l) => l.id)).size).toBe(17)
  })

  for (const lesson of FUNDAMENTALS) {
    describe(lesson.id, () => {
      it('a titre, résumé, étapes, exercices et quiz en arabe et en français', () => {
        expect(hasText(lesson.title)).toBe(true)
        expect(hasText(lesson.summary)).toBe(true)
        expect(lesson.steps.length).toBeGreaterThanOrEqual(2)
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(3)
        expect(lesson.quiz.length).toBeGreaterThanOrEqual(3)
        for (const s of lesson.steps) expect(hasText(s.text)).toBe(true)
        for (const e of lesson.exercises) {
          expect(hasText(e.prompt)).toBe(true)
          expect(hasText(e.hint)).toBe(true)
          expect(hasText(e.why)).toBe(true)
        }
      })

      it('toutes les positions des étapes sont des FEN valides', () => {
        lesson.steps.forEach((s, i) => {
          expect(() => new Chess(s.fen), `étape ${i + 1}`).not.toThrow()
          for (const a of s.arrows ?? []) {
            expect(SQUARE.test(a.slice(0, 2)) && SQUARE.test(a.slice(2, 4)), `flèche ${a}`).toBe(true)
          }
          for (const m of s.marks ?? []) expect(SQUARE.test(m)).toBe(true)
          if (s.show) {
            expect(SQUARE.test(s.show)).toBe(true)
            expect(new Chess(s.fen).get(s.show as never), `étape ${i + 1}: aucune pièce en ${s.show}`).toBeTruthy()
          }
        })
      })

      it('les statuts annoncés dans les étapes sont confirmés par chess.js', () => {
        lesson.steps.forEach((s, i) => {
          if (!s.expect) return
          const chess = new Chess(s.fen)
          const st = statusOfChess(chess)
          const label = `étape ${i + 1} (${s.expect})`
          if (s.expect === 'check') expect(chess.inCheck(), label).toBe(true)
          if (s.expect === 'checkmate') expect(st.kind, label).toBe('checkmate')
          if (s.expect === 'stalemate') expect(st.kind, label).toBe('stalemate')
          if (s.expect === 'draw') expect(st.kind, label).toBe('draw')
        })
      })

      it('chaque exercice a au moins une solution légale, et seulement des solutions légales', () => {
        lesson.exercises.forEach((e, i) => {
          const label = `exercice ${i + 1}`
          expect(() => new Chess(e.fen), label).not.toThrow()
          if (e.type === 'move') {
            const found = acceptedMoves(e)
            expect(found.length, `${label}: aucune solution`).toBeGreaterThan(0)
            if (e.goal === 'san') {
              expect(found.length, `${label}: un coup « accept » est illégal`).toBe(new Set(e.accept).size)
            }
          } else {
            const squares = acceptedSquares(e)
            expect(squares.length, `${label}: aucune case`).toBeGreaterThan(0)
            squares.forEach((q) => expect(SQUARE.test(q)).toBe(true))
            if (e.from) expect(new Chess(e.fen).get(e.from as never), `${label}: pas de pièce en ${e.from}`).toBeTruthy()
            if (e.answers && e.prompt.fr.includes('roque')) {
              const legalTargets = new Chess(e.fen).moves({ square: 'e1', verbose: true }).map((m) => m.to)
              e.answers.forEach((a) => expect(legalTargets).toContain(a))
            }
          }
        })
      })

      it('le quiz est cohérent', () => {
        lesson.quiz.forEach((q, i) => {
          expect(hasText(q.q), `question ${i + 1}`).toBe(true)
          expect(q.options.length).toBeGreaterThanOrEqual(2)
          expect(q.correct).toBeGreaterThanOrEqual(0)
          expect(q.correct).toBeLessThan(q.options.length)
          q.options.forEach((o) => expect(hasText(o)).toBe(true))
          expect(hasText(q.why)).toBe(true)
        })
      })
    })
  }
})
