import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ChessBoard from '../components/ChessBoard'
import Icon, { type IconName } from '../components/Icon'
import { dailyPuzzle } from '../content/daily'
import { ALL_LESSONS, pick } from '../content/lessons'
import { OPERA_GAME, framesOf } from '../content/showcase'
import { SECTIONS, type Section } from '../nav'
import { DEFAULT_PROFILE_NAME } from '../state/names'
import { useOfflineState } from '../state/offline'
import { useLessonProgress } from '../state/progress'
import { useSettings, type TKey } from '../state/settings'
import { useSummaries } from '../state/summaries'
import { getAllPuzzleStats } from '../storage/db'

const primary = 'inline-flex items-center justify-center rounded-xl bg-green px-5 py-3 font-bold text-white shadow transition hover:bg-green-strong'
const secondary = 'inline-flex items-center justify-center rounded-xl border border-line bg-surface-2 px-5 py-3 font-bold transition hover:border-gold'
const card = 'rounded-2xl border border-line bg-surface'

const LEVELS: { level: 1 | 2 | 3 | 4; icon: IconName }[] = [
  { level: 1, icon: 'piece-p' }, { level: 2, icon: 'piece-n' }, { level: 3, icon: 'piece-q' }, { level: 4, icon: 'piece-k' },
]
const GROUPS: { id: Section['group']; tone: string }[] = [
  { id: 'learn', tone: 'bg-green/25 text-green-strong' },
  { id: 'play', tone: 'bg-gold/15 text-gold-soft' },
  { id: 'follow', tone: 'bg-blue/15 text-blue' },
]
/** Parcours conseillé : par niveau, puis dans l'ordre du catalogue. */
const PATH = [...ALL_LESSONS].sort((a, b) => a.level - b.level)

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Partie célèbre rejouée en boucle. Pause possible ; à l'arrêt d'office si l'appareil demande moins d'animations. */
function ShowcaseBoard() {
  const { t, animations } = useSettings()
  const frames = useMemo(() => framesOf(OPERA_GAME), [])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(() => animations && !calm())
  const end = i === frames.length - 1
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => setI(end ? 0 : i + 1), end ? 5000 : 1300)
    return () => window.clearTimeout(id)
  }, [playing, i, end])
  return (
    <figure className="mx-auto w-full max-w-sm">
      <ChessBoard fen={frames[i].fen} lastMove={frames[i].last} interactive={false} passive showCoordinates={false}
        labels={{ board: t('dash.famousGame'), promote: '', cancel: '' }} />
      <figcaption className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => setPlaying((p) => !p)} data-testid="demo-toggle"
          aria-label={t(playing ? 'dash.pauseDemo' : 'dash.playDemo')} title={t(playing ? 'dash.pauseDemo' : 'dash.playDemo')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-gold-soft transition hover:border-gold">
          <Icon name={playing ? 'pause' : 'play'} className="h-5 w-5" />
        </button>
        <span className="text-sm leading-snug">
          <b className="block">{t('dash.famousGame')}</b>
          <span className="text-muted">{t('dash.famousPlayers')}</span>
        </span>
      </figcaption>
    </figure>
  )
}

function OfflineBadge() {
  const { t } = useSettings()
  const offline = useOfflineState()
  const look = {
    ready: { key: 'dash.offlineReady', cls: 'text-green-strong', dot: 'bg-green-strong' },
    checking: { key: 'dash.offlineChecking', cls: 'text-gold-soft', dot: 'bg-gold' },
    no: { key: 'dash.offlineNo', cls: 'text-danger', dot: 'bg-danger' },
  }[offline]
  return (
    <p className={`flex items-center gap-2 text-sm font-semibold ${look.cls}`} role="status">
      <span className={`h-2 w-2 shrink-0 rounded-full ${look.dot}`} aria-hidden />{t(look.key as TKey)}
    </p>
  )
}

export default function Dashboard() {
  const { t, lang, mode, profileId, profiles } = useSettings()
  const teacher = mode === 'teacher'
  const { progress, loaded } = useLessonProgress()
  // L'élève n'a besoin que de sa progression ; l'enseignant voit le total de l'appareil.
  const current = useMemo(() => profiles.filter((p) => p.id === profileId), [profiles, profileId])
  const { rows, loaded: counted } = useSummaries(teacher ? profiles : current)
  const [today] = useState(() => dailyPuzzle(new Date()))
  const [solvedToday, setSolvedToday] = useState(false)
  useEffect(() => {
    let alive = true
    void getAllPuzzleStats(profileId).then((s) => { if (alive) setSolvedToday(Boolean(s[today.id]?.solved)) })
    return () => { alive = false }
  }, [profileId, today.id])

  const me = rows.find((r) => r.profile.id === profileId)
  const name = profiles.find((p) => p.id === profileId)?.name
  const next = PATH.find((l) => !progress[l.id]?.completed)
  const started = PATH.some((l) => progress[l.id])
  const [before, after] = t('dash.hello').split('{name}')
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0)

  const stats: { icon: IconName; label: TKey; value: string; to: string }[] = teacher
    ? [
        { icon: 'people', label: 'dash.statStudents', value: String(profiles.length), to: '/teacher' },
        { icon: 'book', label: 'dash.statLessons', value: counted ? String(sum((r) => r.lessonsDone)) : '…', to: '/teacher' },
        { icon: 'target', label: 'dash.statPuzzles', value: counted ? String(sum((r) => r.puzzlesSolved)) : '…', to: '/teacher' },
      ]
    : [
        { icon: 'book', label: 'dash.statLessons', value: me ? `${me.lessonsDone}/${me.lessonsTotal}` : '…', to: '/progress' },
        { icon: 'target', label: 'dash.statPuzzles', value: me ? `${me.puzzlesSolved}/${me.puzzlesTotal}` : '…', to: '/puzzles' },
        { icon: 'trophy', label: 'dash.statWins', value: me ? String(me.wins) : '…', to: '/computer' },
      ]

  return (
    <div className="space-y-10">
      <section className="grid items-center gap-8 rounded-3xl border border-line hero p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] xl:grid-cols-[minmax(0,1fr)_24rem] xl:p-10">
        <div>
          <h2 className="text-3xl font-extrabold leading-tight [overflow-wrap:anywhere] sm:text-4xl" data-testid="welcome">
            {teacher ? t('dash.welcomeTeacher') : !name || name === DEFAULT_PROFILE_NAME ? t('dash.welcomeStudent') : <>{before}<bdi>{name}</bdi>{after}</>}
          </h2>
          <p className="mt-3 max-w-xl text-lg text-muted">{t(teacher ? 'dash.teacherSubtitle' : 'dash.studentSubtitle')}</p>
          {!teacher && loaded && (
            <p className="mt-6 font-semibold" data-testid="next-lesson">
              {next ? <><span className="text-muted">{t('dash.nextLesson')} </span>{pick(next.title, lang)}</> : t('dash.allDone')}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            {teacher ? (
              <>
                <Link className={primary} to="/teacher">{t('nav.teacher')}</Link>
                <Link className={secondary} to="/board">{t('nav.board')}</Link>
              </>
            ) : (
              <>
                <Link className={primary} to={next ? `/lesson/${next.id}` : '/puzzles'} data-testid="continue">
                  {t(!next ? 'nav.puzzles' : started ? 'dash.continue' : 'dash.startLesson')}
                </Link>
                <Link className={secondary} to="/computer">{t('nav.computer')}</Link>
              </>
            )}
          </div>
          <div className="mt-6"><OfflineBadge /></div>
        </div>
        <ShowcaseBoard />
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className={`${card} flex flex-col divide-y divide-line`} data-testid="home-stats">
          {stats.map((s) => (
            <Link key={s.label} to={s.to} className="group flex flex-1 items-center gap-4 px-5 py-4">
              <Icon name={s.icon} className="h-7 w-7 shrink-0 text-title" />
              <span className="flex-1 font-semibold group-hover:text-gold-soft">{t(s.label)}</span>
              <span className="text-2xl font-extrabold tabular-nums" dir="ltr">{s.value}</span>
            </Link>
          ))}
        </div>
        <div className={`${card} grid items-center gap-5 p-5 sm:grid-cols-[12rem_minmax(0,1fr)]`} data-testid="daily">
          <div className="mx-auto w-full max-w-56">
            <ChessBoard fen={today.fen} orientation={today.turn} interactive={false} passive showCoordinates={false}
              labels={{ board: t('dash.daily'), promote: '', cancel: '' }} />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-title">{t('dash.daily')}</h3>
            <p className="mt-1 text-lg font-semibold">{t(today.turn === 'w' ? 'puzzles.yourTurnW' : 'puzzles.yourTurnB')}</p>
            <p className="mt-1 text-sm text-muted">{t('puzzles.level')} {today.level}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link className={solvedToday ? secondary : primary} to={`/puzzles/${today.id}`} data-testid="daily-link">{t(solvedToday ? 'puzzles.retry' : 'dash.solve')}</Link>
              {solvedToday && <span className="font-bold text-green-strong">✔ {t('dash.solved')}</span>}
            </div>
          </div>
        </div>
      </section>

      <section>
        <h3 className="mb-4 text-xl font-extrabold text-title">{t('dash.path')}</h3>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {LEVELS.map(({ level, icon }) => {
            const lessons = PATH.filter((l) => l.level === level)
            const done = lessons.filter((l) => progress[l.id]?.completed).length
            const target = lessons.find((l) => !progress[l.id]?.completed) ?? lessons[0]
            const current = !teacher && next?.level === level
            const [rank, label] = t(`level.${level}`).split(' · ')
            return (
              <li key={level}>
                <Link to={`/lesson/${target.id}`} data-level-card={level} aria-current={current ? 'step' : undefined}
                  className={`flex h-full items-center gap-4 rounded-2xl border bg-surface p-4 transition hover:border-gold hover:bg-surface-2 ${current ? 'border-gold' : 'border-line'}`}>
                  <Icon name={icon} className={`h-12 w-11 shrink-0 ${done === lessons.length ? 'text-green-strong' : 'text-title'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-muted">{rank}</span>
                    <span className="block font-bold leading-snug">{label}</span>
                    <span className="mt-2 flex items-center gap-2">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={t(`level.${level}`)} aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={done}>
                        <span className="block h-full rounded-full bg-gold" style={{ width: `${(done / lessons.length) * 100}%` }} />
                      </span>
                      <span className="text-sm text-muted tabular-nums" dir="ltr">{done}/{lessons.length}</span>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      {GROUPS.map(({ id, tone }) => (
        <section key={id}>
          <h3 className="mb-4 text-xl font-extrabold text-title">{t(`dash.group.${id}`)}</h3>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {SECTIONS.filter((s) => s.group === id && s.id !== 'dashboard' && (s.audience === 'all' || teacher)).map((s) => (
              <Link key={s.id} to={s.path} data-section={s.id}
                className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-gold hover:bg-surface-2">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon name={s.icon} className="h-7 w-7" /></span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">{t(s.label)}</span>
                  <span className="block text-sm leading-snug text-muted">{t(`desc.${s.id}` as TKey)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
