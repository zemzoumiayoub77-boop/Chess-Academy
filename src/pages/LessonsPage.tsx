import { Link, useLocation } from 'react-router-dom'
import { ALL_LESSONS, FUNDAMENTALS, pick } from '../content/lessons'
import { useLessonProgress } from '../state/progress'
import { useSettings, type TKey } from '../state/settings'

export default function LessonsPage() {
  const { t, lang } = useSettings()
  const { pathname } = useLocation()
  const { progress } = useLessonProgress()

  const map: Record<string, 'pieces' | 'rules' | 'tactics' | 'strategy' | 'middlegame' | 'endgames'> = {
    '/pieces': 'pieces', '/rules': 'rules', '/tactics': 'tactics', '/strategy': 'strategy', '/middlegame': 'middlegame', '/endgames': 'endgames',
  }
  const topic = map[pathname] ?? null
  const lessons = topic ? ALL_LESSONS.filter((l) => l.topic === topic) : FUNDAMENTALS
  const intros: Record<string, TKey> = {
    pieces: 'lessons.piecesIntro', rules: 'lessons.rulesIntro', tactics: 'lessons.tacticsIntro',
    strategy: 'lessons.strategyIntro', middlegame: 'lessons.middlegameIntro', endgames: 'lessons.endgamesIntro',
  }
  const titles: Record<string, TKey> = {
    tactics: 'lessons.tacticsTitle', strategy: 'lessons.strategyTitle', middlegame: 'lessons.middlegameTitle', endgames: 'lessons.endgamesTitle',
  }
  const intro: TKey = (topic && intros[topic]) || 'lessons.learnIntro'
  const heading: TKey = (topic && titles[topic]) || 'lessons.fundamentals'
  const done = lessons.filter((l) => progress[l.id]?.completed).length
  const levels = [...new Set(lessons.map((l) => l.level))].sort()

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-line bg-gradient-to-br from-green/30 via-surface to-surface p-6">
        <h2 className="text-2xl font-extrabold">{t(heading)}</h2>
        <p className="mt-1 text-muted">{t(intro)}</p>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={done}>
            <div className="h-full bg-gold transition-all" style={{ width: `${(done / lessons.length) * 100}%` }} />
          </div>
          <span className="text-sm font-bold" data-testid="done-count">
            {done}/{lessons.length} {t('lessons.completedCount')}
          </span>
        </div>
      </header>

      {levels.map((lv) => (
        <section key={lv}>
          <h3 className="mb-3 text-lg font-extrabold text-gold-soft">{t(`level.${lv}` as TKey)}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lessons
              .filter((l) => l.level === lv)
              .map((l) => {
                const p = progress[l.id]
                return (
                  <Link
                    key={l.id}
                    to={`/lesson/${l.id}`}
                    data-lesson={l.id}
                    className="group flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-gold hover:bg-surface-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-sm font-bold text-gold-soft">{l.order}</span>
                      <span className="flex-1 font-extrabold">{pick(l.title, lang)}</span>
                      {p?.completed && <span className="rounded-full bg-green/40 px-2 py-0.5 text-xs font-bold text-green-strong">✔ {t('lessons.done')}</span>}
                    </div>
                    <p className="text-sm text-muted">{pick(l.summary, lang)}</p>
                    <div className="mt-auto flex items-center justify-between text-xs text-muted">
                      <span>{p ? `${t('lessons.score')} ${p.quizScore}/${p.quizTotal}` : ''}</span>
                      <span className="font-bold text-gold-soft">{p ? t('lessons.review') : t('lessons.start')} ›</span>
                    </div>
                  </Link>
                )
              })}
          </div>
        </section>
      ))}
    </div>
  )
}
