// Génère un plan de solutions (coups à jouer, cases à toucher, bonnes réponses) pour les tests de bout en bout.
import { writeFileSync } from 'node:fs'
import { ALL_LESSONS, acceptedMoves, acceptedSquares } from '../src/content/lessons'

const plan = ALL_LESSONS.map((l) => ({
  id: l.id,
  steps: l.steps.length,
  exercises: l.exercises.map((e) =>
    e.type === 'move'
      ? { type: 'move', moves: acceptedMoves(e).map((m) => ({ from: m.from, to: m.to, promotion: m.promotion ?? null })), turn: e.fen.split(' ')[1] }
      : { type: 'tap', squares: acceptedSquares(e) },
  ),
  quiz: l.quiz.map((q) => q.correct),
  wrongQuiz: l.quiz.map((q) => (q.correct === 0 ? 1 : 0)),
}))
writeFileSync(process.argv[2], JSON.stringify(plan, null, 1))
console.log('plan écrit :', plan.length, 'leçons')
