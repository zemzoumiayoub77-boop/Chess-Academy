import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Chess, type PieceSymbol, type Square } from 'chess.js'
import ChessBoard from '../components/ChessBoard'
import { playSound } from '../board/sound'
import { checkSquareOfFen } from '../chess/game'
import { forcedMate } from '../chess/solver'
import { PUZZLES, getPuzzle, type Puzzle } from '../content/puzzles'
import { pick } from '../content/lessons'
import { getAllPuzzleStats, savePuzzleAttempt, type PuzzleStat } from '../storage/db'
import { useSettings, type TKey } from '../state/settings'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'

function usePuzzleStats() {
  const { profileId } = useSettings()
  const [stats, setStats] = useState<Record<string, PuzzleStat>>({})
  const reload = useCallback(async () => setStats(await getAllPuzzleStats(profileId)), [profileId])
  useEffect(() => {
    // Lecture asynchrone d'IndexedDB : synchronisation avec un système externe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])
  return { stats, reload }
}

export default function PuzzlesPage() {
  const { id } = useParams()
  return id ? <PuzzleScreen id={id} /> : <PuzzleList />
}

function PuzzleList() {
  const { t } = useSettings()
  const { stats } = usePuzzleStats()
  const [level, setLevel] = useState<0 | 1 | 2 | 3>(0)
  const list = PUZZLES.filter((p) => !level || p.level === level)
  const solved = PUZZLES.filter((p) => stats[p.id]?.solved).length
  const tries = Object.values(stats)
  const mistakes = tries.reduce((a, s) => a + s.mistakes, 0)
  const hints = tries.reduce((a, s) => a + s.hintsUsed, 0)
  const first = PUZZLES.find((p) => !stats[p.id]?.solved) ?? PUZZLES[0]
  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-line hero p-6">
        <h2 className="text-2xl font-extrabold">{t('nav.puzzles')}</h2>
        <p className="mt-1 text-muted">{t('puzzles.intro')}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-bold" data-testid="puzzle-stats">
          <span data-testid="puzzle-solved">{solved}/{PUZZLES.length} {t('puzzles.solved')}</span>
          <span>{mistakes} {t('puzzles.mistakes')}</span>
          <span>{hints} {t('puzzles.hintsUsed')}</span>
          <Link to={`/puzzles/${first.id}`} className={primary} data-testid="puzzle-start">{t('puzzles.next')} ›</Link>
        </div>
      </header>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('puzzles.level')}>
        {([0, 1, 2, 3] as const).map((l) => (
          <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
            className={`${btn} ${level === l ? 'border-gold! text-gold-soft' : ''}`}>
            {l === 0 ? t('puzzles.all') : `${t('puzzles.level')} ${l}`}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-10">
        {list.map((p) => {
          const s = stats[p.id]
          return (
            <Link key={p.id} to={`/puzzles/${p.id}`} data-puzzle={p.id}
              className={`flex flex-col items-center rounded-xl border p-2 text-center text-sm font-bold transition hover:border-gold ${s?.solved ? 'border-green bg-green/20' : 'border-line bg-surface'}`}>
              <span>{Number(p.id.slice(2))}</span>
              <span className="text-xs text-muted">{s?.solved ? '✔' : `L${p.level}`}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

type Phase = 'play' | 'solved' | 'revealed'

function PuzzleScreen({ id }: { id: string }) {
  const { t } = useSettings()
  const puzzle = getPuzzle(id)
  if (!puzzle) {
    return (
      <div className="text-center">
        <p className="mb-4">{t('puzzles.notFound')}</p>
        <Link className={btn} to="/puzzles">{t('puzzles.back')}</Link>
      </div>
    )
  }
  return <PuzzleRetry key={puzzle.id} puzzle={puzzle} />
}

/** Permet de recommencer sans quitter la page : change la clé du lecteur pour le réinitialiser. */
function PuzzleRetry({ puzzle }: { puzzle: Puzzle }) {
  const [round, setRound] = useState(0)
  return <PuzzlePlayer key={round} puzzle={puzzle} onRetry={() => setRound((r) => r + 1)} />
}

function PuzzlePlayer({ puzzle, onRetry }: { puzzle: Puzzle; onRetry: () => void }) {
  const { t, lang } = useSettings()
  const nav = useNavigate()
  const { stats, reload } = usePuzzleStats()
  const [fen, setFen] = useState(puzzle.fen)
  const [k, setK] = useState(0) // index dans la solution
  const [phase, setPhase] = useState<Phase>('play')
  const [wrong, setWrong] = useState(false)
  const [partial, setPartial] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [hints, setHints] = useState(0)
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null)
  const startedAt = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => {
    startedAt.current = Date.now()
    return () => window.clearTimeout(timer.current)
  }, [])

  const mateN = puzzle.theme[0].startsWith('mate-in-') ? Number(puzzle.theme[0].slice(8)) : 0
  const check = useMemo(() => checkSquareOfFen(fen), [fen])
  const next = PUZZLES[PUZZLES.findIndex((p) => p.id === puzzle.id) + 1]

  const finish = (solved: boolean, revealed: boolean, m: number, h: number) => {
    void savePuzzleAttempt(puzzle.id, { solved, mistakes: m, hintsUsed: h, revealed, timeMs: Date.now() - startedAt.current }).then(reload)
  }

  const isGood = (san: string) => {
    if (mateN && k > 0) {
      // 2e coup du joueur et suivants : tout coup qui conserve le mat forcé est accepté (recherche exhaustive, rapide à ce stade).
      // Le 1er coup doit être celui de la solution (la recherche exhaustive d'un mat en 3 serait trop lente dans le navigateur).
      const remaining = mateN - Math.floor(k / 2)
      return forcedMate(fen, remaining).some((m) => m.san === san)
    }
    return san === puzzle.solution[k]
  }

  const onMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    if (phase !== 'play') return false
    const c = new Chess(fen)
    let mv
    try { mv = c.move({ from, to, promotion }) } catch { return false }
    if (!isGood(mv.san)) {
      setWrong(true); setPartial(false); setMistakes((m) => m + 1)
      playSound('bad')
      return false
    }
    setWrong(false); setFen(c.fen()); setLast({ from: mv.from, to: mv.to })
    const done = mateN ? c.isCheckmate() : k + 1 >= puzzle.solution.length
    if (done) {
      setPhase('solved'); setPartial(false)
      playSound('good', 0.25)
      finish(true, false, mistakes, hints)
      return true
    }
    setPartial(true)
    // réponse de l'adversaire : celle du moteur si on a joué sa ligne, sinon n'importe quel coup légal (tous perdent)
    timer.current = window.setTimeout(() => {
      const d = new Chess(c.fen())
      const reply = mv.san === puzzle.solution[k] && puzzle.solution[k + 1] ? puzzle.solution[k + 1] : d.moves()[0]
      const r = d.move(reply)
      setFen(d.fen()); setLast({ from: r.from, to: r.to }); setK(k + 2)
    }, 450)
    return true
  }

  const reveal = () => {
    if (phase !== 'play') return
    window.clearTimeout(timer.current)
    setPhase('revealed'); setWrong(false); setPartial(false)
    finish(false, true, mistakes, hints)
  }

  const prev = stats[puzzle.id]
  const turn = puzzle.turn
  return (
    <div className="space-y-4">
      <Link to="/puzzles" className="text-sm font-semibold text-gold-soft hover:underline">‹ {t('puzzles.back')}</Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ChessBoard
          fen={phase === 'revealed' ? replayFull(puzzle) : fen}
          orientation={turn}
          interactive={phase === 'play'}
          lastMove={last}
          checkSquare={check}
          onMove={onMove}
          labels={{ board: t('board.label'), promote: t('board.promote'), cancel: t('board.cancel') }}
        />
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5" data-testid="puzzle-panel">
          <div className="text-sm font-bold text-gold-soft">
            {puzzle.id.toUpperCase()} · {t('puzzles.level')} {puzzle.level}{prev?.solved ? ' · ✔' : ''}
          </div>
          <p className="text-lg font-bold" data-testid="puzzle-prompt">{t(turn === 'w' ? 'puzzles.yourTurnW' : ('puzzles.yourTurnB' as TKey))}</p>
          {wrong && phase === 'play' && <p role="alert" data-testid="puzzle-wrong" className="rounded-lg bg-danger/15 px-3 py-2 font-semibold text-danger">{t('puzzles.wrong')}</p>}
          {partial && phase === 'play' && <p data-testid="puzzle-partial" className="rounded-lg bg-green/20 px-3 py-2 font-semibold">{t('puzzles.partial')}</p>}
          {hints >= 1 && phase === 'play' && <p data-testid="puzzle-hint1" className="rounded-lg bg-gold/15 px-3 py-2 text-gold-soft">💡 {pick(puzzle.hint1, lang)}</p>}
          {hints >= 2 && phase === 'play' && <p data-testid="puzzle-hint2" className="rounded-lg bg-gold/15 px-3 py-2 text-gold-soft">💡 {pick(puzzle.hint2, lang)}</p>}
          {phase !== 'play' && (
            <div className="space-y-2 rounded-lg bg-green/20 px-3 py-3" data-testid="puzzle-result">
              <p className="font-bold">{phase === 'solved' ? t('puzzles.correct') : t('puzzles.solution')}</p>
              <p className="font-mono text-sm" data-testid="puzzle-solution">{puzzle.line.join(' ')}</p>
              <p className="text-sm leading-relaxed">{pick(puzzle.why, lang)}</p>
              {phase === 'revealed' && <p className="text-xs text-muted">{t('puzzles.helped')}</p>}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {phase === 'play' && (
              <>
                <button className={btn} disabled={hints >= 2} onClick={() => setHints((h) => h + 1)} data-testid="puzzle-hint-btn">💡 {t('puzzles.hint')} {hints}/2</button>
                <button className={btn} onClick={reveal} data-testid="puzzle-reveal">{t('puzzles.reveal')}</button>
              </>
            )}
            {phase !== 'play' && (
              <>
                <button className={btn} onClick={onRetry} data-testid="puzzle-retry">{t('puzzles.retry')}</button>
                {next && <button className={primary} onClick={() => nav(`/puzzles/${next.id}`)} data-testid="puzzle-next">{t('puzzles.next')} ›</button>}
              </>
            )}
          </div>
          <div className="text-xs text-muted">
            {mistakes} {t('puzzles.mistakes')} · {hints} {t('puzzles.hintsUsed')}
            {prev?.bestTimeMs != null && ` · ${t('puzzles.best')} ${Math.round(prev.bestTimeMs / 1000)}s`}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Position finale de la ligne du moteur (affichée quand on montre la solution). */
function replayFull(p: Puzzle): string {
  const c = new Chess(p.fen)
  for (const m of p.line.slice(0, p.solution.length)) c.move(m)
  return c.fen()
}
