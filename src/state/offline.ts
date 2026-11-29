import { useEffect, useState } from 'react'

export type OfflineState = 'checking' | 'ready' | 'no'

/**
 * Indique si un Service Worker contrôle la page, c'est-à-dire si les ressources
 * sont en cache et si l'application peut redémarrer sans Internet.
 */
export function useOfflineState(): OfflineState {
  const [state, setState] = useState<OfflineState>('checking')

  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      setState('no')
      return
    }
    let cancelled = false
    const update = () => {
      if (!cancelled) setState(navigator.serviceWorker.controller ? 'ready' : 'checking')
    }
    update()
    navigator.serviceWorker.ready.then(() => {
      if (!cancelled) setState('ready')
    })
    navigator.serviceWorker.addEventListener('controllerchange', update)
    const timer = window.setTimeout(() => {
      if (!cancelled && !navigator.serviceWorker.controller) setState('no')
    }, 8000)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      navigator.serviceWorker.removeEventListener('controllerchange', update)
    }
  }, [])

  return state
}
