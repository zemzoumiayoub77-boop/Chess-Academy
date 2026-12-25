import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import ar from '../i18n/ar'
import { activeProfileId, createProfile, deleteProfile, listProfiles, renameProfile, setActiveProfileId, type Profile } from '../storage/db'
import fr from '../i18n/fr'
import en from '../i18n/en'
import PinDialog from '../components/PinDialog'
import { hasPin } from '../teacher/pin'
import { DEFAULT_APPEARANCE, readAppearance, type Appearance } from '../board/appearance'
import { setSoundEnabled } from '../board/sound'

export type Lang = 'ar' | 'fr' | 'en'
export type Theme = 'dark' | 'light'
export type Mode = 'student' | 'teacher'
export type TKey = keyof typeof ar

const dictionaries: Record<Lang, Record<TKey, string>> = { ar, fr, en }
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'ar', label: 'العربية' },
  { id: 'fr', label: 'Français' },
  { id: 'en', label: 'English' },
]

interface Settings extends Appearance {
  /** Thème d'échiquier, jeu de pièces, sons, animations (réglages de l'appareil). */
  setAppearance: (patch: Partial<Appearance>) => void
  lang: Lang
  theme: Theme
  mode: Mode
  dir: 'rtl' | 'ltr'
  setLang: (l: Lang) => void
  setTheme: (t: Theme) => void
  setMode: (m: Mode) => void
  /** Un code enseignant est-il défini ? */
  pinSet: boolean
  refreshPin: () => void
  t: (key: TKey) => string
  /** Profil de l'élève actif (progression séparée par profil). */
  profileId: string
  profiles: Profile[]
  switchProfile: (id: string) => void
  addProfile: (name: string) => Promise<void>
  renameCurrent: (name: string) => Promise<void>
  removeProfile: (id: string) => Promise<void>
  reloadProfiles: () => Promise<void>
}

const KEY = 'chess-academy.settings.v1'

function load(): { lang: Lang; theme: Theme; mode: Mode } & Appearance {
  const fallback = { lang: 'ar' as Lang, theme: 'dark' as Theme, mode: 'student' as Mode, ...DEFAULT_APPEARANCE }
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    const p = JSON.parse(raw)
    return {
      ...readAppearance(p),
      lang: ['ar', 'fr', 'en'].includes(p.lang) ? p.lang : fallback.lang,
      theme: p.theme === 'light' ? 'light' : 'dark',
      // avec un code enseignant, le mode enseignant n'est jamais conservé d'une session à l'autre
      mode: p.mode === 'teacher' && !hasPin(localStorage) ? 'teacher' : 'student',
    }
  } catch {
    return fallback
  }
}

const Ctx = createContext<Settings | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(load)
  const [pinSet, setPinSet] = useState(() => { try { return hasPin(localStorage) } catch { return false } })
  const [asking, setAsking] = useState(false)
  const dir = state.lang === 'ar' ? 'rtl' : 'ltr'
  const [profileId, setProfileId] = useState(activeProfileId)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const reloadProfiles = useCallback(async () => setProfiles(await listProfiles()), [])
  useEffect(() => {
    // Lecture asynchrone d'IndexedDB : synchronisation avec un système externe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reloadProfiles()
  }, [reloadProfiles])

  // Avant l'affichage : langue, sens, thème et couleurs de l'échiquier sont justes dès la première image.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = state.lang
    root.dir = dir
    root.dataset.theme = state.theme
    root.dataset.board = state.boardTheme
    setSoundEnabled(state.sound)
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', state.theme === 'dark' ? '#14211b' : '#f4f1e8')
    try {
      localStorage.setItem(KEY, JSON.stringify(pinSet ? { ...state, mode: 'student' } : state))
    } catch {
      /* stockage indisponible : les réglages ne seront pas conservés */
    }
  }, [state, dir, pinSet])

  const value = useMemo<Settings>(
    () => ({
      ...state,
      dir,
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      setAppearance: (patch) => setState((s) => ({ ...s, ...patch })),
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setMode: (mode) => {
        if (mode === 'teacher' && pinSet && state.mode !== 'teacher') { setAsking(true); return }
        setState((s) => ({ ...s, mode }))
      },
      pinSet,
      refreshPin: () => { try { setPinSet(hasPin(localStorage)) } catch { setPinSet(false) } },
      t: (key) => dictionaries[state.lang][key] ?? key,
      profileId,
      profiles,
      reloadProfiles,
      switchProfile: (id) => { setActiveProfileId(id); setProfileId(id) },
      addProfile: async (name) => {
        const p = await createProfile(name)
        if (p) { setActiveProfileId(p.id); setProfileId(p.id) }
        await reloadProfiles()
      },
      renameCurrent: async (name) => { await renameProfile(profileId, name); await reloadProfiles() },
      removeProfile: async (id) => {
        await deleteProfile(id)
        const rest = (await listProfiles()).filter((p) => p.id !== id)
        if (id === profileId) {
          if (rest.length) { setActiveProfileId(rest[0].id); setProfileId(rest[0].id) }
          else { const n = await createProfile('Élève'); if (n) { setActiveProfileId(n.id); setProfileId(n.id) } }
        }
        await reloadProfiles()
      },
    }),
    [state, dir, profileId, profiles, reloadProfiles, pinSet],
  )

  return (
    <Ctx.Provider value={value}>
      {children}
      {asking && (
        <PinDialog
          t={value.t}
          onCancel={() => setAsking(false)}
          onSuccess={() => { setAsking(false); setState((s) => ({ ...s, mode: 'teacher' })) }}
          onRecovered={() => { setPinSet(false); setAsking(false); setState((s) => ({ ...s, mode: 'teacher' })) }}
        />
      )}
    </Ctx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings(): Settings {
  const v = useContext(Ctx)
  if (!v) throw new Error('useSettings doit être utilisé dans SettingsProvider')
  return v
}
