// Plan de test e2e : coups du joueur (from/to) pour chaque problème + un coup faux légal.
import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { PUZZLES } from '../src/content/puzzles'

const plan = PUZZLES.map((p) => {
  const c = new Chess(p.fen)
  const user: { from: string; to: string; promotion: string | null }[] = []
  p.solution.forEach((san, i) => {
    const m = c.move(san)
    if (i % 2 === 0) user.push({ from: m.from, to: m.to, promotion: m.promotion ?? null })
  })
  const f = new Chess(p.fen)
  const wrong = f.moves({ verbose: true }).find((m) => m.san !== p.solution[0] && !m.promotion)!
  return { id: p.id, user, wrong: { from: wrong.from, to: wrong.to }, theme: p.theme[0] }
})
writeFileSync(process.argv[2], JSON.stringify(plan))
console.log('plan problèmes :', plan.length)
