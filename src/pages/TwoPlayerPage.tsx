import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type PieceSymbol, type Square } from 'chess.js'
import ChessBoard from '../components/ChessBoard'
import { checkSquare, exportPgn, goTo, lastMoveOf, newGame, playMove, statusOf, type GameState } from '../chess/game'
import { flagResult, format, newClock, pause, press, resume, tick, type Clock } from '../chess/clock'
import { useSettings, type TKey } from '../state/settings'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'

const PRESETS: { id: string; base: number; inc: number; label?: TKey }[] = [
  { id: 'none', base: 0, inc: 0, label: 'two.none' },
  { id: '3+2', base: 180, inc: 2 }, { id: '5+0', base: 300, inc: 0 }, { id: '10+0', base: 600, inc: 0 },
  { id: '15+10', base: 900, inc: 10 }, { id: '30+0', base: 1800, inc: 0 },
]

export default function TwoPlayerPage() {
  const { t } = useSettings()
  const [cfg, setCfg] = useState<{ preset: string; rotate: boolean } | null>(null)
  const [setup, setSetup] = useState({ preset: '10+0', rotate: false })
  if (cfg) return <Match key={cfg.preset + String(cfg.rotate)} cfg={cfg} onExit={() => setCfg(null)} />
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="rounded-3xl border border-line bg-gradient-to-br from-green/30 via-surface to-surface p-6">
        <h2 className="text-2xl font-extrabold">{t('nav.twoPlayers')}</h2>
        <p className="mt-1 text-muted">{t('two.intro')}</p>
      </header>
      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <div className="mb-2 font-bold">{t('two.time')}</div>
          <div className="flex flex-wrap gap-2" role="group">
            {PRESETS.map((p) => (
              <button key={p.id} data-preset={p.id} aria-pressed={setup.preset === p.id} onClick={() => setSetup({ ...setup, preset: p.id })}
                className={`${btn} ${setup.preset === p.id ? 'border-gold text-gold-soft' : ''}`}>
                {p.label ? t(p.label) : p.id}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{t('two.clockStarts')}</p>
        </div>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" checked={setup.rotate} onChange={(e) => setSetup({ ...setup, rotate: e.target.checked })} data-testid="two-rotate" /> {t('two.rotate')}
        </label>
        <button className={primary} onClick={() => setCfg(setup)} data-testid="two-start">{t('two.start')}</button>
      </section>
    </div>
  )
}

function Match({ cfg, onExit }: { cfg: { preset: string; rotate: boolean }; onExit: () => void }) {
  const { t } = useSettings()
  const preset = PRESETS.find((p) => p.id === cfg.preset) ?? PRESETS[0]
  const timed = preset.base > 0
  const [game, setGame] = useState<GameState>(newGame())
  const [clock, setClock] = useState<Clock>(() => newClock(preset.base * 1000, preset.inc * 1000))
  const [now, setNow] = useState(0)
  const [ended, setEnded] = useState<null | { kind: 'resign' | 'draw'; loser?: 'w' | 'b' }>(null)
  const [paused, setPaused] = useState(false)
  const clockRef = useRef(clock)
  useEffect(() => { clockRef.current = clock }, [clock])

  const chess = useMemo(() => {
    const c = new Chess(game.startFen)
    for (let i = 0; i < game.ply; i++) c.move(game.moves[i])
    return c
  }, [game])
  const turn = chess.turn()
  const status = statusOf(game)
  const live = game.ply === game.moves.length

  // rafraîchissement de l'affichage + détection de la chute du drapeau
  useEffect(() => {
    if (!timed) return
    const id = window.setInterval(() => {
      const t2 = tick(clockRef.current, Date.now())
      setNow(Date.now())
      if (t2 !== clockRef.current) setClock(t2)
    }, 100)
    return () => window.clearInterval(id)
  }, [timed])

  const shown = timed && clock.running ? tick(clock, now || Date.now()) : clock
  const flagged = shown.flagged
  const flagOutcome = flagged ? flagResult(chess, flagged) : null
  const over = status.kind !== 'playing' || ended !== null || flagged !== null

  const verdict: string | null = ended?.kind === 'resign'
    ? `${t(ended.loser === 'w' ? 'two.white' : 'two.black')} ${t('two.resigned')} — ${t(ended.loser === 'w' ? 'two.blackWins' : 'two.whiteWins')}`
    : ended?.kind === 'draw' ? t('two.agreedDraw')
    : flagOutcome === 'draw' ? t('two.timeoutDraw')
    : flagOutcome ? `${t('two.timeout')} — ${t(flagOutcome === 'w' ? 'two.whiteWins' : 'two.blackWins')}`
    : status.kind === 'checkmate' ? t(status.winner === 'w' ? 'status.mateWhite' : 'status.mateBlack')
    : status.kind === 'stalemate' ? t('status.stalemate')
    : status.kind === 'draw' ? t('status.drawOther') : null

  const onMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    if (over || !live || paused) return false
    const next = playMove(game, from, to, promotion)
    if (!next) return false
    if (timed) {
      const stamp = Date.now()
      const nextChess = new Chess(next.startFen)
      for (const m of next.moves) nextChess.move(m)
      // la partie est finie (mat, pat…) : on arrête la pendule
      const c2 = press(clock, turn, stamp)
      setClock(nextChess.isGameOver() ? { ...c2, running: null } : c2)
    }
    setGame(next)
    return true
  }

  const undo = () => {
    if (game.moves.length === 0 || (over && !status.kind)) return
    const moves = game.moves.slice(0, -1)
    setGame({ ...game, moves, ply: moves.length })
    if (timed && clock.running) setClock({ ...clock, running: moves.length === 0 ? null : (turn === 'w' ? 'b' : 'w'), lastTick: Date.now() })
  }
  const togglePause = () => {
    if (!timed || over || game.moves.length === 0) return
    const stamp = Date.now()
    if (paused) { setClock(resume(clock, turn, stamp)); setPaused(false) }
    else { setClock(pause(clock, stamp)); setPaused(true) }
  }

  const orientation: 'w' | 'b' = cfg.rotate && !over ? turn : 'w'
  const top = orientation === 'w' ? 'b' : 'w', bottom = orientation
  const ClockBox = ({ side }: { side: 'w' | 'b' }) => {
    const ms = side === 'w' ? shown.white : shown.black
    const active = !over && turn === side
    return (
      <div className={`flex items-center justify-between rounded-xl border px-4 py-2 ${active ? 'border-gold bg-gold/15' : 'border-line bg-surface'}`} data-clock={side}>
        <span className="font-bold">{t(side === 'w' ? 'two.white' : 'two.black')}{active ? ' ●' : ''}</span>
        {timed && <span className={`font-mono text-2xl font-extrabold ${ms < 20_000 ? 'text-danger' : ''}`} dir="ltr" data-testid={`clock-${side}`}>{format(ms)}</span>}
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-2">
        <ClockBox side={top} />
        <ChessBoard
          fen={chess.fen()}
          orientation={orientation}
          interactive={!over && live && !paused}
          lastMove={lastMoveOf(game)}
          checkSquare={checkSquare(game)}
          onMove={onMove}
          labels={{ board: t('board.label'), promote: t('board.promote'), cancel: t('board.cancel') }}
        />
        <ClockBox side={bottom} />
      </div>
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-5" data-testid="two-panel">
        <p className="min-h-6 font-bold" data-testid="two-status">
          {verdict ?? t(turn === 'w' ? 'status.turnWhite' : 'status.turnBlack')}
          {paused && !over ? ` — ⏸` : ''}
        </p>
        {status.kind === 'playing' && status.check && !over && <p className="text-sm font-semibold text-danger">{t('status.check')}</p>}
        <div className="flex flex-wrap gap-2">
          {timed && <button className={btn} onClick={togglePause} disabled={over || game.moves.length === 0} data-testid="two-pause">{paused ? `▶ ${t('two.resume')}` : `⏸ ${t('two.pause')}`}</button>}
          <button className={btn} onClick={undo} disabled={game.moves.length === 0 || ended !== null || flagged !== null} data-testid="two-undo">↶ {t('two.undo')}</button>
          {!over && <button className={btn} onClick={() => setEnded({ kind: 'draw' })} data-testid="two-draw">½ {t('two.draw')}</button>}
          {!over && <button className={btn} onClick={() => setEnded({ kind: 'resign', loser: 'w' })} data-testid="two-resign-w">🏳 {t('two.white')}</button>}
          {!over && <button className={btn} onClick={() => setEnded({ kind: 'resign', loser: 'b' })} data-testid="two-resign-b">🏳 {t('two.black')}</button>}
          <button className={primary} onClick={onExit} data-testid="two-new">{t('two.newGame')}</button>
        </div>
        <div className="max-h-56 overflow-y-auto text-sm" data-testid="two-moves">
          {Array.from({ length: Math.ceil(game.moves.length / 2) }, (_, i) => (
            <span key={i} className="me-3 inline-block font-mono">
              <span className="text-muted">{i + 1}.</span>{' '}
              <button onClick={() => setGame(goTo(game, 2 * i + 1))}>{game.moves[2 * i]}</button>{' '}
              {game.moves[2 * i + 1] && <button onClick={() => setGame(goTo(game, 2 * i + 2))}>{game.moves[2 * i + 1]}</button>}
            </span>
          ))}
        </div>
        {game.moves.length > 0 && (
          <button className={btn} onClick={() => void navigator.clipboard?.writeText(exportPgn(game, { Event: 'Chess Academy' }))}>{t('board.copy')} PGN</button>
        )}
      </div>
    </div>
  )
}
