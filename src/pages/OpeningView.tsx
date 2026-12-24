import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChessBoard from '../components/ChessBoard'
import ExerciseView, { type ExResult } from '../components/ExerciseView'
import { START_FEN, checkSquareOfFen, lastMoveOf } from '../chess/game'
import { pick } from '../content/lessons'
import { buildExercises, fenAfter, getOpening, pgnOf } from '../content/openings'
import type { Opening } from '../content/types'
import { saveLessonProgress } from '../storage/db'
import { useSettings, type TKey } from '../state/settings'

const btn = 'rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'
type Tab = 'study' | 'variations' | 'mistakes' | 'practice'

export default function OpeningView() {
  const { id } = useParams()
  const op = id ? getOpening(id) : undefined
  const { t } = useSettings()
  if (!op) {
    return (
      <div className="text-center">
        <p className="mb-4">{t('opening.notFound')}</p>
        <Link className={btn} to="/openings">{t('opening.back')}</Link>
      </div>
    )
  }
  return <View key={op.id} op={op} />
}

function View({ op }: { op: Opening }) {
  const { t, lang } = useSettings()
  const mainMoves = useMemo(() => op.line.map((m) => m.san), [op])
  const [tab, setTab] = useState<Tab>('study')
  const [varIdx, setVarIdx] = useState<number | null>(null)
  const [ply, setPly] = useState(0)
  const [flipped, setFlipped] = useState(op.side === 'black')
  const [playing, setPlaying] = useState(false)
  const [copied, setCopied] = useState(false)

  const moves = varIdx === null ? mainMoves : op.variations[varIdx].moves
  const fen = useMemo(() => fenAfter(moves, ply), [moves, ply])
  const check = useMemo(() => checkSquareOfFen(fen), [fen])
  const last = useMemo(() => lastMoveOf({ startFen: START_FEN, moves, ply }), [moves, ply])

  const go = (n: number) => setPly(Math.max(0, Math.min(moves.length, n)))
  const choose = (i: number | null) => { setVarIdx(i); setPly(0); setPlaying(false) }

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setPly((p) => {
        if (p >= moves.length) { setPlaying(false); return p }
        return p + 1
      })
    }, 1600)
    return () => window.clearInterval(timer)
  }, [playing, moves.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tab === 'practice') return
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return
      if (e.key === 'ArrowRight') go(ply + 1)
      else if (e.key === 'ArrowLeft') go(ply - 1)
      else if (e.key === ' ') setPlaying((p) => !p)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pgn = pgnOf(mainMoves, { Event: op.name.en ?? op.id, Site: 'Chess Academy' })
  const sanLine = mainMoves.map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${m}` : m)).join(' ')
  const idea = varIdx === null && ply > 0 ? op.line[ply - 1] : null

  const copy = async () => {
    try { await navigator.clipboard.writeText(pgn); setCopied(true); window.setTimeout(() => setCopied(false), 1500) } catch { /* presse-papiers refusé */ }
  }

  const tabs: { id: Tab; label: TKey }[] = [
    { id: 'study', label: 'opening.study' }, { id: 'variations', label: 'opening.variations' },
    { id: 'mistakes', label: 'opening.mistakes' }, { id: 'practice', label: 'opening.practice' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/openings" className="text-sm font-semibold text-gold-soft hover:underline">‹ {t('opening.back')}</Link>
        <h2 className="me-auto text-xl font-extrabold">{pick(op.name, lang)}</h2>
        <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-bold" dir="ltr">{op.name.en} · {op.eco}</span>
        <span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold-soft">{t(`diff.${op.level}` as TKey)}</span>
      </div>

    <div role="tablist" className="flex flex-wrap gap-2">
      {tabs.map((x) => (
        <button key={x.id} role="tab" aria-selected={tab === x.id} data-tab={x.id} onClick={() => setTab(x.id)}
          className={`rounded-full border px-3 py-1.5 text-sm font-bold ${tab === x.id ? 'border-gold bg-green text-white' : 'border-line bg-surface-2 hover:border-gold'}`}>
          {t(x.label)}
        </button>
      ))}
    </div>

      {tab === 'practice' ? (
        <Practice op={op} />
      ) : (
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-3">
          <ChessBoard fen={fen} orientation={flipped ? 'b' : 'w'} interactive={false} demo lastMove={last} checkSquare={check} labels={{ board: t('board.label'), promote: '', cancel: '' }} />
          <div className="flex flex-wrap justify-center gap-2" data-testid="controls">
            <button className={btn} onClick={() => go(0)} disabled={ply === 0} aria-label="start">⏮</button>
            <button className={btn} onClick={() => go(ply - 1)} disabled={ply === 0}>‹ {t('lesson.prev')}</button>
            <button className={btn} onClick={() => setPlaying((p) => !p)} disabled={ply >= moves.length && !playing}>{playing ? `⏸ ${t('opening.pause')}` : `▶ ${t('opening.play')}`}</button>
            <button className={primary} onClick={() => go(ply + 1)} disabled={ply >= moves.length}>{t('lesson.next')} ›</button>
            <button className={btn} onClick={() => go(moves.length)} disabled={ply >= moves.length} aria-label="end">⏭</button>
            <button className={btn} onClick={() => setFlipped((f) => !f)}>⇅ {t('opening.flip')}</button>
          </div>
        </div>

        <div className="space-y-4">
          {tab === 'study' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-line bg-surface p-4">
                <h3 className="mb-1 font-extrabold text-gold-soft">{t('opening.history')}</h3>
                <p className="text-sm leading-relaxed">{pick(op.history, lang)}</p>
              </section>
              <section className="min-h-28 rounded-2xl border border-gold/40 bg-surface p-4" data-testid="idea">
                {idea ? (
                  <>
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded-lg bg-green px-2 py-0.5 font-mono font-bold text-white" dir="ltr">{ply % 2 === 1 ? `${Math.ceil(ply / 2)}.` : `${ply / 2}...`}{idea.san}</span>
                      <span className="text-sm font-bold text-gold-soft">{t('opening.idea')}</span>
                    </div>
                    <p className="leading-relaxed">{pick(idea.idea, lang)}</p>
                  </>
                ) : varIdx !== null ? (
                  <p className="text-sm text-muted">{t('opening.variationNote')}</p>
                ) : (
                  <p className="text-muted">{t('opening.startHint')}</p>
                )}
              </section>
              <section className="rounded-2xl border border-line bg-surface p-4">
                <h3 className="mb-2 font-extrabold text-gold-soft">{t('opening.pgn')}</h3>
                <ol className="flex flex-wrap gap-1 font-mono text-sm" dir="ltr" data-testid="movelist">
                  {moves.map((m, i) => (
                    <li key={i}>
                      <button onClick={() => go(i + 1)} className={`rounded px-1.5 py-0.5 ${ply === i + 1 ? 'bg-green text-white' : 'hover:bg-surface-2'}`}>
                        {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}{m}
                      </button>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 break-words font-mono text-xs text-muted" dir="ltr" data-testid="san">{sanLine}</p>
                <button className={`${btn} mt-3`} onClick={copy}>{copied ? t('board.copied') : t('opening.copy')}</button>
              </section>
            </div>
          )}

          {tab === 'variations' && (
            <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
              <button className={`${btn} w-full text-start ${varIdx === null ? 'border-gold! bg-green! text-white' : ''}`} onClick={() => { choose(null); setTab('study') }}>{t('opening.mainLine')}</button>
              {op.variations.map((v, i) => (
                <div key={i} className={`rounded-xl border p-3 ${varIdx === i ? 'border-gold' : 'border-line'}`}>
                  <button className="mb-1 w-full text-start font-extrabold hover:text-gold-soft" data-variation={i} onClick={() => { choose(i); setTab('study') }}>{pick(v.name, lang)} ›</button>
                  <p className="text-sm text-muted">{pick(v.note, lang)}</p>
                  <p className="mt-1 break-words font-mono text-xs" dir="ltr">{v.moves.map((m, k) => (k % 2 === 0 ? `${k / 2 + 1}. ${m}` : m)).join(' ')}</p>
                </div>
              ))}
            </section>
          )}

          {tab === 'mistakes' && (
            <ul className="space-y-2 rounded-2xl border border-line bg-surface p-4" data-testid="mistakes">
              {op.mistakes.map((m, i) => (
                <li key={i} className="flex gap-2"><span className="text-danger" aria-hidden>⚠</span><span>{pick(m, lang)}</span></li>
              ))}
            </ul>
          )}

        </div>
      </div>
      )}
    </div>
  )
}

function Practice({ op }: { op: Opening }) {
  const { t, lang } = useSettings()
  const exercises = useMemo(() => buildExercises(op), [op])
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<ExResult[]>([])
  const [done, setDone] = useState(false)
  const solved = results.filter((r) => r === 'solved').length

  const next = async (r: ExResult) => {
    const all = [...results, r]
    setResults(all)
    if (idx + 1 < exercises.length) { setIdx(idx + 1); return }
    setDone(true)
    const s = all.filter((x) => x === 'solved').length
    await saveLessonProgress({ lessonId: `opening:${op.id}`, completed: s / exercises.length >= 0.6, exercisesSolved: s, exercisesTotal: exercises.length, quizScore: s, quizTotal: exercises.length })
  }
  const restart = () => { setIdx(0); setResults([]); setDone(false) }

  if (done) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6 text-center" data-testid="practice-result">
        <div className="text-5xl" aria-hidden>{solved / exercises.length >= 0.6 ? '🏆' : '♟'}</div>
        <p className="mt-2 text-lg font-extrabold">{t('opening.score')}: <span data-testid="practice-score">{solved}/{exercises.length}</span></p>
        <p className="mt-1 text-sm text-muted">{t('lesson.saved')}</p>
        <button className={`${btn} mt-4`} onClick={restart}>↺ {t('lesson.retry')}</button>
      </div>
    )
  }
  const ex = exercises[idx]
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{t('opening.practiceIntro')} <span className="font-bold text-gold-soft">{t(`diff.${ex.level}` as TKey)}</span></p>
      <ExerciseView key={idx} exercise={ex} index={idx} count={exercises.length} lang={lang} teacher={false} onNext={next} />
      <p className="text-xs text-muted">{t('opening.theoryNote')}</p>
    </div>
  )
}
