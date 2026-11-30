import { englishOf } from './english'
import { Chess, type Move } from 'chess.js'
import { demoMovesFrom } from '../chess/game'
import { checkerCount } from '../chess/solver'
import fundamentalsData from './fundamentals.json'
import tacticsData from './tactics.json'
import strategyData from './strategy.json'
import endgamesData from './endgames.json'
import type { Exercise, Lesson, LessonStep, MoveExercise, TapExercise, Text } from './types'

/**
 * Développe une étape « line » en une étape pour la position de départ,
 * puis une étape par coup joué (avec la flèche du coup et sa note).
 */
export function expandSteps(steps: LessonStep[]): LessonStep[] {
  const out: LessonStep[] = []
  for (const st of steps) {
    out.push(st)
    if (!st.line) continue
    const chess = new Chess(st.fen)
    st.line.forEach((san, i) => {
      const m = chess.move(san)
      out.push({
        fen: chess.fen(),
        text: st.notes?.[i] ?? st.text,
        arrows: [m.from + m.to],
        expect: chess.isCheckmate() ? 'checkmate' : undefined,
      })
    })
  }
  return out
}

const load = (d: unknown): Lesson[] =>
  (d as { lessons: Lesson[] }).lessons.map((l) => ({ ...l, steps: expandSteps(l.steps) })).sort((a, b) => a.order - b.order)

export const FUNDAMENTALS = load(fundamentalsData)
export const TACTICS = load(tacticsData)
const STRAT_ALL = load(strategyData)
export const STRATEGY = STRAT_ALL.filter((l) => l.topic === 'strategy')
export const MIDDLEGAME = STRAT_ALL.filter((l) => l.topic === 'middlegame')
export const ENDGAMES = load(endgamesData)
export const ALL_LESSONS: Lesson[] = [...FUNDAMENTALS, ...TACTICS, ...STRATEGY, ...MIDDLEGAME, ...ENDGAMES]

export const getLesson = (id: string) => ALL_LESSONS.find((l) => l.id === id)

/** Chemin de la page de liste pour un thème. */
export const TOPIC_PATH: Record<Lesson['topic'], string> = {
  pieces: '/pieces', rules: '/rules', tactics: '/tactics', strategy: '/strategy', middlegame: '/middlegame', endgames: '/endgames',
}

/** Texte dans la langue demandée. L'anglais vient du dictionnaire english.ts ; repli sur le français (jamais attendu : un test impose 100 % de couverture). */
export function pick(text: Text | undefined, lang: 'ar' | 'fr' | 'en'): string {
  if (!text) return ''
  if (lang === 'en') return text.en ?? englishOf(text.fr) ?? text.fr ?? text.ar
  return text[lang] ?? text.fr ?? text.ar
}

const strip = (san: string) => san.replace(/[+#]/g, '')

/** Tous les coups légaux acceptés pour un exercice de type « move ». */
export function acceptedMoves(ex: MoveExercise): Move[] {
  const legal = new Chess(ex.fen).moves({ verbose: true })
  switch (ex.goal) {
    case 'san': {
      const ok = new Set((ex.accept ?? []).map(strip))
      return legal.filter((m) => ok.has(strip(m.san)))
    }
    case 'check':
      return legal.filter((m) => m.san.includes('+') || m.san.includes('#'))
    case 'mate':
      return legal.filter((m) => m.san.includes('#'))
    case 'capture':
      return legal.filter((m) => m.captured)
    case 'doublecheck':
      return legal.filter((m) => {
        if (!m.san.includes('+') && !m.san.includes('#')) return false
        const d = new Chess(ex.fen)
        d.move(m.san)
        return checkerCount(d.fen()) >= 2
      })
  }
}

/** Cases acceptées pour un exercice « tap ». */
export function acceptedSquares(ex: TapExercise): string[] {
  if (ex.answers) return ex.answers
  if (ex.from) return demoMovesFrom(ex.fen, ex.from as never).map((m) => m.to)
  return []
}

export function isExerciseCorrectMove(ex: MoveExercise, from: string, to: string, promotion?: string): boolean {
  return acceptedMoves(ex).some((m) => m.from === from && m.to === to && (!m.promotion || m.promotion === promotion))
}

export type { Exercise, Lesson }
