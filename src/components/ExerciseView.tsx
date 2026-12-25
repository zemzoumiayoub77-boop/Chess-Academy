import { useMemo, useState } from 'react'
import { Chess, type PieceSymbol, type Square } from 'chess.js'
import ChessBoard, { type Arrow, type SquareMark } from './ChessBoard'
import { playSound } from '../board/sound'
import { checkSquareOfFen } from '../chess/game'
import { acceptedMoves, acceptedSquares, isExerciseCorrectMove, pick } from '../content/lessons'
import type { Exercise } from '../content/types'
import { useSettings, type Lang } from '../state/settings'

/** 'solved' = réussi sans aide ; 'helped' = indice, erreur ou solution affichée. */
export type ExResult = 'solved' | 'helped'

const GREEN = '#3fa56b'
const RED = '#e0645a'
const btn =
  'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'

export default function ExerciseView({
  exercise, index, count, lang, teacher, onNext,
}: { exercise: Exercise; index: number; count: number; lang: Lang; teacher: boolean; onNext: (r: ExResult) => void }) {
  const { t } = useSettings()
  const [fen, setFen] = useState(exercise.fen)
  const [status, setStatus] = useState<'idle' | 'solved' | 'revealed'>('idle')
  const [attempts, setAttempts] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [hint, setHint] = useState(false)
  const [marks, setMarks] = useState<SquareMark[]>([])
  const [arrows, setArrows] = useState<Arrow[]>([])
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null)

  const turn = (exercise.fen.split(' ')[1] as 'w' | 'b') ?? 'w'
  const done = status !== 'idle'
  const check = useMemo(() => checkSquareOfFen(fen), [fen])

  const onMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    if (exercise.type !== 'move' || done) return false
    const legal = new Chess(fen).moves({ square: from, verbose: true }).some((m) => m.to === to)
    if (!legal) return false
    if (isExerciseCorrectMove(exercise, from, to, promotion)) {
      const c = new Chess(fen)
      c.move({ from, to, promotion })
      setFen(c.fen()); setLast({ from, to }); setStatus('solved'); setWrong(false)
      playSound('good', 0.18)
      return true
    }
    setAttempts((a) => a + 1); setWrong(true)
    playSound('bad')
    return false
  }

  const onMark = (sq: Square) => {
    if (exercise.type !== 'tap' || done) return
    if (acceptedSquares(exercise).includes(sq)) {
      setMarks([{ square: sq, color: GREEN }]); setStatus('solved'); setWrong(false)
      playSound('good')
    } else {
      setMarks([{ square: sq, color: RED }]); setAttempts((a) => a + 1); setWrong(true)
      playSound('bad')
    }
  }

  const reveal = () => {
    setWrong(false)
    if (exercise.type === 'move') {
      const m = acceptedMoves(exercise)[0]
      if (m) setArrows([{ from: m.from, to: m.to, color: GREEN }])
    } else {
      setMarks(acceptedSquares(exercise).map((s) => ({ square: s as Square, color: GREEN })))
    }
    setStatus('revealed')
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <ChessBoard
        fen={fen}
        orientation={turn}
        interactive={exercise.type === 'move' && !done}
        annotate={exercise.type === 'tap'}
        lastMove={last}
        checkSquare={check}
        marks={marks}
        arrows={arrows}
        onMove={onMove}
        onMark={onMark}
        labels={{ board: t('board.label'), promote: t('board.promote'), cancel: t('board.cancel') }}
      />
      <div className="space-y-4 rounded-2xl border border-line bg-surface p-5" data-exercise={index}>
        <div className="text-sm font-bold text-gold-soft">{t('lesson.exercise')} {index + 1} {t('lesson.of')} {count}</div>
        <p className="text-lg font-bold leading-relaxed" data-testid="prompt">{pick(exercise.prompt, lang)}</p>
        {!done && <p className="text-sm text-muted">{t(exercise.type === 'tap' ? 'lesson.tapPrompt' : 'lesson.movePrompt')}</p>}

        {wrong && !done && <p role="alert" className="rounded-lg bg-danger/15 px-3 py-2 font-semibold text-danger" data-testid="wrong">{t('lesson.wrong')}</p>}
        {hint && !done && <p className="rounded-lg bg-gold/15 px-3 py-2 text-gold-soft" data-testid="hint">💡 {pick(exercise.hint, lang)}</p>}

        {done && (
          <div className="space-y-2 rounded-lg bg-green/20 px-3 py-3" data-testid="feedback">
            <p className="font-bold text-green-strong">{status === 'solved' ? `✔ ${t('lesson.correct')}` : t('lesson.revealed')}</p>
            <p>{pick(exercise.why, lang)}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          {!done && <button className={btn} onClick={() => setHint(true)}>💡 {t('lesson.hint')}</button>}
          {!done && (attempts >= 2 || teacher) && <button className={btn} onClick={reveal}>{t('lesson.solution')}</button>}
          {done && (
            <button className={primary} onClick={() => onNext(status === 'solved' && attempts === 0 && !hint ? 'solved' : 'helped')}>
              {index + 1 < count ? t('lesson.next') : t('lesson.toQuiz')} ›
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
