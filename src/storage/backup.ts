import type { Tournament } from '../tournament/engine'
import { db, type ComputerGame, type LessonProgress, type Profile, type PuzzleStat } from './db'

/** Fichier d'échange (aucune synchronisation automatique : les données voyagent par fichier). */
export interface BackupFile {
  app: 'chess-academy'
  version: 1
  exportedAt: number
  profiles: Profile[]
  lessonProgress: LessonProgress[]
  puzzleStats: PuzzleStat[]
  computerGames: ComputerGame[]
  /** Tournois (optionnel : les anciens fichiers n'en ont pas). */
  tournaments?: Tournament[]
}

/** Exporte tout (ou seulement certains profils). */
export async function exportData(profileIds?: string[]): Promise<BackupFile> {
  const d = await db()
  const keep = (id: string) => !profileIds || profileIds.includes(id)
  return {
    app: 'chess-academy',
    version: 1,
    exportedAt: Date.now(),
    profiles: (await d.getAll('profiles')).filter((p) => keep(p.id)),
    lessonProgress: (await d.getAll('lessonProgress')).filter((r) => keep(r.profileId)),
    puzzleStats: (await d.getAll('puzzleStats')).filter((r) => keep(r.profileId)),
    computerGames: (await d.getAll('computerGames')).filter((r) => keep(r.profileId)),
    // les tournois ne sont pas liés à un profil : exportés seulement dans une sauvegarde complète
    ...(profileIds ? {} : { tournaments: await d.getAll('tournaments') }),
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const str = (x: unknown) => typeof x === 'string' && x.length > 0
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x)

/** Valide un fichier importé : rejette tout ce qui n'a pas exactement la forme attendue. */
export function parseBackup(text: string): { ok: true; data: BackupFile } | { ok: false; error: string } {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { ok: false, error: 'json' } }
  if (!isObj(raw) || raw.app !== 'chess-academy') return { ok: false, error: 'format' }
  if (raw.version !== 1) return { ok: false, error: 'version' }
  const arr = (k: string) => (Array.isArray(raw[k]) ? (raw[k] as unknown[]) : null)
  const profiles = arr('profiles'), lp = arr('lessonProgress'), ps = arr('puzzleStats'), cg = arr('computerGames')
  if (!profiles || !lp || !ps || !cg) return { ok: false, error: 'format' }
  const ids = new Set<string>()
  for (const p of profiles) {
    if (!isObj(p) || !str(p.id) || !str(p.name) || !num(p.createdAt)) return { ok: false, error: 'profile' }
    ids.add(p.id as string)
  }
  for (const r of lp) {
    if (!isObj(r) || !str(r.key) || !str(r.lessonId) || !ids.has(r.profileId as string) || r.key !== `${r.profileId}:${r.lessonId}` ||
      typeof r.completed !== 'boolean' || !num(r.quizScore) || !num(r.quizTotal) || !num(r.updatedAt)) return { ok: false, error: 'lesson' }
  }
  for (const r of ps) {
    if (!isObj(r) || !str(r.key) || !str(r.puzzleId) || !ids.has(r.profileId as string) || r.key !== `${r.profileId}:${r.puzzleId}` ||
      typeof r.solved !== 'boolean' || !num(r.mistakes) || !num(r.tries) || !num(r.updatedAt)) return { ok: false, error: 'puzzle' }
  }
  for (const r of cg) {
    if (!isObj(r) || !str(r.id) || !ids.has(r.profileId as string) || !num(r.finishedAt) || !Array.isArray(r.moves) ||
      !['win', 'loss', 'draw', 'resigned'].includes(r.result as string)) return { ok: false, error: 'game' }
  }
  if (raw.tournaments !== undefined) {
    if (!Array.isArray(raw.tournaments)) return { ok: false, error: 'tournament' }
    for (const t of raw.tournaments) {
      if (!isObj(t) || !str(t.id) || !str(t.name) || !['roundrobin', 'swiss'].includes(t.format as string) || !Array.isArray(t.players) || !Array.isArray(t.rounds) || !num(t.totalRounds) || !num(t.createdAt)) return { ok: false, error: 'tournament' }
      const pids = new Set<string>()
      for (const pl of t.players) { if (!isObj(pl) || !str(pl.id) || !str(pl.name)) return { ok: false, error: 'tournament' }; pids.add(pl.id as string) }
      for (const r of t.rounds) {
        if (!Array.isArray(r)) return { ok: false, error: 'tournament' }
        for (const g of r) {
          if (!isObj(g) || !pids.has(g.white as string) || !(g.black === null || pids.has(g.black as string)) || !(g.result === null || ['1-0', '0-1', '1/2-1/2'].includes(g.result as string))) return { ok: false, error: 'tournament' }
        }
      }
    }
  }
  return { ok: true, data: raw as unknown as BackupFile }
}

const ratio = (r: LessonProgress) => r.quizScore / (r.quizTotal || 1)

/** Fusion de deux copies d'une même leçon : meilleur score, « réussi » si l'une des deux l'est. */
export function mergeLesson(a: LessonProgress, b: LessonProgress): LessonProgress {
  const best = ratio(b) > ratio(a) ? b : a
  return { ...best, completed: a.completed || b.completed, attempts: Math.max(a.attempts, b.attempts), updatedAt: Math.max(a.updatedAt, b.updatedAt) }
}
/** Fusion de deux copies d'un même problème (compteurs : max, pour ne pas compter deux fois les mêmes essais). */
export function mergePuzzle(a: PuzzleStat, b: PuzzleStat): PuzzleStat {
  const times = [a.bestTimeMs, b.bestTimeMs].filter((x): x is number => x !== null)
  return {
    ...a,
    solved: a.solved || b.solved,
    mistakes: Math.max(a.mistakes, b.mistakes),
    hintsUsed: Math.max(a.hintsUsed, b.hintsUsed),
    revealed: Math.max(a.revealed, b.revealed),
    tries: Math.max(a.tries, b.tries),
    bestTimeMs: times.length ? Math.min(...times) : null,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  }
}

export interface ImportReport { profilesAdded: number; profilesMerged: number; lessons: number; puzzles: number; games: number; tournaments: number }

/**
 * Importe un fichier validé.
 * 'merge' : ajoute les nouveaux profils, fusionne ceux qui existent déjà (même identifiant) sans rien perdre.
 * 'replace' : remplace toutes les données locales par celles du fichier (sauvegarde complète à restaurer).
 */
export async function importData(data: BackupFile, mode: 'merge' | 'replace'): Promise<ImportReport> {
  const d = await db()
  const rep: ImportReport = { profilesAdded: 0, profilesMerged: 0, lessons: 0, puzzles: 0, games: 0, tournaments: 0 }
  const tx = d.transaction(['profiles', 'lessonProgress', 'puzzleStats', 'computerGames', 'tournaments'], 'readwrite')
  if (mode === 'replace') for (const s of ['profiles', 'lessonProgress', 'puzzleStats', 'computerGames', 'tournaments'] as const) await tx.objectStore(s).clear()
  for (const p of data.profiles) {
    const old = await tx.objectStore('profiles').get(p.id)
    if (old) { rep.profilesMerged++; await tx.objectStore('profiles').put({ ...old, name: p.name }) }
    else { rep.profilesAdded++; await tx.objectStore('profiles').put(p) }
  }
  for (const r of data.lessonProgress) {
    const old = await tx.objectStore('lessonProgress').get(r.key)
    await tx.objectStore('lessonProgress').put(old ? mergeLesson(old, r) : r); rep.lessons++
  }
  for (const r of data.puzzleStats) {
    const old = await tx.objectStore('puzzleStats').get(r.key)
    await tx.objectStore('puzzleStats').put(old ? mergePuzzle(old, r) : r); rep.puzzles++
  }
  for (const g of data.computerGames) { await tx.objectStore('computerGames').put(g); rep.games++ }
  for (const t of data.tournaments ?? []) { await tx.objectStore('tournaments').put(t); rep.tournaments++ }
  await tx.done
  return rep
}

export const backupFileName = (label: string) => `chess-academy-${label.replace(/[^\p{L}\p{N}_-]+/gu, '_')}-${new Date().toISOString().slice(0, 10)}.json`

/** Télécharge un contenu texte comme fichier (aucun serveur). */
export function downloadText(name: string, text: string, mime = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
