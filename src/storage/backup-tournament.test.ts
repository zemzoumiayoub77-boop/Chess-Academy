import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { exportData, importData, parseBackup } from './backup'
import { listTournaments, saveTournament } from './db'
import { createTournament, type Tournament } from '../tournament/engine'

describe('sauvegarde des tournois', () => {
  it('export complet → import remplaçant restitue le tournoi ; export par élève sans tournois', async () => {
    const t = createTournament('T', 'swiss', ['A', 'B', 'C', 'D'], 2) as Tournament
    await saveTournament(t)
    const full = await exportData()
    expect(full.tournaments?.length).toBe(1)
    expect((await exportData(['x'])).tournaments).toBeUndefined()
    const parsed = parseBackup(JSON.stringify(full))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) { const rep = await importData(parsed.data, 'replace'); expect(rep.tournaments).toBe(1) }
    expect((await listTournaments()).map((x) => x.name)).toEqual(['T'])
  })
  it('refuse un tournoi mal formé, accepte un ancien fichier sans tournois', () => {
    const base = { app: 'chess-academy', version: 1, exportedAt: 0, profiles: [], lessonProgress: [], puzzleStats: [], computerGames: [] }
    expect(parseBackup(JSON.stringify(base)).ok).toBe(true)
    expect(parseBackup(JSON.stringify({ ...base, tournaments: [{ id: 'x' }] })).ok).toBe(false)
    const t = createTournament('T', 'roundrobin', ['A', 'B']) as Tournament
    t.rounds[0][0].white = 'inconnu'
    expect(parseBackup(JSON.stringify({ ...base, tournaments: [t] })).ok).toBe(false)
  })
})
