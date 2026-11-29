import type { TKey } from './state/settings'

export interface Section {
  id: string
  path: string
  label: TKey
  glyph: string // pièce d'échecs Unicode (aucune image externe)
  phase: number // phase du plan de développement qui réalise la section
  audience: 'all' | 'teacher'
  implemented: boolean
}

export const SECTIONS: Section[] = [
  { id: 'dashboard', path: '/', label: 'nav.dashboard', glyph: '♚', phase: 1, audience: 'all', implemented: true },
  { id: 'learn', path: '/learn', label: 'nav.learn', glyph: '♟', phase: 3, audience: 'all', implemented: true },
  { id: 'pieces', path: '/pieces', label: 'nav.pieces', glyph: '♞', phase: 3, audience: 'all', implemented: true },
  { id: 'rules', path: '/rules', label: 'nav.rules', glyph: '♜', phase: 3, audience: 'all', implemented: true },
  { id: 'openings', path: '/openings', label: 'nav.openings', glyph: '♝', phase: 4, audience: 'all', implemented: true },
  { id: 'tactics', path: '/tactics', label: 'nav.tactics', glyph: '♞', phase: 5, audience: 'all', implemented: true },
  { id: 'strategy', path: '/strategy', label: 'nav.strategy', glyph: '♛', phase: 5, audience: 'all', implemented: true },
  { id: 'middlegame', path: '/middlegame', label: 'nav.middlegame', glyph: '♜', phase: 5, audience: 'all', implemented: true },
  { id: 'endgames', path: '/endgames', label: 'nav.endgames', glyph: '♔', phase: 6, audience: 'all', implemented: true },
  { id: 'board', path: '/board', label: 'nav.board', glyph: '♗', phase: 2, audience: 'all', implemented: true },
  { id: 'puzzles', path: '/puzzles', label: 'nav.puzzles', glyph: '♘', phase: 7, audience: 'all', implemented: true },
  { id: 'computer', path: '/computer', label: 'nav.computer', glyph: '♕', phase: 8, audience: 'all', implemented: true },
  { id: 'twoPlayers', path: '/two-players', label: 'nav.twoPlayers', glyph: '♙', phase: 9, audience: 'all', implemented: true },
  { id: 'tournament', path: '/tournament', label: 'nav.tournament', glyph: '♖', phase: 10, audience: 'all', implemented: true },
  { id: 'progress', path: '/progress', label: 'nav.progress', glyph: '★', phase: 9, audience: 'all', implemented: true },
  { id: 'teacher', path: '/teacher', label: 'nav.teacher', glyph: '✎', phase: 9, audience: 'teacher', implemented: true },
  { id: 'settings', path: '/settings', label: 'nav.settings', glyph: '⚙', phase: 1, audience: 'all', implemented: true },
]
