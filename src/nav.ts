import type { IconName } from './components/Icon'
import type { TKey } from './state/settings'

export interface Section {
  id: string
  path: string
  label: TKey
  icon: IconName
  group: 'learn' | 'play' | 'follow'
  phase: number // phase du plan de développement qui réalise la section
  audience: 'all' | 'teacher'
  implemented: boolean
}

export const SECTIONS: Section[] = [
  { id: 'dashboard', path: '/', label: 'nav.dashboard', icon: 'home', group: 'follow', phase: 1, audience: 'all', implemented: true },
  { id: 'learn', path: '/learn', label: 'nav.learn', icon: 'book', group: 'learn', phase: 3, audience: 'all', implemented: true },
  { id: 'pieces', path: '/pieces', label: 'nav.pieces', icon: 'piece-n', group: 'learn', phase: 3, audience: 'all', implemented: true },
  { id: 'rules', path: '/rules', label: 'nav.rules', icon: 'rules', group: 'learn', phase: 3, audience: 'all', implemented: true },
  { id: 'openings', path: '/openings', label: 'nav.openings', icon: 'piece-b', group: 'learn', phase: 4, audience: 'all', implemented: true },
  { id: 'tactics', path: '/tactics', label: 'nav.tactics', icon: 'bolt', group: 'learn', phase: 5, audience: 'all', implemented: true },
  { id: 'strategy', path: '/strategy', label: 'nav.strategy', icon: 'compass', group: 'learn', phase: 5, audience: 'all', implemented: true },
  { id: 'middlegame', path: '/middlegame', label: 'nav.middlegame', icon: 'layers', group: 'learn', phase: 5, audience: 'all', implemented: true },
  { id: 'endgames', path: '/endgames', label: 'nav.endgames', icon: 'flag', group: 'learn', phase: 6, audience: 'all', implemented: true },
  { id: 'board', path: '/board', label: 'nav.board', icon: 'board', group: 'play', phase: 2, audience: 'all', implemented: true },
  { id: 'puzzles', path: '/puzzles', label: 'nav.puzzles', icon: 'target', group: 'play', phase: 7, audience: 'all', implemented: true },
  { id: 'computer', path: '/computer', label: 'nav.computer', icon: 'computer', group: 'play', phase: 8, audience: 'all', implemented: true },
  { id: 'twoPlayers', path: '/two-players', label: 'nav.twoPlayers', icon: 'people', group: 'play', phase: 9, audience: 'all', implemented: true },
  { id: 'tournament', path: '/tournament', label: 'nav.tournament', icon: 'trophy', group: 'follow', phase: 10, audience: 'all', implemented: true },
  { id: 'progress', path: '/progress', label: 'nav.progress', icon: 'chart', group: 'follow', phase: 9, audience: 'all', implemented: true },
  { id: 'teacher', path: '/teacher', label: 'nav.teacher', icon: 'teacher', group: 'follow', phase: 9, audience: 'teacher', implemented: true },
  { id: 'settings', path: '/settings', label: 'nav.settings', icon: 'settings', group: 'follow', phase: 1, audience: 'all', implemented: true },
]
