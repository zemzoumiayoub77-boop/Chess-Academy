import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { SECTIONS } from '../nav'
import { displayName } from '../state/names'
import Icon from './Icon'
import { LANGS, useSettings } from '../state/settings'

const pill =
  'h-11 rounded-full border border-line bg-surface-2 px-3.5 text-sm font-semibold text-ink transition hover:border-gold hover:text-gold-soft'
/** Bouton rond qui ne contient qu'une icône. */
const round = `${pill} w-11 shrink-0 px-0!`
const glyph = 'mx-auto h-5 w-5'

export default function Layout() {
  const { t, mode, setMode, theme, setTheme, lang, setLang, profiles, profileId, switchProfile, sound, setAppearance } = useSettings()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const atHome = location.pathname === '/'
  const items = SECTIONS.filter((s) => s.audience === 'all' || mode === 'teacher')
  const current = SECTIONS.find((s) => (s.path === '/' ? location.pathname === '/' : location.pathname.startsWith(s.path)))

  return (
    <div className="flex min-h-full">
      {/* Fond assombri sur mobile quand le menu est ouvert */}
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        className={`print:hidden fixed inset-y-0 start-0 z-40 flex w-72 flex-col border-e border-line bg-surface transition-transform duration-300 lg:static lg:ltr:translate-x-0 lg:rtl:translate-x-0 ${
          open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
        }`}
        aria-label="Navigation"
      >
        <div className="flex items-center gap-3 border-b border-line p-5">
          <img src="./icons/icon-192.png" alt="" width={48} height={48} className="rounded-xl" />
          <div className="leading-tight">
            <div className="text-lg font-extrabold text-title">{t('appName')}</div>
            <div className="text-xs text-muted">{t('school')}</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {items.map((s) => (
              <li key={s.id}>
                <NavLink
                  to={s.path}
                  end={s.path === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold transition ${
                      isActive ? 'bg-green text-white shadow' : 'text-ink hover:bg-surface-2'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon name={s.icon} className={`h-6 w-6 shrink-0 ${isActive ? 'text-[#f3dc8b]' : 'text-title'}`} />
                      <span className="flex-1">{t(s.label)}</span>
                      {!s.implemented && <span className="h-2 w-2 rounded-full bg-gold/60" title={t('status.planned')} />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-line p-4 text-xs leading-relaxed text-muted">
          <div>{t('directorate')}</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur">
          <button
            className={`${round} lg:hidden`}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? t('menu.close') : t('menu.open')}
            aria-expanded={open}
          >
            <Icon name="menu" className={glyph} />
          </button>
          <button
            className={`${pill} ${atHome ? 'hidden' : ''}`}
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            aria-label={t('nav.back')}
            data-testid="back-button"
            disabled={atHome}
          >
            <span className="inline-block rtl:rotate-180" aria-hidden>←</span> {t('nav.back')}
          </button>
          <h1 className="me-auto text-lg font-extrabold">{current ? t(current.label) : t('appName')}</h1>

          <button
            className={`${pill} ${mode === 'teacher' ? 'border-gold! text-gold-soft!' : ''}`}
            onClick={() => setMode(mode === 'teacher' ? 'student' : 'teacher')}
            title={`${t('mode.switchTo')} ${t(mode === 'teacher' ? 'mode.student' : 'mode.teacher')}`}
            data-testid="mode-toggle"
          >
            <Icon name={mode} className="h-5 w-5 text-title sm:me-1.5" />
            <span className="hidden sm:inline">{t(mode === 'teacher' ? 'mode.teacher' : 'mode.student')}</span>
          </button>
          {profiles.length > 0 && (
            <span className="relative">
              <Icon name="person" className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-title" />
              <select
                className={`${pill} max-w-40 truncate ps-9`}
                value={profileId}
                onChange={(e) => switchProfile(e.target.value)}
                aria-label={t('profile.label')}
                data-testid="profile-select"
              >
                {profiles.map((p) => <option key={p.id} value={p.id}>{displayName(p.name, t)}</option>)}
              </select>
            </span>
          )}
          <select
            className={pill}
            value={lang}
            onChange={(e) => setLang(e.target.value as typeof lang)}
            aria-label={t('lang.label')}
            data-testid="lang-select"
          >
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
          <button
            className={`${round} hidden sm:block`}
            onClick={() => setAppearance({ sound: !sound })}
            aria-label={t(sound ? 'sound.mute' : 'sound.unmute')}
            title={t(sound ? 'sound.mute' : 'sound.unmute')}
            data-testid="sound-toggle"
          >
            <Icon name={sound ? 'sound' : 'mute'} className={glyph} />
          </button>
          <button
            className={round}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={t(theme === 'dark' ? 'theme.light' : 'theme.dark')}
            title={t(theme === 'dark' ? 'theme.light' : 'theme.dark')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} className={glyph} />
          </button>
        </header>

        <main className="rise mx-auto w-full max-w-[84rem] flex-1 p-4 sm:p-6 lg:p-8" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
