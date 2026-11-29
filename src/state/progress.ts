import { useCallback, useEffect, useState } from 'react'
import { getAllLessonProgress, type LessonProgress } from '../storage/db'
import { useSettings } from './settings'

export function useLessonProgress() {
  const { profileId } = useSettings()
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({})
  const [loaded, setLoaded] = useState(false)
  const reload = useCallback(async () => {
    setProgress(await getAllLessonProgress(profileId))
    setLoaded(true)
  }, [profileId])
  useEffect(() => {
    // Lecture asynchrone d'IndexedDB : synchronisation avec un système externe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])
  return { progress, loaded, reload }
}
