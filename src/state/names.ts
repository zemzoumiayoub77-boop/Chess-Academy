import type { TKey } from './settings'

/** Le profil créé au premier lancement s'appelle « Élève » en base : on l'affiche dans la langue choisie. */
export const DEFAULT_PROFILE_NAME = 'Élève'
export const displayName = (name: string, t: (k: TKey) => string) => (name === DEFAULT_PROFILE_NAME ? t('profile.label') : name)
