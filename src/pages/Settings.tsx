import { LANGS, useSettings } from '../state/settings'
import { useOfflineState } from '../state/offline'
import ProfilePanel from '../components/ProfilePanel'
import BackupPanel from '../components/BackupPanel'
import PinPanel from '../components/PinPanel'

const btn = (active: boolean) =>
  `rounded-xl border px-4 py-2 font-semibold transition ${
    active ? 'border-gold bg-green text-white' : 'border-line bg-surface-2 hover:border-gold'
  }`

export default function Settings() {
  const { t, lang, setLang, theme, setTheme, mode, setMode } = useSettings()
  const offline = useOfflineState()
  const card = 'rounded-2xl border border-line bg-surface p-5'

  return (
    <div className="space-y-5">
      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-gold-soft">{t('settings.language')}</h2>
        <div className="flex flex-wrap gap-2">
          {LANGS.map((l) => (
            <button key={l.id} className={btn(lang === l.id)} onClick={() => setLang(l.id)}>
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-gold-soft">{t('settings.appearance')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className={btn(theme === 'dark')} onClick={() => setTheme('dark')}>
            ☾ {t('theme.dark')}
          </button>
          <button className={btn(theme === 'light')} onClick={() => setTheme('light')}>
            ☀ {t('theme.light')}
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-gold-soft">{t('settings.mode')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className={btn(mode === 'student')} onClick={() => setMode('student')}>
            🧒 {t('mode.student')}
          </button>
          <button className={btn(mode === 'teacher')} onClick={() => setMode('teacher')}>
            🎓 {t('mode.teacher')}
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-gold-soft">🔒 {t('pin.title')}</h2>
        <PinPanel />
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-gold-soft">{t('profile.label')}</h2>
        <ProfilePanel />
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-gold-soft">{t('backup.title')}</h2>
        <BackupPanel />
      </section>

      <section className={card}>
        <h2 className="mb-2 text-lg font-extrabold text-gold-soft">{t('settings.offline')}</h2>
        <p role="status">
          {offline === 'ready' ? '✔ ' + t('dash.offlineReady') : offline === 'checking' ? t('dash.offlineChecking') : '✖ ' + t('dash.offlineNo')}
        </p>
      </section>

      <section className={card}>
        <h2 className="mb-2 text-lg font-extrabold text-gold-soft">{t('settings.about')}</h2>
        <p>{t('appName')} · {t('school')}</p>
        <p className="text-muted">{t('directorate')}</p>
        <p className="text-muted">{t('supervisors')}</p>
        <p className="mt-2 text-sm text-muted">{t('settings.version')} 0.9.0</p>
      </section>
    </div>
  )
}
