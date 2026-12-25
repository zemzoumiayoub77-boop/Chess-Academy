import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { TACTICS, acceptedMoves } from './lessons'
import { forcedMate, materialBalance, checkerCount } from '../chess/solver'
import raw from './tactics.json'
import type { Lesson, MoveExercise } from './types'

const lessons = (raw as unknown as { lessons: Lesson[] }).lessons

describe('tactiques : contenu vérifié par chess.js', () => {
  it('contient 15 leçons avec ids uniques', () => {
    expect(lessons.length).toBe(15)
    expect(new Set(lessons.map((l) => l.id)).size).toBe(15)
  })

  for (const l of lessons) {
    describe(l.id, () => {
      it('textes ar + fr, indice, explication, quiz valide', () => {
        for (const s of l.steps) { expect(s.text.ar.length).toBeGreaterThan(5); expect(s.text.fr.length).toBeGreaterThan(5) }
        expect(l.quiz.length).toBeGreaterThanOrEqual(2)
        for (const q of l.quiz) {
          expect(q.correct).toBeLessThan(q.options.length)
          expect(q.options.length).toBeGreaterThanOrEqual(3)
        }
        for (const e of l.exercises) { expect(e.hint.fr.length).toBeGreaterThan(3); expect(e.why.ar.length).toBeGreaterThan(3) }
      })

      it('toutes les lignes sont légales, SAN canonique, notes alignées', () => {
        for (const s of l.steps) {
          if (!s.line) continue
          expect(s.notes?.length).toBe(s.line.length)
          const c = new Chess(s.fen)
          for (const san of s.line) expect(c.move(san).san).toBe(san)
          if (s.win) {
            const end = c.isCheckmate() ? Infinity : materialBalance(c.fen()) - materialBalance(s.fen)
            expect(end).toBeGreaterThanOrEqual(2) // gain réel d'au moins 2 points (ou mat)
          }
        }
      })

      it('exercice : la solution est acceptée et la ligne de solution est légale', () => {
        const ex = l.exercises[0] as MoveExercise
        const c = new Chess(ex.fen)
        const first = c.moves({ verbose: true }).find((m) => m.san === ex.line![0])!
        expect(first).toBeTruthy()
        expect(acceptedMoves(ex).some((m) => m.san === ex.line![0])).toBe(true)
        // les 'accept' sont tous légaux
        for (const a of ex.accept ?? []) expect(c.moves()).toContain(a)
        const d = new Chess(ex.fen)
        for (const san of ex.line!) d.move(san)
      })
    })
  }

  it('mats forcés : mat annoncé réellement forcé', () => {
    const by = (id: string) => lessons.find((l) => l.id === 'tac-' + id)!
    const mate1 = ['backrank', 'anastasia', 'smothered', 'arabian']
    for (const id of mate1) {
      const ex = by(id).exercises[0] as MoveExercise
      const c = new Chess(ex.fen)
      c.move(ex.line![0])
      expect(c.isCheckmate(), id).toBe(true)
    }
    for (const id of ['deflection', 'decoy', 'clearance', 'doublecheck']) {
      const ex = by(id).exercises[0] as MoveExercise
      const first = ex.line![0].replace('+', '')
      expect(forcedMate(ex.fen, 2).map((m) => m.san.replace('+', '')), id).toContain(first)
    }
    // surcharge : la ligne mate en 3 si l'adversaire reprend
    const ov = by('overloading').exercises[0] as MoveExercise
    expect(forcedMate(new Chess(ov.fen).fen(), 3).length).toBe(0) // pas un mat forcé : on gagne d'abord une pièce
  }, 60_000) // recherche exhaustive : durée variable selon l'ordinateur

  it('goal doublecheck : coup accepté = vraiment 2 attaquants', () => {
    const ex = by('doublecheck') as MoveExercise
    const c = new Chess(ex.fen)
    c.move('Bb5+')
    expect(checkerCount(c.fen())).toBe(2)
    expect(acceptedMoves(ex).map((m) => m.san)).toEqual(['Bb5+'])
    function by(_: string) { return lessons.find((l) => l.id === 'tac-doublecheck')!.exercises[0] }
  })

  it('clouage : la pièce visée est réellement clouée avant et attaquée deux fois après', () => {
    const ex = lessons.find((l) => l.id === 'tac-pin')!.exercises[0] as MoveExercise
    const before = new Chess(ex.fen)
    const sq = ex.pinned as 'e7'
    // le cavalier e7 n'a aucun coup légal (cloué par la tour contre le roi)
    expect(before.moves({ square: sq }).length).toBe(0)
    for (const san of ex.accept!) {
      const c = new Chess(ex.fen)
      c.move(san)
      expect(c.attackers(sq, 'w').length).toBeGreaterThanOrEqual(2)
    }
  })

  it('expandSteps produit une étape par coup', () => {
    const l = TACTICS.find((x) => x.id === 'tac-fork')!
    expect(l.steps.length).toBe(2 + 3)
  })
})
