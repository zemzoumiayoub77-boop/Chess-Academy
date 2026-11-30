import { useState } from 'react'
import { useSettings } from '../state/settings'
import { isValidPin, removePin, setPin, verify } from '../teacher/pin'

const field = 'w-full max-w-xs rounded-xl border border-line bg-surface-2 px-3 py-2 tracking-widest'
const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:opacity-40'

export default function PinPanel() {
  const { t, mode, pinSet, refreshPin, setMode } = useSettings()
  const [cur, setCur] = useState(''), [a, setA] = useState(''), [b, setB] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [recovery, setRecovery] = useState('')
  const check = (): boolean => {
    const r = verify(localStorage, cur, Date.now())
    if (r.ok) return true
    setMsg({ ok: false, text: r.reason === 'locked' ? `${t('pin.locked')} ${Math.ceil((r.retryInMs ?? 0) / 1000)}` : `${t('pin.wrong')} ${r.triesLeft}` })
    return false
  }
  const reset = () => { setCur(''); setA(''); setB('') }

  if (mode !== 'teacher') return <p className="text-muted" data-testid="pin-need-teacher">{t('pin.needTeacher')}</p>

  const save = () => {
    setRecovery('')
    if (pinSet && !check()) return
    if (!isValidPin(a)) { setMsg({ ok: false, text: t('pin.invalid') }); return }
    if (a !== b) { setMsg({ ok: false, text: t('pin.mismatch') }); return }
    const r = setPin(localStorage, a)
    if (!r.ok) return
    setRecovery(r.recovery); reset(); refreshPin(); setMsg({ ok: true, text: t('pin.saved') })
  }
  const remove = () => {
    if (!check()) return
    removePin(localStorage); reset(); setRecovery(''); refreshPin(); setMsg({ ok: true, text: t('pin.removed') })
  }

  return (
    <div className="space-y-3" data-testid="pin-panel">
      <p className="text-muted">{t(pinSet ? 'pin.status.on' : 'pin.status.off')}</p>
      {pinSet && <input className={field} type="password" inputMode="numeric" placeholder={t('pin.current')} value={cur} maxLength={8} onChange={(e) => setCur(e.target.value.replace(/\D/g, ''))} data-testid="pin-cur" dir="ltr" />}
      <input className={field} type="password" inputMode="numeric" placeholder={t('pin.new')} value={a} maxLength={8} onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} data-testid="pin-new" dir="ltr" />
      <input className={field} type="password" inputMode="numeric" placeholder={t('pin.confirm')} value={b} maxLength={8} onChange={(e) => setB(e.target.value.replace(/\D/g, ''))} data-testid="pin-confirm" dir="ltr" />
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={save} data-testid="pin-save">{t(pinSet ? 'pin.change' : 'pin.set')}</button>
        {pinSet && <button className={btn} onClick={remove} data-testid="pin-remove">{t('pin.remove')}</button>}
        {pinSet && <button className={btn} onClick={() => setMode('student')} data-testid="pin-lock">{t('pin.lock')}</button>}
      </div>
      {msg && <p className={msg.ok ? 'text-green-strong' : 'text-danger'} role="status" data-testid="pin-feedback">{msg.text}</p>}
      {recovery && (
        <div className="rounded-xl border border-gold bg-surface-2 p-3" data-testid="pin-recovery-shown">
          <p className="mb-1 text-sm">{t('pin.recoveryNote')}</p>
          <p className="font-mono text-xl font-bold tracking-widest" dir="ltr">{recovery}</p>
        </div>
      )}
      <p className="text-sm text-muted">{t('pin.limits')}</p>
    </div>
  )
}
