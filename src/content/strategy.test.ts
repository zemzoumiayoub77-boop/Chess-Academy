import { describe, expect, it } from 'vitest'
import { Chess, type Square } from 'chess.js'
import raw from './strategy.json'
import { acceptedMoves, acceptedSquares, STRATEGY, MIDDLEGAME } from './lessons'
import { forcedMate } from '../chess/solver'
import type { Lesson, MoveExercise, TapExercise } from './types'

const lessons = (raw as unknown as { lessons: Lesson[] }).lessons

type Pawn = { file: number; rank: number; color: 'w' | 'b' }
function pawns(fen: string): Pawn[] {
  const out: Pawn[] = []
  new Chess(fen).board().forEach((row, i) =>
    row.forEach((p, j) => { if (p && p.type === 'p') out.push({ file: j, rank: 8 - i, color: p.color }) }))
  return out
}
const sq = (s: string) => ({ file: s.charCodeAt(0) - 97, rank: Number(s[1]) })

/** Propriétés structurelles recalculées à partir de la position (indépendantes du texte des leçons). */
const checks: Record<string, (fen: string, s: string) => boolean> = {
  center: (_f, s) => ['d4', 'e4', 'd5', 'e5'].includes(s),
  'open-file': (fen, s) => !pawns(fen).some((p) => p.file === sq(s).file),
  isolated: (fen, s) => {
    const c = new Chess(fen).get(s as Square)
    if (!c || c.type !== 'p') return false
    return !pawns(fen).some((p) => p.color === c.color && Math.abs(p.file - sq(s).file) === 1)
  },
  doubled: (fen, s) => {
    const c = new Chess(fen).get(s as Square)
    if (!c || c.type !== 'p') return false
    return pawns(fen).filter((p) => p.color === c.color && p.file === sq(s).file).length >= 2
  },
  passed: (fen, s) => {
    const c = new Chess(fen).get(s as Square)
    if (!c || c.type !== 'p') return false
    const { file, rank } = sq(s)
    return !pawns(fen).some((p) => p.color !== c.color && Math.abs(p.file - file) <= 1 && (c.color === 'w' ? p.rank > rank : p.rank < rank))
  },
  // aucune pièce de pion noir ne pourra jamais attaquer la case (vue des Blancs)
  weak: (fen, s) => {
    const { file, rank } = sq(s)
    return !pawns(fen).some((p) => p.color === 'b' && Math.abs(p.file - file) === 1 && p.rank > rank)
  },
  outpost: (fen, s) => {
    const { file, rank } = sq(s)
    const weak = !pawns(fen).some((p) => p.color === 'b' && Math.abs(p.file - file) === 1 && p.rank > rank)
    const supported = pawns(fen).some((p) => p.color === 'w' && Math.abs(p.file - file) === 1 && p.rank === rank - 1)
    return weak && supported && rank >= 5
  },
  'pawn-protected': (fen, s) => {
    const { file, rank } = sq(s)
    const c = new Chess(fen).get(s as Square)
    if (!c || c.type !== 'p') return false
    return pawns(fen).some((p) => p.color === c.color && Math.abs(p.file - file) === 1 && p.rank === rank + (c.color === 'w' ? -1 : 1))
  },
}

describe('stratégie + milieu de partie', () => {
  it('13 leçons de stratégie et 3 de milieu de partie, ids uniques', () => {
    expect(STRATEGY.length).toBe(13)
    expect(MIDDLEGAME.length).toBe(3)
    expect(new Set(lessons.map((l) => l.id)).size).toBe(16)
  })

  for (const l of lessons) {
    describe(l.id, () => {
      it('positions valides, textes ar+fr, quiz cohérent', () => {
        for (const s of l.steps) { new Chess(s.fen); expect(s.text.ar.length).toBeGreaterThan(5); expect(s.text.fr.length).toBeGreaterThan(5) }
        expect(l.exercises.length).toBeGreaterThanOrEqual(1)
        for (const q of l.quiz) { expect(q.options.length).toBeGreaterThanOrEqual(3); expect(q.correct).toBeLessThan(q.options.length) }
        for (const ex of l.exercises) { expect(ex.hint.fr.length).toBeGreaterThan(3); expect(ex.why.fr.length).toBeGreaterThan(3) }
      })

      it('exercices : réponses vérifiées par les règles', () => {
        for (const ex of l.exercises) {
          if (ex.type === 'move') {
            const m = ex as MoveExercise
            const c = new Chess(m.fen)
            expect(acceptedMoves(m).length, 'coups acceptés').toBeGreaterThan(0)
            for (const a of m.accept ?? []) expect(c.moves(), a).toContain(a)
          } else {
            const t = ex as TapExercise
            const sqs = acceptedSquares(t)
            expect(sqs.length).toBeGreaterThan(0)
            if (t.check) for (const s of t.answers!) expect(checks[t.check](t.fen, s), `${t.check} @ ${s}`).toBe(true)
          }
        }
      })
    })
  }

  it('les mauvaises cases ne passent PAS les propriétés (pas de test trop permissif)', () => {
    expect(checks.isolated('4k3/pp3ppp/8/8/3P4/8/PP3PPP/6K1 w - - 0 1', 'a2')).toBe(false)
    expect(checks.passed('4k3/pp3ppp/8/3P4/8/8/PP3PPP/6K1 w - - 0 1', 'a2')).toBe(false)
    expect(checks.weak('r1bq1rk1/pp3ppp/2p1p3/8/8/2N2N2/PPP2PPP/R1BQ1RK1 w - - 0 1', 'd5')).toBe(false)
    expect(checks['open-file']('r4rk1/pp3ppp/8/8/8/8/PP3PPP/R4RK1 w - - 0 1', 'a4')).toBe(false)
    expect(checks.outpost('r3k2r/pp3ppp/3p4/8/2P5/5N2/PP3PPP/R3K2R w KQkq - 0 1', 'e5')).toBe(false)
  })

  it('exercices de mat : le mat annoncé est bien forcé', () => {
    const plan = lessons.find((l) => l.id === 'str-planning')!.exercises[0] as MoveExercise
    expect(forcedMate(plan.fen, 2).map((m) => m.san)).toContain('Ra8+')
    const king = lessons.find((l) => l.id === 'mid-kingattack')!.exercises[0] as MoveExercise
    expect(acceptedMoves(king).map((m) => m.san)).toEqual(['Rxd8#'])
  })

  it('étape « line » du planning : légale et finit par un mat', () => {
    const st = lessons.find((l) => l.id === 'str-planning')!.steps[0]
    const c = new Chess(st.fen)
    for (const m of st.line!) c.move(m)
    expect(c.isCheckmate()).toBe(true)
  })
})
