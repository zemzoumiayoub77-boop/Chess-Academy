import data from './puzzles.json'
import type { Text } from './types'

export interface Puzzle {
  id: string
  level: 1 | 2 | 3
  theme: string[]
  fen: string
  turn: 'w' | 'b'
  /** Coups SAN : le joueur, la réponse, le joueur… */
  solution: string[]
  /** Ligne complète du moteur (pour l'explication). */
  line: string[]
  piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
  gain: number
  hint1: Text
  hint2: Text
  why: Text
}

export const PUZZLES = (data as unknown as { puzzles: Puzzle[] }).puzzles
export const getPuzzle = (id: string) => PUZZLES.find((p) => p.id === id)
