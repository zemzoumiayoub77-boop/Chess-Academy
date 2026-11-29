import type { ComputerGame, LessonProgress, Profile, PuzzleStat } from './db'

export type TopicKey = 'pieces' | 'rules' | 'tactics' | 'strategy' | 'middlegame' | 'endgames' | 'openings'
export const TOPIC_ORDER: TopicKey[] = ['pieces', 'rules', 'openings', 'tactics', 'strategy', 'middlegame', 'endgames']

export interface Summary {
  profile: Profile
  topics: Record<TopicKey, { done: number; total: number }>
  lessonsDone: number
  lessonsTotal: number
  quizPct: number | null // moyenne des quiz (leçons commencées)
  puzzlesSolved: number
  puzzlesTotal: number
  puzzleMistakes: number
  puzzleHints: number
  games: number
  wins: number
  lastActivity: number | null
  /** Nombre d'actions par jour sur les 14 derniers jours (le plus ancien d'abord). */
  activity: number[]
}

export interface Catalog {
  /** id de leçon → thème ; les ouvertures sont comptées à part. */
  lessonTopic: Record<string, TopicKey>
  openingIds: string[]
  puzzleCount: number
}

const DAY = 86_400_000

/** Calcul pur (testable sans IndexedDB). `now` est injecté pour des résultats déterministes. */
export function summarize(
  profile: Profile, lessons: LessonProgress[], puzzles: PuzzleStat[], games: ComputerGame[], cat: Catalog, now: number,
): Summary {
  const topics = Object.fromEntries(TOPIC_ORDER.map((k) => [k, { done: 0, total: 0 }])) as Summary['topics']
  for (const t of Object.values(cat.lessonTopic)) topics[t].total++
  topics.openings.total = cat.openingIds.length
  const done = new Set<string>()
  const quiz: number[] = []
  for (const r of lessons) {
    const topic = r.lessonId.startsWith('opening:') ? ('openings' as const) : cat.lessonTopic[r.lessonId]
    if (!topic) continue // leçon inconnue (fichier d'une version plus récente) : ignorée
    if (r.completed && !done.has(r.lessonId)) { done.add(r.lessonId); topics[topic].done++ }
    if (r.quizTotal > 0) quiz.push(r.quizScore / r.quizTotal)
  }
  const stamps = [...lessons.map((r) => r.updatedAt), ...puzzles.map((r) => r.updatedAt), ...games.map((g) => g.finishedAt)]
  const activity = Array<number>(14).fill(0)
  const startOfToday = Math.floor(now / DAY) * DAY
  for (const s of stamps) {
    const back = Math.floor((startOfToday - Math.floor(s / DAY) * DAY) / DAY)
    if (back >= 0 && back < 14) activity[13 - back]++
  }
  return {
    profile,
    topics,
    lessonsDone: Object.values(topics).reduce((a, t) => a + t.done, 0),
    lessonsTotal: Object.values(topics).reduce((a, t) => a + t.total, 0),
    quizPct: quiz.length ? Math.round((quiz.reduce((a, b) => a + b, 0) / quiz.length) * 100) : null,
    puzzlesSolved: puzzles.filter((p) => p.solved).length,
    puzzlesTotal: cat.puzzleCount,
    puzzleMistakes: puzzles.reduce((a, p) => a + p.mistakes, 0),
    puzzleHints: puzzles.reduce((a, p) => a + p.hintsUsed, 0),
    games: games.length,
    wins: games.filter((g) => g.result === 'win').length,
    lastActivity: stamps.length ? Math.max(...stamps) : null,
    activity,
  }
}

const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`

/** CSV de la classe (BOM UTF-8 pour qu'Excel affiche correctement l'arabe et le français). */
export function classCsv(rows: Summary[]): string {
  const head = ['Nom', 'Leçons terminées', 'Leçons total', 'Moyenne quiz %', 'Problèmes résolus', 'Problèmes total', 'Erreurs problèmes', 'Indices', 'Parties vs ordinateur', 'Victoires', 'Dernière activité']
  const lines = rows.map((s) => [
    q(s.profile.name), s.lessonsDone, s.lessonsTotal, s.quizPct ?? '', s.puzzlesSolved, s.puzzlesTotal, s.puzzleMistakes, s.puzzleHints, s.games, s.wins,
    s.lastActivity ? q(new Date(s.lastActivity).toISOString().slice(0, 16).replace('T', ' ')) : '',
  ].join(','))
  return '﻿' + [head.map(q).join(','), ...lines].join('\r\n') + '\r\n'
}
