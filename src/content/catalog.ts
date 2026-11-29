import { ALL_LESSONS } from './lessons'
import { OPENINGS } from './openings'
import { PUZZLES } from './puzzles'
import type { Catalog } from '../storage/summary'

/** Catalogue du contenu, pour calculer la progression (leçon → thème). */
export const CATALOG: Catalog = {
  lessonTopic: Object.fromEntries(ALL_LESSONS.map((l) => [l.id, l.topic])),
  openingIds: OPENINGS.map((o) => `opening:${o.id}`),
  puzzleCount: PUZZLES.length,
}
