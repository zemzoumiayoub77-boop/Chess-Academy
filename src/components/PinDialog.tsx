import { useEffect, useRef, useState } from 'react'
import { resetWithRecovery, verify } from '../teacher/pin'
import type { TKey } from '../state/settings'

/** Fenêtre de saisie du code enseignant (pavé numérique sur téléphone). */
export default function PinDialog({ t, onSuccess, onCancel, onRecovered }: { t: (k: TKey) => string; onSuccess: () => void; onCancel: () => void; onRecovered: () => void }) {
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState('')
  const [rec, setRec] = useState(false)
  const [code, setCode] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [rec])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onCancel(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onCancel])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rec) {
      if (resetWithRecovery(localStorage, code)) onRecovered(); else { setMsg(t('pin.recoveryBad')); setCode('') }
      return
    }
    const r = verify(localStorage, pin, Date.now())
    if (r.ok) { onSuccess(); return }
    setPin('')
    setMsg(r.reason === 'locked' ? `${t('pin.locked')} ${Math.ceil((r.retryInMs ?? 0) / 1000)}` : `${t('pin.wrong')} ${r.triesLeft}`)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={t('pin.title')} data-testid="pin-dialog">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-2xl">
        <h2 className="text-xl font-extrabold text-gold-soft">🔒 {t(rec ? 'pin.recoveryLabel' : 'pin.enter')}</h2>
        {rec ? (
          <input ref={ref} className="w-full rounded-xl border border-line bg-surface-2 px-3 py-3 text-center font-mono text-lg tracking-widest uppercase" value={code} maxLength={12} autoComplete="off" onChange={(e) => setCode(e.target.value)} data-testid="pin-recovery" dir="ltr" />
        ) : (
          <input ref={ref} className="w-full rounded-xl border border-line bg-surface-2 px-3 py-3 text-center text-2xl tracking-[0.5em]" type="password" inputMode="numeric" pattern="[0-9]*" maxLength={8} autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} data-testid="pin-input" dir="ltr" />
        )}
        {msg && <p className="text-danger" role="alert" data-testid="pin-msg">{msg}</p>}
        <div className="flex gap-2">
          <button type="submit" className="flex-1 rounded-xl bg-green px-4 py-2.5 font-bold text-white" data-testid="pin-submit">{t('pin.unlock')}</button>
          <button type="button" className="rounded-xl border border-line bg-surface-2 px-4 py-2.5 font-semibold" onClick={onCancel}>{t('pin.cancel')}</button>
        </div>
        <button type="button" className="text-sm text-gold-soft underline" onClick={() => { setRec(!rec); setMsg('') }} data-testid="pin-forgot">{rec ? t('pin.enter') : t('pin.forgot')}</button>
      </form>
    </div>
  )
}
