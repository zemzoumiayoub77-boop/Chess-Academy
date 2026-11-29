import { Link } from 'react-router-dom'
import { SECTIONS } from '../nav'
import { useOfflineState } from '../state/offline'
import { useSettings, type TKey } from '../state/settings'

const LEVELS: { key: TKey; glyph: string }[] = [
  { key: 'level.1', glyph: '♙' },
  { key: 'level.2', glyph: '♘' },
  { key: 'level.3', glyph: '♕' },
  { key: 'level.4', glyph: '♔' },
]

export default function Dashboard() {
  const { t, mode } = useSettings()
  const offline = useOfflineState()
  const items = SECTIONS.filter((s) => s.id !== 'dashboard' && (s.audience === 'all' || mode === 'teacher'))

  const badge =
    offline === 'ready'
      ? { text: t('dash.offlineReady'), cls: 'bg-green/30 text-green-strong border-green-strong' }
      : offline === 'checking'
        ? { text: t('dash.offlineChecking'), cls: 'bg-gold/10 text-gold-soft border-gold/50' }
        : { text: t('dash.offlineNo'), cls: 'bg-danger/10 text-danger border-danger/50' }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-green/40 via-surface to-surface p-6 sm:p-10">
        <div className="pointer-events-none absolute -end-6 -top-10 select-none text-[12rem] leading-none text-gold/10" aria-hidden>
          ♞
        </div>
        <h2 className="relative text-3xl font-extrabold sm:text-4xl">
          {t(mode === 'teacher' ? 'dash.welcomeTeacher' : 'dash.welcomeStudent')}
        </h2>
        <p className="relative mt-2 max-w-2xl text-muted">{t('dash.subtitle')}</p>
        <span className={`relative mt-5 inline-block rounded-full border px-4 py-1.5 text-sm font-semibold ${badge.cls}`} role="status">
          {badge.text}
        </span>
      </section>

      <section>
        <h3 className="mb-3 text-xl font-extrabold text-gold-soft">{t('dash.path')}</h3>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LEVELS.map((l, i) => (
            <li key={l.key} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-3xl text-gold-soft" aria-hidden>
                {l.glyph}
              </span>
              <span className="font-bold">{t(l.key)}</span>
              <span className="ms-auto text-sm text-muted" aria-hidden>
                {i + 1}/4
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h3 className="mb-3 text-xl font-extrabold text-gold-soft">{t('dash.sections')}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <Link
              key={s.id}
              to={s.path}
              className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-gold hover:bg-surface-2"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-surface-2 text-3xl text-gold-soft group-hover:bg-green" aria-hidden>
                {s.glyph}
              </span>
              <span className="flex-1 font-bold">{t(s.label)}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.implemented ? 'bg-green/30 text-green-strong' : 'bg-gold/10 text-gold-soft'}`}>
                {t(s.implemented ? 'status.ready' : 'status.planned')}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
