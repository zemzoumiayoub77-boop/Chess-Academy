import { useState } from 'react'
import { useSettings } from '../state/settings'
import { displayName } from '../state/names'
import Icon from './Icon'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:opacity-40'

/** Gestion des élèves de l'appareil : ajouter, renommer, supprimer, choisir le profil actif. */
export default function ProfilePanel() {
  const { t, profiles, profileId, switchProfile, addProfile, renameCurrent, removeProfile } = useSettings()
  const [name, setName] = useState('')
  const [rename, setRename] = useState('')
  const current = profiles.find((p) => p.id === profileId)
  return (
    <div className="space-y-3" data-testid="profile-panel">
      <p className="text-sm text-muted">{t('profile.hint')}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('profile.label')}>
        {profiles.map((p) => (
          <button key={p.id} data-profile={p.id} aria-pressed={p.id === profileId} onClick={() => switchProfile(p.id)}
            className={`${btn} ${p.id === profileId ? 'border-gold! bg-green! text-white' : ''}`}>
            <Icon name="person" className="me-1.5 h-5 w-5 align-[-0.2em]" />{displayName(p.name, t)}
          </button>
        ))}
      </div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { void addProfile(name); setName('') } }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('profile.name')} maxLength={60} aria-label={t('profile.name')}
          className="min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 py-2" data-testid="profile-new-name" />
        <button className={btn} type="submit" data-testid="profile-add">＋ {t('profile.add')}</button>
      </form>
      {current && (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (rename.trim()) { void renameCurrent(rename); setRename('') } }}>
          <input value={rename} onChange={(e) => setRename(e.target.value)} placeholder={displayName(current.name, t)} maxLength={60} aria-label={t('profile.rename')}
            className="min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 py-2" data-testid="profile-rename-input" />
          <button className={btn} type="submit" data-testid="profile-rename">{t('profile.rename')}</button>
          <button className={`${btn} text-danger`} type="button" data-testid="profile-delete"
            onClick={() => { if (window.confirm(t('profile.deleteConfirm'))) void removeProfile(current.id) }}>
            🗑 {t('profile.delete')}
          </button>
        </form>
      )}
    </div>
  )
}
