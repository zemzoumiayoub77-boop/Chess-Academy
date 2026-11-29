import { useMemo } from 'react'
import { clearAllProgress } from '../storage/db'
import { TOPIC_ORDER, type Summary, type TopicKey } from '../storage/summary'
import { useSettings, type TKey } from '../state/settings'
import { useSummaries } from '../state/summaries'

const TOPIC_LABEL: Record<TopicKey, TKey> = {
  pieces: 'nav.pieces', rules: 'nav.rules', openings: 'nav.openings', tactics: 'nav.tactics',
  strategy: 'nav.strategy', middlegame: 'nav.middlegame', endgames: 'nav.endgames',
}

export const fmtDate = (ts: number | null, lang: string) =>
  ts ? new Date(ts).toLocaleString(lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : null

function Bar({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{label}</span><span data-testid="topic-count">{value}/{total}</span></div>
      <div className="h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-label={label}>
        <div className="h-full bg-gold transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Vue détaillée de la progression d'un élève (utilisée par la page élève et par l'espace enseignant). */
export function ProgressView({ s }: { s: Summary }) {
  const { t, lang } = useSettings()
  const max = Math.max(1, ...s.activity)
  const card = 'rounded-2xl border border-line bg-surface p-5'
  const days = useMemo(() => {
    const out: string[] = []
    const base = Date.now()
    for (let i = 13; i >= 0; i--) out.push(new Date(base - i * 86_400_000).toLocaleDateString(lang === 'ar' ? 'ar-MA' : lang, { day: 'numeric', month: 'short' }))
    return out
  }, [lang])
  return (
    <div className="space-y-4" data-testid="progress-view">
      <section className={card}>
        <h3 className="mb-3 text-lg font-extrabold text-gold-soft">{t('progress.lessons')} — {s.lessonsDone}/{s.lessonsTotal}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {TOPIC_ORDER.map((k) => <Bar key={k} label={t(TOPIC_LABEL[k])} value={s.topics[k].done} total={s.topics[k].total} />)}
        </div>
        <p className="mt-3 text-sm text-muted" data-testid="quiz-avg">{t('progress.quiz')}: {s.quizPct === null ? '—' : `${s.quizPct}%`}</p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className={card}>
          <h3 className="mb-3 text-lg font-extrabold text-gold-soft">{t('progress.puzzles')}</h3>
          <Bar label={t('puzzles.solved')} value={s.puzzlesSolved} total={s.puzzlesTotal} />
          <p className="mt-2 text-sm text-muted">{s.puzzleMistakes} {t('progress.mistakes')} · {s.puzzleHints} {t('progress.hints')}</p>
        </section>
        <section className={card}>
          <h3 className="mb-3 text-lg font-extrabold text-gold-soft">{t('progress.games')}</h3>
          <p className="text-2xl font-extrabold" data-testid="games-count">{s.games}</p>
          <p className="text-sm text-muted">{s.wins} {t('progress.wins')}</p>
        </section>
      </div>
      <section className={card}>
        <h3 className="mb-3 text-lg font-extrabold text-gold-soft">{t('progress.activity')}</h3>
        <div className="flex h-28 items-end gap-1" role="img" aria-label={t('progress.activity')} dir="ltr">
          {s.activity.map((n, i) => (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${days[i]} : ${n}`}>
              <div className="w-full rounded-t bg-green" style={{ height: `${(n / max) * 100}%`, minHeight: n ? 4 : 1, opacity: n ? 1 : 0.25 }} />
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted" data-testid="last-activity">
          {t('progress.last')}: {fmtDate(s.lastActivity, lang) ?? t('progress.never')}
        </p>
      </section>
    </div>
  )
}

export default function ProgressPage() {
  const { t, profileId, profiles } = useSettings()
  const current = useMemo(() => profiles.filter((p) => p.id === profileId), [profiles, profileId])
  const { rows, loaded, reload } = useSummaries(current)
  const s = rows[0]
  return (
    <div className="space-y-5">
      <header className="rounded-3xl border border-line bg-gradient-to-br from-green/30 via-surface to-surface p-6">
        <h2 className="text-2xl font-extrabold">{t('progress.title')}{s ? ` — ${s.profile.name}` : ''}</h2>
        <p className="mt-1 text-sm text-muted">{t('lesson.saved')}</p>
      </header>
      {loaded && s && <ProgressView s={s} />}
      {s && (
        <button className="rounded-xl border border-line bg-surface-2 px-4 py-2 text-sm font-semibold text-danger hover:border-danger" data-testid="progress-reset"
          onClick={async () => { if (window.confirm(t('progress.resetConfirm'))) { await clearAllProgress(profileId); await reload() } }}>
          🗑 {t('progress.reset')}
        </button>
      )}
    </div>
  )
}
