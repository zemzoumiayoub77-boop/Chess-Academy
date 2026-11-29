import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type PieceSymbol, type Square } from 'chess.js'
import ChessBoard, { type Arrow } from '../components/ChessBoard'
import { checkSquare, exportPgn, goTo, lastMoveOf, newGame, playMove, statusOf, type GameState } from '../chess/game'
import { LEVELS } from '../engine/levels'
import { UciEngine, toCp, uciToMove } from '../engine/uci'
import { getComputerGames, saveComputerGame, type ComputerGame } from '../storage/db'
import { useSettings, type TKey } from '../state/settings'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'
const SAVE_KEY = 'chess-academy.computer.game'

interface Saved { game: GameState; player: 'w' | 'b'; level: number; hints: number; resigned: boolean; saved: boolean }

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Saved
    // on rejoue pour s'assurer que la sauvegarde est valide (jamais de coup illégal)
    statusOf(s.game)
    return s
  } catch {
    return null
  }
}
function persist(s: Saved | null) {
  try {
    if (s) localStorage.setItem(SAVE_KEY, JSON.stringify(s)); else localStorage.removeItem(SAVE_KEY)
  } catch { /* stockage indisponible : pas d'autosauvegarde */ }
}

/** Moteur partagé par la page : créé à l'ouverture, arrêté à la fermeture. */
function useEngine() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const ref = useRef<UciEngine | null>(null)
  useEffect(() => {
    let alive = true
    try {
      const e = new UciEngine()
      ref.current = e
      e.ready.then(() => alive && setState('ready'), () => alive && setState('error'))
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState('error')
    }
    return () => { alive = false; ref.current?.terminate(); ref.current = null }
  }, [])
  return { engine: ref, state }
}

type Grade = 'best' | 'inaccuracy' | 'mistake' | 'blunder'
interface Review { loss: number[]; best: string[]; grade: Grade[]; done: boolean }
const gradeOf = (loss: number): Grade => (loss < 50 ? 'best' : loss < 120 ? 'inaccuracy' : loss < 250 ? 'mistake' : 'blunder')
const GRADE_STYLE: Record<Grade, string> = { best: 'text-green-strong', inaccuracy: 'text-gold-soft', mistake: 'text-orange-400', blunder: 'text-danger' }
const GRADE_MARK: Record<Grade, string> = { best: '✓', inaccuracy: '?!', mistake: '?', blunder: '??' }

export default function ComputerPage() {
  const { t, profileId } = useSettings()
  const { engine, state } = useEngine()
  const [saved] = useState<Saved | null>(() => loadSaved())
  const [session, setSession] = useState<Saved | null>(null)
  const [setup, setSetup] = useState<{ color: 'w' | 'b' | 'r'; level: number }>({ color: 'w', level: 3 })
  const [past, setPast] = useState<ComputerGame[]>([])
  useEffect(() => {
    // Lecture asynchrone d'IndexedDB : synchronisation avec un système externe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void getComputerGames(profileId).then(setPast)
  }, [session, profileId])

  const start = () => {
    const player = setup.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : setup.color
    const s: Saved = { game: newGame(), player, level: setup.level, hints: 0, resigned: false, saved: false }
    persist(s); setSession(s)
  }

  if (session) {
    return <Game key={session.game.startFen + session.player + session.level} init={session} engine={engine} engineState={state}
      onExit={() => { persist(null); setSession(null) }} />
  }
  const wins = past.filter((g) => g.result === 'win').length
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="rounded-3xl border border-line bg-gradient-to-br from-green/30 via-surface to-surface p-6">
        <h2 className="text-2xl font-extrabold">{t('nav.computer')}</h2>
        <p className="mt-1 text-muted">{t('computer.intro')}</p>
        <p className="mt-2 text-xs text-muted">{t('computer.engineInfo')}</p>
      </header>
      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <div className="mb-2 font-bold">{t('computer.color')}</div>
          <div className="flex flex-wrap gap-2" role="group">
            {(['w', 'b', 'r'] as const).map((c) => (
              <button key={c} data-color={c} aria-pressed={setup.color === c} onClick={() => setSetup({ ...setup, color: c })}
                className={`${btn} ${setup.color === c ? 'border-gold text-gold-soft' : ''}`}>
                {t(c === 'w' ? 'computer.white' : c === 'b' ? 'computer.black' : 'computer.random')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 font-bold">{t('computer.level')}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group">
            {LEVELS.map((l) => (
              <button key={l.id} data-level={l.id} aria-pressed={setup.level === l.id} onClick={() => setSetup({ ...setup, level: l.id })}
                className={`${btn} text-sm ${setup.level === l.id ? 'border-gold text-gold-soft' : ''}`}>
                {l.id} · {t(`computer.level${l.id}` as TKey)}
              </button>
            ))}
          </div>
        </div>
        {state === 'loading' && <p className="text-sm text-muted" data-testid="engine-status">{t('computer.loading')}</p>}
        {state === 'error' && <p role="alert" className="text-sm font-semibold text-danger" data-testid="engine-status">{t('computer.error')}</p>}
        {state === 'ready' && <p className="text-sm text-green-strong" data-testid="engine-status">✔ Stockfish</p>}
        <div className="flex flex-wrap gap-2">
          <button className={primary} disabled={state !== 'ready'} onClick={start} data-testid="computer-start">{t('computer.start')}</button>
          {saved && saved.game.moves.length > 0 && !saved.saved && (
            <button className={btn} disabled={state !== 'ready'} onClick={() => setSession(saved)} data-testid="computer-resume">{t('computer.resume')}</button>
          )}
        </div>
        <p className="text-sm text-muted" data-testid="computer-record">{past.length} {t('computer.games')} · {wins} ✔</p>
      </section>
    </div>
  )
}

function Game({ init, engine, engineState, onExit }: {
  init: Saved; engine: React.RefObject<UciEngine | null>; engineState: 'loading' | 'ready' | 'error'; onExit: () => void
}) {
  const { t } = useSettings()
  const [game, setGame] = useState<GameState>(init.game)
  const [resigned, setResigned] = useState(init.resigned)
  const [hints, setHints] = useState(init.hints)
  const [thinking, setThinking] = useState(false)
  const [hint, setHint] = useState<Arrow | null>(null)
  const [review, setReview] = useState<Review | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const archived = useRef(init.saved)
  const { player, level } = init

  const live = game.ply === game.moves.length
  const status = useMemo(() => statusOf(game), [game])
  const chess = useMemo(() => {
    const c = new Chess(game.startFen)
    for (let i = 0; i < game.ply; i++) c.move(game.moves[i])
    return c
  }, [game])
  const fen = chess.fen()
  const turn = chess.turn()
  const over = resigned || status.kind !== 'playing'
  const result: ComputerGame['result'] | null = resigned ? 'resigned'
    : status.kind === 'checkmate' ? (status.winner === player ? 'win' : 'loss')
    : status.kind === 'playing' ? null : 'draw'

  // autosauvegarde à chaque coup
  useEffect(() => { persist({ game, player, level, hints, resigned, saved: archived.current }) }, [game, player, level, hints, resigned])

  // archivage unique en fin de partie (IndexedDB)
  useEffect(() => {
    if (result && !archived.current && game.moves.length > 0) {
      archived.current = true
      void saveComputerGame({ level, playerColor: player, result, startFen: game.startFen, moves: game.moves })
      persist({ game, player, level, hints, resigned, saved: true })
    }
  }, [result, game, level, player, hints, resigned])

  // coup de l'ordinateur
  useEffect(() => {
    const e = engine.current
    if (!e || engineState !== 'ready' || over || !live || turn === player) return
    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThinking(true); setHint(null)
    e.play(fen, level).then((r) => {
      if (cancelled) return
      setGame((g) => {
        if (g.moves.length !== game.moves.length) return g
        const m = uciToMove(r.best)
        return playMove(g, m.from as Square, m.to as Square, m.promotion as PieceSymbol | undefined) ?? g
      })
    }).finally(() => { if (!cancelled) setThinking(false) })
    return () => { cancelled = true; e.stop(); setThinking(false) }
  }, [fen, over, live, turn, player, level, engineState, engine, game.moves.length])

  const onMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    if (over || !live || turn !== player) return false
    const next = playMove(game, from, to, promotion)
    if (!next) return false
    setGame(next); setHint(null); setReview(null)
    return true
  }

  const takeBack = () => {
    if (game.ply === 0 || resigned) return
    // si c'est à toi de jouer : annule ton coup + la réponse ; si l'ordinateur réfléchit : annule seulement ton coup
    const remove = turn === player ? Math.min(2, game.moves.length) : 1
    const moves = game.moves.slice(0, game.moves.length - remove)
    setGame({ ...game, moves, ply: moves.length }); setHint(null); setReview(null)
    archived.current = false
  }

  const suggest = async () => {
    const e = engine.current
    if (!e || over || turn !== player || !live) return
    setHint(null)
    const r = await e.search(fen, { depth: 12 })
    const m = uciToMove(r.best)
    setHint({ from: m.from as Square, to: m.to as Square, color: '#3fa56b' })
    setHints((h) => h + 1)
  }

  const runReview = useCallback(async () => {
    const e = engine.current
    if (!e) return
    setReviewing(true)
    const c = new Chess(game.startFen)
    const fens = [c.fen()]
    for (const m of game.moves) { c.move(m); fens.push(c.fen()) }
    const stm: number[] = [], best: string[] = []
    for (const f of fens) {
      if (new Chess(f).isGameOver()) { stm.push(new Chess(f).isCheckmate() ? -10000 : 0); best.push(''); continue }
      const r = await e.search(f, { depth: 10 })
      stm.push(Math.max(-1000, Math.min(1000, toCp(r.lines[1]))))
      best.push(r.best)
    }
    const loss = game.moves.map((_, i) => Math.max(0, stm[i] - -Math.max(-1000, Math.min(1000, stm[i + 1]))))
    setReview({ loss, best, grade: loss.map(gradeOf), done: true })
    setReviewing(false)
  }, [engine, game.moves, game.startFen])

  const betterSan = (i: number): string | null => {
    if (!review || !review.best[i] || review.grade[i] === 'best') return null
    try {
      const c = new Chess(game.startFen)
      for (let k = 0; k < i; k++) c.move(game.moves[k])
      const m = uciToMove(review.best[i])
      return c.move({ from: m.from, to: m.to, promotion: m.promotion }).san
    } catch { return null }
  }

  const last = lastMoveOf(game)
  const rows: { n: number; w?: number; b?: number }[] = []
  const startsBlack = game.startFen.split(' ')[1] === 'b'
  game.moves.forEach((_, i) => {
    const idx = startsBlack ? i + 1 : i
    const n = Math.floor(idx / 2) + 1
    let row = rows.find((r) => r.n === n)
    if (!row) { row = { n }; rows.push(row) }
    if (idx % 2 === 0) row.w = i; else row.b = i
  })
  const cell = (i?: number) => i === undefined ? <span /> : (
    <button onClick={() => setGame(goTo(game, i + 1))} data-ply={i + 1}
      className={`rounded px-1.5 py-0.5 text-start font-mono hover:bg-surface-2 ${game.ply === i + 1 ? 'bg-gold/20 font-bold' : ''}`}>
      {game.moves[i]}
      {review && <span className={`ms-1 text-xs ${GRADE_STYLE[review.grade[i]]}`} title={t(`computer.${review.grade[i]}` as TKey)}>{GRADE_MARK[review.grade[i]]}</span>}
    </button>
  )
  const mine = review ? game.moves.map((_, i) => i).filter((i) => (startsBlack ? (i + 1) % 2 === 0 : i % 2 === 0) === (player === 'w')) : []
  const counts = (g: Grade) => mine.filter((i) => review!.grade[i] === g).length

  return (
    <div className="space-y-4">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ChessBoard
          fen={fen}
          orientation={player}
          interactive={!over && live && turn === player}
          lastMove={last}
          checkSquare={checkSquare(game)}
          arrows={hint ? [hint] : []}
          onMove={onMove}
          labels={{ board: t('board.label'), promote: t('board.promote'), cancel: t('board.cancel') }}
        />
        <div className="space-y-3 rounded-2xl border border-line bg-surface p-5" data-testid="computer-panel">
          <div className="text-sm font-bold text-gold-soft">
            {t('computer.level')} {level} · {t(`computer.level${level}` as TKey)} · {t('computer.yourSide')}: {t(player === 'w' ? 'computer.white' : 'computer.black')}
          </div>
          <p className="min-h-6 font-bold" data-testid="computer-status">
            {result
              ? t(`computer.${result === 'win' ? 'win' : result === 'loss' ? 'loss' : result}` as TKey)
              : !live ? '…' : thinking ? t('computer.thinking') : turn === player ? t('computer.yourTurn') : '…'}
          </p>
          {status.kind === 'checkmate' && <p className="text-sm text-muted">{t(status.winner === 'w' ? 'status.mateWhite' : 'status.mateBlack')}</p>}
          {status.kind === 'stalemate' && <p className="text-sm text-muted">{t('status.stalemate')}</p>}
          {status.kind === 'draw' && <p className="text-sm text-muted">{t('status.drawOther')}</p>}
          {status.kind === 'playing' && status.check && !resigned && <p className="text-sm font-semibold text-danger">{t('status.check')}</p>}
          <div className="flex flex-wrap gap-2">
            {!over && <button className={btn} onClick={suggest} disabled={thinking || turn !== player || !live} data-testid="computer-hint">💡 {t('computer.hint')}</button>}
            <button className={btn} onClick={takeBack} disabled={game.moves.length === 0 || resigned} data-testid="computer-undo">↶ {t('computer.undo')}</button>
            {!over && <button className={btn} onClick={() => setResigned(true)} data-testid="computer-resign">{t('computer.resign')}</button>}
            {game.moves.length > 0 && (
              <button className={btn} onClick={runReview} disabled={reviewing} data-testid="computer-review">
                {reviewing ? t('computer.reviewing') : t('computer.review')}
              </button>
            )}
            {!live && <button className={btn} onClick={() => setGame(goTo(game, game.moves.length))}>{t('computer.backToGame')}</button>}
            <button className={primary} onClick={onExit} data-testid="computer-new">{t('computer.newGame')}</button>
          </div>
          {review && (
            <div className="rounded-lg bg-surface-2 p-3 text-sm" data-testid="computer-review-summary">
              <span className="me-3 text-green-strong">✓ {counts('best')}</span>
              <span className="me-3 text-gold-soft">?! {counts('inaccuracy')}</span>
              <span className="me-3 text-orange-400">? {counts('mistake')}</span>
              <span className="text-danger">?? {counts('blunder')}</span>
            </div>
          )}
          <div>
            <div className="mb-1 text-sm font-bold">{t('computer.moves')}</div>
            <div className="grid max-h-56 grid-cols-[2rem_1fr_1fr] gap-x-1 overflow-y-auto text-sm" data-testid="computer-moves">
              {rows.map((r) => (
                <div key={r.n} className="contents">
                  <span className="text-muted">{r.n}.</span>{cell(r.w)}{cell(r.b)}
                </div>
              ))}
            </div>
            {review && game.moves.map((_, i) => betterSan(i) && mine.includes(i) && review.grade[i] !== 'inaccuracy' ? (
              <div key={i} className="mt-1 text-xs text-muted">{game.moves[i]} {GRADE_MARK[review.grade[i]]} — {t('computer.better')} <b className="font-mono">{betterSan(i)}</b></div>
            ) : null)}
          </div>
          <div className="text-xs text-muted">{hints} {t('computer.hintsUsed')}</div>
          {game.moves.length > 0 && (
            <button className={btn} onClick={() => void navigator.clipboard?.writeText(exportPgn(game, { Event: 'Chess Academy', White: player === 'w' ? 'Élève' : 'Stockfish', Black: player === 'b' ? 'Élève' : 'Stockfish' }))}>
              {t('board.copy')} PGN
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
