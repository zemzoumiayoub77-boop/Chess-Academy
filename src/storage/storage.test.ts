import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearAllProgress, createProfile, db, deleteProfile, getAllLessonProgress, getAllPuzzleStats, getComputerGames, listProfiles,
  renameProfile, saveComputerGame, saveLessonProgress, savePuzzleAttempt, setActiveProfileId,
} from './db'
import { exportData, importData, mergeLesson, mergePuzzle, parseBackup } from './backup'
import { classCsv, summarize, type Catalog } from './summary'

const cat: Catalog = { lessonTopic: { bishop: 'pieces', castling: 'rules', 'tac-fork': 'tactics' }, openingIds: ['italian', 'ruy'], puzzleCount: 140 }

async function wipe() {
  const d = await db()
  for (const s of ['profiles', 'lessonProgress', 'puzzleStats', 'computerGames'] as const) await d.clear(s)
}

describe('profils et progression (IndexedDB)', () => {
  beforeEach(wipe)

  it('chaque profil a sa propre progression', async () => {
    const a = (await createProfile('Amina'))!, b = (await createProfile('Yassine'))!
    setActiveProfileId(a.id)
    await saveLessonProgress({ lessonId: 'bishop', completed: true, exercisesSolved: 3, exercisesTotal: 3, quizScore: 3, quizTotal: 3 })
    setActiveProfileId(b.id)
    expect(Object.keys(await getAllLessonProgress())).toEqual([])
    await saveLessonProgress({ lessonId: 'castling', completed: false, exercisesSolved: 1, exercisesTotal: 3, quizScore: 1, quizTotal: 3 })
    expect(Object.keys(await getAllLessonProgress(a.id))).toEqual(['bishop'])
    expect(Object.keys(await getAllLessonProgress(b.id))).toEqual(['castling'])
  })

  it('renommer / supprimer un profil supprime aussi ses données', async () => {
    const a = (await createProfile('Amina'))!
    await savePuzzleAttempt('pz001', { solved: true, mistakes: 1, hintsUsed: 0, revealed: false, timeMs: 5000 }, a.id)
    await saveComputerGame({ level: 3, playerColor: 'w', result: 'win', startFen: 'x', moves: ['e4'] }, a.id)
    await renameProfile(a.id, 'Amina B.')
    expect((await listProfiles()).some((p) => p.name === 'Amina B.')).toBe(true)
    await deleteProfile(a.id)
    expect((await listProfiles()).some((p) => p.id === a.id)).toBe(false)
    expect(await getAllPuzzleStats(a.id)).toEqual({})
    expect(await getComputerGames(a.id)).toEqual([])
  })

  it('premier lancement : un profil est créé automatiquement (aucun compte requis)', async () => {
    const list = await listProfiles()
    expect(list.length).toBeGreaterThanOrEqual(1)
  })

  it('clearAllProgress efface seulement le profil visé', async () => {
    const a = (await createProfile('A'))!, b = (await createProfile('B'))!
    await savePuzzleAttempt('pz001', { solved: true, mistakes: 0, hintsUsed: 0, revealed: false, timeMs: 1 }, a.id)
    await savePuzzleAttempt('pz001', { solved: true, mistakes: 0, hintsUsed: 0, revealed: false, timeMs: 1 }, b.id)
    await clearAllProgress(a.id)
    expect(await getAllPuzzleStats(a.id)).toEqual({})
    expect(Object.keys(await getAllPuzzleStats(b.id))).toEqual(['pz001'])
  })
})

describe('sauvegarde / transfert par fichier', () => {
  beforeEach(wipe)

  it('export → fichier JSON → import dans un autre appareil restitue exactement les données', async () => {
    const a = (await createProfile('Amina'))!
    await saveLessonProgress({ lessonId: 'bishop', completed: true, exercisesSolved: 3, exercisesTotal: 3, quizScore: 2, quizTotal: 2, profileId: a.id })
    await savePuzzleAttempt('pz002', { solved: true, mistakes: 2, hintsUsed: 1, revealed: false, timeMs: 7000 }, a.id)
    await saveComputerGame({ level: 5, playerColor: 'b', result: 'loss', startFen: 'f', moves: ['e4', 'e5'] }, a.id)
    const text = JSON.stringify(await exportData([a.id]))
    await wipe() // « autre appareil » vide
    const parsed = parseBackup(text)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const rep = await importData(parsed.data, 'merge')
    expect(rep).toMatchObject({ profilesAdded: 1, lessons: 1, puzzles: 1, games: 1 })
    expect((await getAllLessonProgress(a.id)).bishop.quizScore).toBe(2)
    expect((await getAllPuzzleStats(a.id)).pz002).toMatchObject({ mistakes: 2, hintsUsed: 1, solved: true })
    expect((await getComputerGames(a.id))[0].moves).toEqual(['e4', 'e5'])
  })

  it('import « fusion » : ne perd rien et ne double pas les compteurs ; « remplacer » écrase', async () => {
    const a = (await createProfile('Amina'))!
    await savePuzzleAttempt('pz001', { solved: false, mistakes: 3, hintsUsed: 2, revealed: false, timeMs: 9000 }, a.id)
    const file = await exportData()
    await savePuzzleAttempt('pz001', { solved: true, mistakes: 0, hintsUsed: 0, revealed: false, timeMs: 4000 }, a.id) // progrès local plus récent
    const p = parseBackup(JSON.stringify(file)); if (!p.ok) throw new Error('parse')
    await importData(p.data, 'merge')
    const s = (await getAllPuzzleStats(a.id)).pz001
    expect(s.solved).toBe(true)          // le progrès local n'est pas perdu
    expect(s.mistakes).toBe(3)           // max, pas 3+3
    expect(s.bestTimeMs).toBe(4000)
    await importData(p.data, 'replace')
    expect((await getAllPuzzleStats(a.id)).pz001.solved).toBe(false) // la sauvegarde remplace tout
  })

  it('fichiers invalides ou falsifiés sont refusés', () => {
    expect(parseBackup('pas du json')).toEqual({ ok: false, error: 'json' })
    expect(parseBackup('{"app":"autre"}')).toEqual({ ok: false, error: 'format' })
    expect(parseBackup('{"app":"chess-academy","version":2}')).toEqual({ ok: false, error: 'version' })
    const base = { app: 'chess-academy', version: 1, exportedAt: 1, profiles: [{ id: 'p', name: 'A', createdAt: 1 }], lessonProgress: [], puzzleStats: [], computerGames: [] }
    expect(parseBackup(JSON.stringify(base)).ok).toBe(true)
    // enregistrement rattaché à un profil inconnu
    const bad = { ...base, puzzleStats: [{ key: 'zz:pz1', profileId: 'zz', puzzleId: 'pz1', solved: true, mistakes: 0, tries: 1, updatedAt: 1 }] }
    expect(parseBackup(JSON.stringify(bad))).toEqual({ ok: false, error: 'puzzle' })
    // clé incohérente
    const bad2 = { ...base, lessonProgress: [{ key: 'p:autre', profileId: 'p', lessonId: 'bishop', completed: true, quizScore: 1, quizTotal: 1, updatedAt: 1 }] }
    expect(parseBackup(JSON.stringify(bad2))).toEqual({ ok: false, error: 'lesson' })
  })

  it('mergeLesson / mergePuzzle', () => {
    const l = (s: number, c: boolean, u: number) => ({ key: 'p:x', profileId: 'p', lessonId: 'x', completed: c, exercisesSolved: 0, exercisesTotal: 0, quizScore: s, quizTotal: 4, attempts: 1, updatedAt: u })
    const m = mergeLesson(l(1, true, 5), l(3, false, 9))
    expect(m).toMatchObject({ quizScore: 3, completed: true, updatedAt: 9 })
    const p = (b: number | null) => ({ key: 'p:z', profileId: 'p', puzzleId: 'z', solved: false, mistakes: 1, hintsUsed: 0, revealed: 0, tries: 1, bestTimeMs: b, updatedAt: 1 })
    expect(mergePuzzle(p(null), p(3000)).bestTimeMs).toBe(3000)
  })
})

describe('synthèse de progression', () => {
  const profile = { id: 'p', name: 'Amina "A"', createdAt: 0 }
  const now = Date.UTC(2026, 10, 28, 12)
  const day = 86_400_000
  const L = (id: string, done: boolean, s: number, t: number, u: number) => ({ key: `p:${id}`, profileId: 'p', lessonId: id, completed: done, exercisesSolved: 0, exercisesTotal: 0, quizScore: s, quizTotal: t, attempts: 1, updatedAt: u })
  it('compte par thème, moyenne des quiz, activité sur 14 jours', () => {
    const s = summarize(profile,
      [L('bishop', true, 2, 2, now), L('castling', false, 1, 4, now - day), L('opening:italian', true, 3, 3, now - 3 * day), L('inconnue', true, 1, 1, now)],
      [{ key: 'p:pz001', profileId: 'p', puzzleId: 'pz001', solved: true, mistakes: 2, hintsUsed: 1, revealed: 0, tries: 2, bestTimeMs: 1, updatedAt: now - 20 * day }],
      [{ id: 'g', profileId: 'p', finishedAt: now, level: 3, playerColor: 'w', result: 'win', startFen: '', moves: [] }], cat, now)
    expect(s.topics.pieces).toEqual({ done: 1, total: 1 })
    expect(s.topics.rules).toEqual({ done: 0, total: 1 })
    expect(s.topics.openings).toEqual({ done: 1, total: 2 })
    expect(s.lessonsDone).toBe(2)        // la leçon inconnue est ignorée
    expect(s.quizPct).toBe(Math.round(((1 + 0.25 + 1) / 3) * 100))
    expect(s.puzzlesSolved).toBe(1); expect(s.puzzleMistakes).toBe(2)
    expect(s.wins).toBe(1)
    expect(s.activity[13]).toBe(3)       // aujourd'hui : bishop + inconnue + partie
    expect(s.activity[12]).toBe(1)       // hier
    expect(s.activity.reduce((a, b) => a + b, 0)).toBe(5) // le problème d'il y a 20 jours est hors fenêtre
  })
  it('CSV : BOM, guillemets échappés, une ligne par élève', () => {
    const s = summarize(profile, [], [], [], cat, now)
    const csv = classCsv([s])
    expect(csv.startsWith('﻿"Nom"')).toBe(true)
    expect(csv).toContain('"Amina ""A"""')
    expect(csv.trim().split('\r\n').length).toBe(2)
  })
})
