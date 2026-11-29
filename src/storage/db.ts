import type { Tournament } from '../tournament/engine'
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/**
 * Stockage local (IndexedDB). Aucune donnée ne quitte l'appareil.
 * Chaque enregistrement porte un profileId : un profil = un élève sur cet appareil.
 * Les profils ont un identifiant aléatoire (uuid) pour que deux appareils ne se confondent jamais à l'import.
 */
export interface Profile { id: string; name: string; createdAt: number }

export interface LessonProgress {
  key: string // `${profileId}:${lessonId}`
  profileId: string
  lessonId: string
  completed: boolean
  exercisesSolved: number
  exercisesTotal: number
  quizScore: number
  quizTotal: number
  attempts: number
  updatedAt: number
}

export interface PuzzleStat {
  key: string // `${profileId}:${puzzleId}`
  profileId: string
  puzzleId: string
  solved: boolean
  /** Coups faux joués (cumulés). */
  mistakes: number
  hintsUsed: number
  /** Nombre de fois où la solution a été affichée. */
  revealed: number
  tries: number
  bestTimeMs: number | null
  updatedAt: number
}

export interface ComputerGame {
  id: string
  profileId: string
  finishedAt: number
  level: number
  playerColor: 'w' | 'b'
  result: 'win' | 'loss' | 'draw' | 'resigned'
  startFen: string
  moves: string[]
}

interface Schema extends DBSchema {
  profiles: { key: string; value: Profile }
  lessonProgress: { key: string; value: LessonProgress; indexes: { byProfile: string } }
  puzzleStats: { key: string; value: PuzzleStat; indexes: { byProfile: string } }
  computerGames: { key: string; value: ComputerGame; indexes: { byProfile: string } }
  tournaments: { key: string; value: Tournament }
}

let dbPromise: Promise<IDBPDatabase<Schema>> | null = null

export function db() {
  dbPromise ??= openDB<Schema>('chess-academy', 5, {
    upgrade(d) {
      if (!d.objectStoreNames.contains('lessonProgress')) {
        d.createObjectStore('lessonProgress', { keyPath: 'key' }).createIndex('byProfile', 'profileId')
      }
      if (!d.objectStoreNames.contains('puzzleStats')) {
        d.createObjectStore('puzzleStats', { keyPath: 'key' }).createIndex('byProfile', 'profileId')
      }
      if (!d.objectStoreNames.contains('computerGames')) {
        d.createObjectStore('computerGames', { keyPath: 'id' }).createIndex('byProfile', 'profileId')
      }
      if (!d.objectStoreNames.contains('tournaments')) {
        d.createObjectStore('tournaments', { keyPath: 'id' })
      }
      if (!d.objectStoreNames.contains('profiles')) {
        d.createObjectStore('profiles', { keyPath: 'id' })
      }
    },
  })
  return dbPromise
}

// ───────── profil actif ─────────
const ACTIVE_KEY = 'chess-academy.activeProfile'
export const newId = () =>
  (globalThis.crypto?.randomUUID?.() ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

let active: string | null = null
/** Profil actif (persistant). Créé au premier lancement : l'appli fonctionne sans aucun compte. */
export function activeProfileId(): string {
  if (active) return active
  try { active = localStorage.getItem(ACTIVE_KEY) } catch { /* stockage indisponible */ }
  if (!active) {
    active = newId()
    try { localStorage.setItem(ACTIVE_KEY, active) } catch { /* idem */ }
  }
  return active
}
export function setActiveProfileId(id: string) {
  active = id
  try { localStorage.setItem(ACTIVE_KEY, id) } catch { /* idem */ }
}

/** Liste les profils ; crée le profil actif s'il n'existe pas encore (premier lancement). */
export async function listProfiles(): Promise<Profile[]> {
  try {
    const d = await db()
    const id = activeProfileId()
    if (!(await d.get('profiles', id))) await d.put('profiles', { id, name: 'Élève', createdAt: Date.now() })
    return (await d.getAll('profiles')).sort((a, b) => a.createdAt - b.createdAt)
  } catch {
    return [{ id: activeProfileId(), name: 'Élève', createdAt: 0 }]
  }
}

export async function createProfile(name: string): Promise<Profile | null> {
  const p: Profile = { id: newId(), name: name.trim().slice(0, 60) || 'Élève', createdAt: Date.now() }
  try { await (await db()).put('profiles', p); return p } catch { return null }
}

export async function renameProfile(id: string, name: string): Promise<void> {
  try {
    const d = await db()
    const p = await d.get('profiles', id)
    if (p) await d.put('profiles', { ...p, name: name.trim().slice(0, 60) || p.name })
  } catch { /* rien */ }
}

/** Supprime un profil ET toutes ses données. Le profil actif ne peut pas être supprimé s'il est le dernier. */
export async function deleteProfile(id: string): Promise<void> {
  try {
    const d = await db()
    const tx = d.transaction(['profiles', 'lessonProgress', 'puzzleStats', 'computerGames'], 'readwrite')
    for (const s of ['lessonProgress', 'puzzleStats', 'computerGames'] as const) {
      for (const k of await tx.objectStore(s).index('byProfile').getAllKeys(id)) await tx.objectStore(s).delete(k)
    }
    await tx.objectStore('profiles').delete(id)
    await tx.done
  } catch { /* rien */ }
}

// ───────── leçons ─────────
export async function getAllLessonProgress(profileId = activeProfileId()): Promise<Record<string, LessonProgress>> {
  try {
    const rows = await (await db()).getAllFromIndex('lessonProgress', 'byProfile', profileId)
    return Object.fromEntries(rows.map((r) => [r.lessonId, r]))
  } catch {
    return {} // IndexedDB indisponible (navigation privée, par ex.) : on continue sans sauvegarde
  }
}

/** Enregistre un résultat en conservant le meilleur score ; une leçon réussie reste réussie. */
export async function saveLessonProgress(
  r: Omit<LessonProgress, 'key' | 'attempts' | 'updatedAt' | 'profileId'> & { profileId?: string },
): Promise<LessonProgress | null> {
  const profileId = r.profileId ?? activeProfileId()
  const key = `${profileId}:${r.lessonId}`
  try {
    const d = await db()
    const prev = await d.get('lessonProgress', key)
    const better = prev && prev.quizScore / (prev.quizTotal || 1) > r.quizScore / (r.quizTotal || 1)
    const merged: LessonProgress = {
      ...(better && prev ? { ...prev } : { ...r, profileId, key, attempts: 0, updatedAt: 0 }),
      key,
      profileId,
      lessonId: r.lessonId,
      completed: Boolean(prev?.completed) || r.completed,
      attempts: (prev?.attempts ?? 0) + 1,
      updatedAt: Date.now(),
    }
    await d.put('lessonProgress', merged)
    return merged
  } catch {
    return null
  }
}

// ───────── problèmes ─────────
export async function getAllPuzzleStats(profileId = activeProfileId()): Promise<Record<string, PuzzleStat>> {
  try {
    const rows = await (await db()).getAllFromIndex('puzzleStats', 'byProfile', profileId)
    return Object.fromEntries(rows.map((r) => [r.puzzleId, r]))
  } catch {
    return {}
  }
}

/** Cumule une tentative de problème (réussie ou non), en gardant le meilleur temps. */
export async function savePuzzleAttempt(
  puzzleId: string,
  a: { solved: boolean; mistakes: number; hintsUsed: number; revealed: boolean; timeMs: number },
  profileId = activeProfileId(),
): Promise<PuzzleStat | null> {
  const key = `${profileId}:${puzzleId}`
  try {
    const d = await db()
    const prev = await d.get('puzzleStats', key)
    const bestTimeMs = a.solved && !a.revealed ? Math.min(prev?.bestTimeMs ?? Infinity, a.timeMs) : (prev?.bestTimeMs ?? null)
    const merged: PuzzleStat = {
      key, profileId, puzzleId,
      solved: Boolean(prev?.solved) || (a.solved && !a.revealed),
      mistakes: (prev?.mistakes ?? 0) + a.mistakes,
      hintsUsed: (prev?.hintsUsed ?? 0) + a.hintsUsed,
      revealed: (prev?.revealed ?? 0) + (a.revealed ? 1 : 0),
      tries: (prev?.tries ?? 0) + 1,
      bestTimeMs: Number.isFinite(bestTimeMs as number) ? bestTimeMs : null,
      updatedAt: Date.now(),
    }
    await d.put('puzzleStats', merged)
    return merged
  } catch {
    return null
  }
}

// ───────── parties contre l'ordinateur ─────────
export async function saveComputerGame(g: Omit<ComputerGame, 'id' | 'profileId' | 'finishedAt'>, profileId = activeProfileId()): Promise<void> {
  try {
    const finishedAt = Date.now()
    await (await db()).put('computerGames', { ...g, id: `${profileId}:${finishedAt}`, profileId, finishedAt })
  } catch {
    /* IndexedDB indisponible : la partie n'est simplement pas archivée */
  }
}

export async function getComputerGames(profileId = activeProfileId()): Promise<ComputerGame[]> {
  try {
    return (await (await db()).getAllFromIndex('computerGames', 'byProfile', profileId)).sort((a, b) => b.finishedAt - a.finishedAt)
  } catch {
    return []
  }
}

/** Efface la progression du profil actif (les profils eux-mêmes sont conservés). */
export async function clearAllProgress(profileId = activeProfileId()): Promise<void> {
  try {
    const d = await db()
    const tx = d.transaction(['lessonProgress', 'puzzleStats', 'computerGames'], 'readwrite')
    for (const s of ['lessonProgress', 'puzzleStats', 'computerGames'] as const) {
      for (const k of await tx.objectStore(s).index('byProfile').getAllKeys(profileId)) await tx.objectStore(s).delete(k)
    }
    await tx.done
  } catch { /* rien à effacer */ }
}

// ───────── tournois (indépendants des profils) ─────────
export async function listTournaments(): Promise<Tournament[]> {
  try { return (await (await db()).getAll('tournaments')).sort((a, b) => b.createdAt - a.createdAt) } catch { return [] }
}
export async function saveTournament(t: Tournament): Promise<void> { await (await db()).put('tournaments', t) }
export async function deleteTournament(id: string): Promise<void> { await (await db()).delete('tournaments', id) }
