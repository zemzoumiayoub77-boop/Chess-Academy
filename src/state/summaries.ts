import { useCallback, useEffect, useState } from 'react'
import { CATALOG } from '../content/catalog'
import { getAllLessonProgress, getAllPuzzleStats, getComputerGames, type Profile } from '../storage/db'
import { summarize, type Summary } from '../storage/summary'
import { useSettings } from './settings'

/** Synthèse de progression de chaque profil de l'appareil (recalculée à la demande). */
export function useSummaries(only?: Profile[]) {
  const { profiles } = useSettings()
  const list = only ?? profiles
  const [rows, setRows] = useState<Summary[]>([])
  const [loaded, setLoaded] = useState(false)
  const key = list.map((p) => p.id + p.name).join('|')
  const reload = useCallback(async () => {
    const out: Summary[] = []
    for (const p of list) {
      const [l, pz, g] = await Promise.all([getAllLessonProgress(p.id), getAllPuzzleStats(p.id), getComputerGames(p.id)])
      out.push(summarize(p, Object.values(l), Object.values(pz), g, CATALOG, Date.now()))
    }
    setRows(out); setLoaded(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => {
    // Lecture asynchrone d'IndexedDB : synchronisation avec un système externe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])
  return { rows, loaded, reload }
}
