import { useRef, useState } from 'react'
import { backupFileName, downloadText, exportData, importData, parseBackup } from '../storage/backup'
import { useSettings } from '../state/settings'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:opacity-40'

/** Export / import par fichier. Aucune synchronisation automatique : le transfert est toujours manuel. */
export default function BackupPanel({ onChanged }: { onChanged?: () => void }) {
  const { t, profiles, profileId, reloadProfiles } = useSettings()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const modeRef = useRef<'merge' | 'replace'>('merge')
  const current = profiles.find((p) => p.id === profileId)

  const exportMine = async () => downloadText(backupFileName(current?.name ?? 'eleve'), JSON.stringify(await exportData([profileId])))
  const exportAll = async () => downloadText(backupFileName('tout'), JSON.stringify(await exportData()))
  const pick = (mode: 'merge' | 'replace') => {
    if (mode === 'replace' && !window.confirm(t('backup.replaceConfirm'))) return
    modeRef.current = mode
    fileRef.current?.click()
  }
  const onFile = async (f: File | undefined) => {
    if (!f) return
    const parsed = parseBackup(await f.text())
    if (!parsed.ok) { setMsg({ ok: false, text: t('backup.error') }); return }
    const r = await importData(parsed.data, modeRef.current)
    await reloadProfiles(); onChanged?.()
    setMsg({ ok: true, text: `${t('backup.done')} — ${r.profilesAdded + r.profilesMerged} ${t('profile.label')}, ${r.lessons} ${t('progress.lessons')}, ${r.puzzles} ${t('progress.puzzles')}, ${r.games} ${t('progress.games')}` })
    if (fileRef.current) fileRef.current.value = ''
  }
  return (
    <div className="space-y-3" data-testid="backup-panel">
      <p className="text-sm text-muted">{t('backup.hint')}</p>
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={exportMine} data-testid="backup-export-mine">⬇ {t('backup.exportMine')}</button>
        <button className={btn} onClick={exportAll} data-testid="backup-export-all">⬇ {t('backup.exportAll')}</button>
        <button className={btn} onClick={() => pick('merge')} data-testid="backup-import-merge">⬆ {t('backup.importMerge')}</button>
        <button className={btn} onClick={() => pick('replace')} data-testid="backup-import-replace">⟲ {t('backup.importReplace')}</button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" data-testid="backup-file" onChange={(e) => void onFile(e.target.files?.[0])} />
      {msg && <p role="status" data-testid="backup-msg" className={`rounded-lg px-3 py-2 text-sm font-semibold ${msg.ok ? 'bg-green/20' : 'bg-danger/15 text-danger'}`}>{msg.text}</p>}
    </div>
  )
}
