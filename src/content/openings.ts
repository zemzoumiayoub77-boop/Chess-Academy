import { Chess } from 'chess.js'
import { START_FEN, exportPgn } from '../chess/game'
import data from './openings.json'
import type { MoveExercise, Opening, Text } from './types'

export const OPENINGS = (data as unknown as { openings: Opening[] }).openings
export const getOpening = (id: string) => OPENINGS.find((o) => o.id === id)

/** Position (FEN) après les `ply` premiers demi-coups d'une liste SAN. */
export function fenAfter(moves: string[], ply: number, startFen = START_FEN): string {
  const chess = new Chess(startFen)
  for (let i = 0; i < ply; i++) chess.move(moves[i])
  return chess.fen()
}

export function pgnOf(moves: string[], headers: Record<string, string> = {}): string {
  return exportPgn({ startFen: START_FEN, moves, ply: moves.length }, headers)
}

const PIECES: Record<string, Text> = {
  K: { ar: 'الملك', fr: 'le roi' }, Q: { ar: 'الوزير', fr: 'la dame' }, R: { ar: 'القلعة', fr: 'une tour' },
  B: { ar: 'الفيل', fr: 'un fou' }, N: { ar: 'الحصان', fr: 'un cavalier' },
}

function pieceHint(san: string): Text {
  if (san.startsWith('O-O')) return { ar: 'هذه النقلة هي التبييت.', fr: 'Ce coup est le roque.' }
  const p = PIECES[san[0]]
  if (p) return { ar: `هذه نقلة بـ ${p.ar}.`, fr: `Ce coup se joue avec ${p.fr}.` }
  return { ar: 'هذه نقلة بيدق.', fr: 'Ce coup se joue avec un pion.' }
}

/** Construit les exercices d'une ouverture : à chaque fois, retrouver le coup de théorie. */
export function buildExercises(op: Opening): (MoveExercise & { level: 1 | 2 | 3 })[] {
  const moves = op.line.map((m) => m.san)
  return op.exercises.map((e) => ({
    level: e.level,
    type: 'move',
    goal: 'san',
    fen: fenAfter(moves, e.ply),
    accept: [moves[e.ply]],
    prompt: {
      ar: `${op.name.ar}: ما هي النقلة الصحيحة في النظرية؟`,
      fr: `${op.name.fr} : quel est le coup de la théorie ?`,
    },
    hint: pieceHint(moves[e.ply]),
    why: op.line[e.ply].idea,
  }))
}
