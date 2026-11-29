export interface Text { ar: string; fr: string; en?: string }

export interface LessonStep {
  fen: string
  text: Text
  /** Case dont on affiche les déplacements possibles. */
  show?: string
  /** Flèches au format "e2e4". */
  arrows?: string[]
  marks?: string[]
  /** Statut que le moteur de règles doit confirmer (contrôlé par les tests). */
  expect?: 'check' | 'checkmate' | 'stalemate' | 'draw'
  /**
   * Démonstration pas à pas : liste de coups SAN jouée depuis `fen`.
   * Au chargement, l'étape est développée en une étape par coup (voir expandSteps).
   * `notes[i]` explique le coup i. `win` : les tests exigent un gain de matériel ou un mat à la fin.
   */
  line?: string[]
  notes?: Text[]
  win?: boolean
}

export type MoveGoal = 'san' | 'check' | 'mate' | 'capture' | 'doublecheck'

export interface MoveExercise {
  type: 'move'
  fen: string
  goal: MoveGoal
  /** Coups SAN acceptés (obligatoire si goal = 'san'). */
  accept?: string[]
  /** Ligne de solution (SAN) vérifiée par les tests : le gain de matériel ou le mat doit être réel. */
  line?: string[]
  /** Propriété vérifiée après le coup de solution : la pièce de cette case est clouée (aucun coup légal). */
  pinned?: string
  prompt: Text
  hint: Text
  why: Text
}

export interface TapExercise {
  type: 'tap'
  fen: string
  /** Toutes les destinations légales de la pièce sur cette case sont acceptées. */
  from?: string
  /** Ou une liste explicite de cases acceptées. */
  answers?: string[]
  /** Propriété structurelle que chaque case de `answers` doit vraiment posséder (contrôlé par les tests). */
  check?: 'isolated' | 'doubled' | 'passed' | 'open-file' | 'outpost' | 'hanging' | 'between'
  prompt: Text
  hint: Text
  why: Text
}

export type Exercise = MoveExercise | TapExercise

export interface QuizQuestion {
  q: Text
  options: Text[]
  correct: number
  why: Text
}

export interface Lesson {
  id: string
  topic: 'pieces' | 'rules' | 'tactics' | 'strategy' | 'middlegame' | 'endgames'
  level: 1 | 2 | 3 | 4
  order: number
  title: Text
  summary: Text
  steps: LessonStep[]
  exercises: Exercise[]
  quiz: QuizQuestion[]
}

export interface OpeningMove { san: string; idea: Text }
export interface OpeningVariation { name: Text; moves: string[]; note: Text }
export interface Opening {
  id: string
  side: 'white' | 'black'
  /** Difficulté : 1 débutant, 2 intermédiaire, 3 avancé. */
  level: 1 | 2 | 3
  eco: string
  name: Text
  history: Text
  line: OpeningMove[]
  variations: OpeningVariation[]
  mistakes: Text[]
  /** Exercices : `ply` est l'index (dans la ligne principale) du coup à retrouver. */
  exercises: { level: 1 | 2 | 3; ply: number }[]
}
