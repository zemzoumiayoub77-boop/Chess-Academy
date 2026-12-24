import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Square } from 'chess.js'
import { playSound } from '../board/sound'
import ChessBoard, { type Arrow, type SquareMark } from '../components/ChessBoard'
import { checkSquareOfFen } from '../chess/game'
import { getLesson, pick, TOPIC_PATH } from '../content/lessons'
import type { Lesson } from '../content/types'
import ExerciseView, { type ExResult } from '../components/ExerciseView'
import { saveLessonProgress } from '../storage/db'
import { useSettings, type Lang, type TKey } from '../state/settings'

type Phase = 'steps' | 'exercises' | 'quiz' | 'result'

const GOLD = '#e6b800'
const GREEN = '#3fa56b'

const btn =
  'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'

export default function LessonPlayer() {
  const { id } = useParams()
  const lesson = id ? getLesson(id) : undefined
  const backPath = lesson ? TOPIC_PATH[lesson.topic] : '/learn'
  const { t } = useSettings()
  if (!lesson) {
    return (
      <div className="text-center">
        <p className="mb-4">{t('lesson.notFound')}</p>
        <Link className={btn} to={backPath}>{t('lesson.backToList')}</Link>
      </div>
    )
  }
  return <Player key={lesson.id} lesson={lesson} />
}

function Player({ lesson }: { lesson: Lesson }) {
  const { t, lang, mode } = useSettings()
  const backPath = TOPIC_PATH[lesson.topic]
  const teacher = mode === 'teacher'
  const [phase, setPhase] = useState<Phase>('steps')
  const [stepIdx, setStepIdx] = useState(0)
  const [exIdx, setExIdx] = useState(0)
  const [exResults, setExResults] = useState<ExResult[]>([])
  const [quizIdx, setQuizIdx] = useState(0)
  const [quizScore, setQuizScore] = useState(0)
  const [saved, setSaved] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const total = lesson.quiz.length
  const solvedClean = exResults.filter((r) => r === 'solved').length
  const passed = total > 0 && quizScore / total >= 0.6

  const finishQuiz = async (score: number) => {
    setQuizScore(score)
    setPhase('result')
    const ok = score / total >= 0.6
    const r = await saveLessonProgress({
      lessonId: lesson.id,
      completed: ok,
      exercisesSolved: exResults.filter((x) => x === 'solved').length,
      exercisesTotal: lesson.exercises.length,
      quizScore: score,
      quizTotal: total,
    })
    setSaved(r !== null)
    if (ok) playSound('win')
  }

  const restart = () => {
    setPhase('steps'); setStepIdx(0); setExIdx(0); setExResults([]); setQuizIdx(0); setQuizScore(0); setSaved(false)
  }

  // Raccourcis clavier pour la projection : ← / → changent d'étape.
  useEffect(() => {
    if (phase !== 'steps') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(lesson.steps.length - 1, i + 1))
      else if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, lesson.steps.length])

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await wrapRef.current?.requestFullscreen()
    } catch {
      /* refusé par le navigateur */
    }
  }

  const tabs: { id: Phase; label: TKey }[] = [
    { id: 'steps', label: 'lesson.explain' },
    { id: 'exercises', label: 'lesson.exercises' },
    { id: 'quiz', label: 'lesson.quiz' },
  ]
  const order: Phase[] = ['steps', 'exercises', 'quiz', 'result']

  return (
    <div ref={wrapRef} className={fullscreen ? 'min-h-full overflow-auto bg-bg p-4' : ''}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link to={backPath} className="text-sm font-semibold text-gold-soft hover:underline">‹ {t('lesson.backToList')}</Link>
        <h2 className="me-auto text-xl font-extrabold">{pick(lesson.title, lang)}</h2>
        <button className={btn} onClick={toggleFullscreen}>⛶ {t(fullscreen ? 'lesson.exitFullscreen' : 'lesson.fullscreen')}</button>
      </div>

      <ol className="mb-5 flex gap-2" aria-label="progress">
        {tabs.map((tab) => {
          const idx = order.indexOf(tab.id)
          const cur = order.indexOf(phase)
          return (
            <li key={tab.id} className={`flex-1 rounded-full px-3 py-1.5 text-center text-sm font-bold ${idx === cur ? 'bg-green text-white' : idx < cur ? 'bg-green/30 text-green-strong' : 'bg-surface-2 text-muted'}`}>
              {t(tab.label)}
            </li>
          )
        })}
      </ol>

      {phase === 'steps' && (
        <StepsView
          lesson={lesson}
          idx={stepIdx}
          setIdx={setStepIdx}
          onDone={() => setPhase('exercises')}
        />
      )}
      {phase === 'exercises' && (
        <ExerciseView
          key={exIdx}
          exercise={lesson.exercises[exIdx]}
          index={exIdx}
          count={lesson.exercises.length}
          lang={lang}
          teacher={teacher}
          onNext={(r) => {
            setExResults((prev) => [...prev, r])
            if (exIdx + 1 < lesson.exercises.length) setExIdx(exIdx + 1)
            else setPhase('quiz')
          }}
        />
      )}
      {phase === 'quiz' && (
        <QuizView
          key={quizIdx}
          lesson={lesson}
          index={quizIdx}
          lang={lang}
          onNext={(correct) => {
            const score = quizScore + (correct ? 1 : 0)
            if (quizIdx + 1 < total) {
              setQuizScore(score)
              setQuizIdx(quizIdx + 1)
            } else void finishQuiz(score)
          }}
        />
      )}
      {phase === 'result' && (
        <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-8 text-center" data-testid="result">
          <div className="text-6xl" aria-hidden>{passed ? '🏆' : '♟'}</div>
          <h3 className="mt-2 text-2xl font-extrabold">{t('lesson.resultTitle')}</h3>
          <p className="mt-3">{t('lesson.exercisesSolved')}: <b>{solvedClean}/{lesson.exercises.length}</b></p>
          <p>{t('lesson.quizScore')}: <b data-testid="quiz-score">{quizScore}/{total}</b></p>
          <p className={`mt-4 font-bold ${passed ? 'text-green-strong' : 'text-gold-soft'}`}>{t(passed ? 'lesson.mastered' : 'lesson.notYet')}</p>
          {saved && <p className="mt-1 text-sm text-muted">{t('lesson.saved')}</p>}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button className={btn} onClick={restart}>↺ {t('lesson.retry')}</button>
            <Link className={primary} to={backPath}>{t('lesson.backToList')}</Link>
          </div>
        </div>
      )}
      {teacher && phase === 'exercises' && <p className="mt-3 text-center text-xs text-muted">{t('lesson.teacherReveal')}</p>}
    </div>
  )
}

function toArrows(list: string[] | undefined, color: string): Arrow[] {
  return (list ?? []).map((a) => ({ from: a.slice(0, 2) as Square, to: a.slice(2, 4) as Square, color }))
}

function StepsView({ lesson, idx, setIdx, onDone }: { lesson: Lesson; idx: number; setIdx: (i: number) => void; onDone: () => void }) {
  const { t, lang } = useSettings()
  const step = lesson.steps[idx]
  const last = idx === lesson.steps.length - 1
  const marks: SquareMark[] = (step.marks ?? []).map((m) => ({ square: m as Square, color: GREEN }))
  const check = useMemo(() => checkSquareOfFen(step.fen), [step.fen])

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <ChessBoard
        fen={step.fen}
        interactive={false}
        demo
        showMovesFrom={(step.show as Square) ?? null}
        arrows={toArrows(step.arrows, GOLD)}
        marks={marks}
        checkSquare={check}
        labels={{ board: t('board.label'), promote: '', cancel: '' }}
      />
      <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <div className="text-sm font-bold text-gold-soft">{t('lesson.step')} {idx + 1} {t('lesson.of')} {lesson.steps.length}</div>
        <p className="text-lg leading-relaxed" data-testid="step-text">{pick(step.text, lang)}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <button className={btn} disabled={idx === 0} onClick={() => setIdx(idx - 1)}>‹ {t('lesson.prev')}</button>
          {last ? (
            <button className={primary} onClick={onDone}>{t('lesson.toExercises')} ›</button>
          ) : (
            <button className={primary} onClick={() => setIdx(idx + 1)}>{t('lesson.next')} ›</button>
          )}
        </div>
      </div>
    </div>
  )
}

function QuizView({ lesson, index, lang, onNext }: { lesson: Lesson; index: number; lang: Lang; onNext: (correct: boolean) => void }) {
  const { t } = useSettings()
  const q = lesson.quiz[index]
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked !== null
  const ok = picked === q.correct

  return (
    <div className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-line bg-surface p-6">
      <div className="text-sm font-bold text-gold-soft">{t('lesson.question')} {index + 1} {t('lesson.of')} {lesson.quiz.length}</div>
      <p className="text-xl font-extrabold" data-testid="question">{pick(q.q, lang)}</p>
      <div className="grid gap-2">
        {q.options.map((o, i) => {
          const state = !answered ? 'border-line bg-surface-2 hover:border-gold' : i === q.correct ? 'border-green-strong bg-green/30' : i === picked ? 'border-danger bg-danger/15' : 'border-line bg-surface-2 opacity-60'
          return (
            <button key={i} data-option={i} disabled={answered} onClick={() => { setPicked(i); playSound(i === q.correct ? 'good' : 'bad') }} className={`rounded-xl border px-4 py-3 text-start font-semibold transition ${state}`}>
              {pick(o, lang)}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="space-y-2" data-testid="quiz-feedback">
          <p className={`font-bold ${ok ? 'text-green-strong' : 'text-danger'}`}>{ok ? `✔ ${t('lesson.correct')}` : '✖'}</p>
          <p>{pick(q.why, lang)}</p>
          <button className={primary} onClick={() => onNext(ok)}>
            {index + 1 < lesson.quiz.length ? t('lesson.next') : t('lesson.finish')} ›
          </button>
        </div>
      )}
    </div>
  )
}
