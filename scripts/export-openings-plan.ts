// Plan de solutions des exercices d'ouvertures pour les tests de bout en bout.
import { writeFileSync } from 'node:fs'
import { OPENINGS, buildExercises } from '../src/content/openings'
import { acceptedMoves } from '../src/content/lessons'

const plan = OPENINGS.map((o) => ({
  id: o.id, plies: o.line.length, variations: o.variations.map((v) => v.moves.length),
  mistakes: o.mistakes.length,
  exercises: buildExercises(o).map((e) => ({ ...acceptedMoves(e)[0], promotion: acceptedMoves(e)[0].promotion ?? null })).map((m) => ({ from: m.from, to: m.to, promotion: m.promotion })),
}))
writeFileSync(process.argv[2], JSON.stringify(plan, null, 1))
console.log('plan écrit :', plan.length)
