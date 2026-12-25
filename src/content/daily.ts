import { PUZZLES, type Puzzle } from './puzzles'

/** Problème du jour : même problème pour toute la classe le même jour (date locale), sans serveur. */
export function dailyPuzzle(date: Date, list: Puzzle[] = PUZZLES): Puzzle {
  const day = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
  let step = 37 // pas premier avec la taille : chaque problème sort une fois avant toute répétition
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  while (gcd(step, list.length) !== 1) step++
  return list[(day * step) % list.length]
}
