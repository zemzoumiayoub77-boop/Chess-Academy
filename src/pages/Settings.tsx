import { LANGS, useSettings } from '../state/settings'
import { useOfflineState } from '../state/offline'
import ProfilePanel from '../components/ProfilePanel'
import BackupPanel from '../components/BackupPanel'
import PinPanel from '../components/PinPanel'
import Icon from '../components/Icon'
import AppearancePanel from '../components/AppearancePanel'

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
        <h2 className="mb-3 text-lg font-extrabold text-title">{t('settings.language')}</h2>
        <div className="flex flex-wrap gap-2">
          {LANGS.map((l) => (
            <button key={l.id} className={btn(lang === l.id)} onClick={() => setLang(l.id)}>
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-title">{t('settings.appearance')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className={btn(theme === 'dark')} onClick={() => setTheme('dark')}>
            <Icon name="moon" className="me-1.5 h-5 w-5 align-[-0.2em]" /> {t('theme.dark')}
          </button>
          <button className={btn(theme === 'light')} onClick={() => setTheme('light')}>
            <Icon name="sun" className="me-1.5 h-5 w-5 align-[-0.2em]" /> {t('theme.light')}
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-title">{t('look.title')}</h2>
        <AppearancePanel />
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-title">{t('settings.mode')}</h2>
        <div className="flex flex-wrap gap-2">
          <button className={btn(mode === 'student')} onClick={() => setMode('student')}>
            <Icon name="student" className="me-1.5 h-5 w-5 align-[-0.2em]" />{t('mode.student')}
          </button>
          <button className={btn(mode === 'teacher')} onClick={() => setMode('teacher')}>
            <Icon name="teacher" className="me-1.5 h-5 w-5 align-[-0.2em]" />{t('mode.teacher')}
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-title">🔒 {t('pin.title')}</h2>
        <PinPanel />
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-title">{t('profile.label')}</h2>
        <ProfilePanel />
      </section>

      <section className={card}>
        <h2 className="mb-3 text-lg font-extrabold text-title">{t('backup.title')}</h2>
        <BackupPanel />
      </section>

      <section className={card}>
        <h2 className="mb-2 text-lg font-extrabold text-title">{t('settings.offline')}</h2>
        <p role="status">
          {offline === 'ready' ? '✔ ' + t('dash.offlineReady') : offline === 'checking' ? t('dash.offlineChecking') : '✖ ' + t('dash.offlineNo')}
        </p>
      </section>

      <section className={card}>
        <h2 className="mb-2 text-lg font-extrabold text-title">{t('settings.about')}</h2>
        <p>{t('appName')} · {t('school')}</p>
        <p className="text-muted">{t('directorate')}</p>
        <p className="mt-2 text-sm text-muted">{t('settings.version')} 1.0.0</p>
      </section>
    </div>
  )
}
