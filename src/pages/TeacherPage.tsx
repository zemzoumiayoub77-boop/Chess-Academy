import { displayName } from '../state/names'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BackupPanel from '../components/BackupPanel'
import Icon from '../components/Icon'
import ProfilePanel from '../components/ProfilePanel'
import { ProgressView, fmtDate } from './ProgressPage'
import { backupFileName, downloadText, exportData } from '../storage/backup'
import { classCsv } from '../storage/summary'
import { useSettings } from '../state/settings'
import { useSummaries } from '../state/summaries'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:opacity-40'

export default function TeacherPage() {
  const { t, lang, mode, setMode, switchProfile } = useSettings()
  const nav = useNavigate()
  const { rows, reload } = useSummaries()
  const [detail, setDetail] = useState<string | null>(null)
  const open = useMemo(() => rows.find((r) => r.profile.id === detail), [rows, detail])
  const card = 'rounded-2xl border border-line bg-surface p-5'

  if (mode !== 'teacher') {
    return (
      <div className={`${card} space-y-3 text-center`}>
        <p>{t('teacher.only')}</p>
        <button className={btn} onClick={() => setMode('teacher')} data-testid="teacher-switch"><Icon name="teacher" className="me-1.5 h-5 w-5 align-[-0.2em]" />{t('teacher.switch')}</button>
      </div>
    )
  }
  return (
    <div className="space-y-5">
      <header className="rounded-3xl border border-line hero hero-gold p-6">
        <h2 className="text-2xl font-extrabold">{t('teacher.title')}</h2>
        <p className="mt-1 text-muted">{t('teacher.intro')}</p>
      </header>

      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="me-auto text-lg font-extrabold text-title">{t('teacher.class')} ({rows.length})</h3>
          <button className={btn} data-testid="teacher-csv"
            onClick={() => downloadText(backupFileName('classe').replace('.json', '.csv'), classCsv(rows), 'text/csv;charset=utf-8')}>
            ⬇ {t('teacher.exportCsv')}
          </button>
          <button className={btn} onClick={() => window.print()}>🖨 {t('teacher.print')}</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-start text-sm" data-testid="teacher-table">
            <thead className="text-muted">
              <tr className="border-b border-line text-start">
                <th className="p-2 text-start">{t('teacher.colName')}</th><th className="p-2 text-start">{t('teacher.colLessons')}</th>
                <th className="p-2 text-start">{t('teacher.colQuiz')}</th><th className="p-2 text-start">{t('teacher.colPuzzles')}</th>
                <th className="p-2 text-start">{t('teacher.colGames')}</th><th className="p-2 text-start">{t('teacher.colLast')}</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.profile.id} className="border-b border-line/50" data-student={s.profile.name}>
                  <td className="p-2 font-bold"><Icon name="person" className="me-1.5 h-5 w-5 align-[-0.2em] text-title" />{displayName(s.profile.name, t)}</td>
                  <td className="p-2" data-col="lessons">{s.lessonsDone}/{s.lessonsTotal}</td>
                  <td className="p-2" data-col="quiz">{s.quizPct === null ? '—' : `${s.quizPct}%`}</td>
                  <td className="p-2" data-col="puzzles">{s.puzzlesSolved}/{s.puzzlesTotal}</td>
                  <td className="p-2" data-col="games">{s.games} ({s.wins}✔)</td>
                  <td className="p-2 text-muted">{fmtDate(s.lastActivity, lang) ?? '—'}</td>
                  <td className="space-x-1 p-2 text-end whitespace-nowrap">
                    <button className={`${btn} px-3 py-1 text-xs`} data-open={s.profile.name} onClick={() => setDetail(detail === s.profile.id ? null : s.profile.id)}>{t('teacher.open')}</button>
                    <button className={`${btn} px-3 py-1 text-xs`} onClick={() => { switchProfile(s.profile.id); nav('/progress') }}>{t('teacher.use')}</button>
                    <button className={`${btn} px-3 py-1 text-xs`} aria-label={t('backup.exportMine')}
                      onClick={async () => downloadText(backupFileName(s.profile.name), JSON.stringify(await exportData([s.profile.id])))}>⬇</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">{t('teacher.note')}</p>
      </section>

      {open && (
        <section data-testid="teacher-detail" className="space-y-3">
          <h3 className="text-lg font-extrabold text-title">{displayName(open.profile.name, t)}</h3>
          <ProgressView s={open} />
        </section>
      )}

      <section className={card}>
        <h3 className="mb-3 text-lg font-extrabold text-title">{t('profile.label')}</h3>
        <ProfilePanel />
      </section>
      <section className={card}>
        <h3 className="mb-3 text-lg font-extrabold text-title">{t('backup.title')}</h3>
        <BackupPanel onChanged={reload} />
      </section>
    </div>
  )
}
