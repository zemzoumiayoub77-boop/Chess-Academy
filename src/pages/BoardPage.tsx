import { useEffect, useMemo, useRef, useState } from 'react'
import type { PieceSymbol, Square } from 'chess.js'
import Icon from '../components/Icon'
import ChessBoard, { type Arrow, type SquareMark } from '../components/ChessBoard'
import {
  checkSquare, exportPgn, fenAt, goTo, lastMoveOf, loadFen, loadPgn, newGame, playMove,
  redo, reset, statusOf, undo, START_FEN, type GameState,
} from '../chess/game'
import { useSettings, type TKey } from '../state/settings'

const COLORS = ['#3fa56b', '#e0645a', '#4a90d9', '#e6b800']

const btn =
  'rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const toggle = (on: boolean) =>
  `rounded-xl border px-3 py-2 text-sm font-semibold transition ${on ? 'border-gold bg-green text-white' : 'border-line bg-surface-2 hover:border-gold'}`

export default function BoardPage() {
  const { t } = useSettings()
  const [game, setGame] = useState<GameState>(() => newGame())
  const [flipped, setFlipped] = useState(false)
  const [coords, setCoords] = useState(true)
  const [teaching, setTeaching] = useState(false)
  const [annotate, setAnnotate] = useState(false)
  const [color, setColor] = useState(COLORS[0])
  const [arrows, setArrows] = useState<Arrow[]>([])
  const [marks, setMarks] = useState<SquareMark[]>([])
  const [fenText, setFenText] = useState(START_FEN)
  const [pgnText, setPgnText] = useState('')
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const fen = useMemo(() => fenAt(game), [game])
  const status = useMemo(() => statusOf(game), [game])
  const last = useMemo(() => lastMoveOf(game), [game])
  const kingInCheck = useMemo(() => checkSquare(game), [game])

  // Les annotations appartiennent à une position : on les efface quand elle change.
  const [annFen, setAnnFen] = useState(fen)
  if (annFen !== fen) {
    setAnnFen(fen)
    setArrows([])
    setMarks([])
  }

  const statusText = (): { text: string; tone: 'info' | 'alert' | 'end' } => {
    switch (status.kind) {
      case 'checkmate':
        return { text: t(status.winner === 'w' ? 'status.mateWhite' : 'status.mateBlack'), tone: 'end' }
      case 'stalemate':
        return { text: t('status.stalemate'), tone: 'end' }
      case 'draw': {
        const k: Record<string, TKey> = {
          insufficient: 'status.drawInsufficient', threefold: 'status.drawThreefold',
          fifty: 'status.drawFifty', other: 'status.drawOther',
        }
        return { text: t(k[status.reason]), tone: 'end' }
      }
      default:
        return status.check
          ? { text: `${t('status.check')} · ${t(status.turn === 'w' ? 'status.turnWhite' : 'status.turnBlack')}`, tone: 'alert' }
          : { text: t(status.turn === 'w' ? 'status.turnWhite' : 'status.turnBlack'), tone: 'info' }
    }
  }
  const st = statusText()

  const handleMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    const next = playMove(game, from, to, promotion)
    if (!next) return false
    setGame(next)
    setFenText(fenAt(next))
    return true
  }

  const go = (s: GameState) => {
    setGame(s)
    setFenText(fenAt(s))
  }

  const toggleArrow = (from: Square, to: Square) =>
    setArrows((a) => {
      const i = a.findIndex((x) => x.from === from && x.to === to && x.color === color)
      return i >= 0 ? a.filter((_, j) => j !== i) : [...a, { from, to, color }]
    })
  const toggleMark = (square: Square) =>
    setMarks((m) => {
      const i = m.findIndex((x) => x.square === square && x.color === color)
      return i >= 0 ? m.filter((_, j) => j !== i) : [...m.filter((x) => x.square !== square), { square, color }]
    })

  const onLoadFen = () => {
    const r = loadFen(fenText)
    if (r.ok) {
      go(r.state)
      setMessage({ text: t('board.fenOk'), ok: true })
    } else setMessage({ text: t('board.fenError'), ok: false })
  }
  const onLoadPgn = () => {
    const r = loadPgn(pgnText)
    if (r.ok) {
      go(r.state)
      setMessage({ text: t('board.pgnOk'), ok: true })
    } else setMessage({ text: t('board.pgnError'), ok: false })
  }
  const onExportPgn = () => {
    const pgn = exportPgn(game, { Event: 'Chess Academy', Site: 'Collège Al Khawarizmi' })
    setPgnText(pgn)
    return pgn
  }
  const onDownload = () => {
    const pgn = onExportPgn()
    const url = URL.createObjectURL(new Blob([pgn], { type: 'application/x-chess-pgn' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'partie.pgn'
    a.click()
    URL.revokeObjectURL(url)
  }
  const onCopy = async () => {
    const pgn = onExportPgn()
    try {
      await navigator.clipboard.writeText(pgn)
      setMessage({ text: t('board.copied'), ok: true })
    } catch {
      setMessage({ text: pgn, ok: true })
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await wrapRef.current?.requestFullscreen()
    } catch {
      /* plein écran refusé par le navigateur */
    }
  }
  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Raccourcis clavier pour projeter un cours : flèches = coup précédent / suivant.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return
      if (e.key === 'ArrowLeft') go(undo(game))
      else if (e.key === 'ArrowRight') go(redo(game))
      else if (e.key === 'Home') go(goTo(game, 0))
      else if (e.key === 'End') go(goTo(game, game.moves.length))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pairs: { n: number; w: string; b?: string; wi: number; bi: number }[] = []
  const firstBlack = game.startFen.split(' ')[1] === 'b'
  const startNum = Number(game.startFen.split(' ')[5]) || 1
  const sans = firstBlack ? ['…', ...game.moves] : game.moves
  for (let i = 0; i < sans.length; i += 2) {
    pairs.push({ n: startNum + i / 2, w: sans[i], b: sans[i + 1], wi: i + 1 - (firstBlack ? 1 : 0), bi: i + 2 - (firstBlack ? 1 : 0) })
  }

  const tone = { info: 'border-line bg-surface', alert: 'border-danger bg-danger/15 text-danger', end: 'border-gold bg-gold/15 text-gold-soft' }[st.tone]
  const card = 'rounded-2xl border border-line bg-surface p-4'

  return (
    <div ref={wrapRef} className={`${fullscreen ? 'overflow-auto bg-bg p-4' : ''}`}>
      <div className={`grid gap-5 ${fullscreen ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : 'lg:grid-cols-[minmax(0,1fr)_380px]'}`}>
        <div className="space-y-3">
          <div role="status" aria-live="polite" className={`rounded-xl border px-4 py-2 text-center font-bold ${tone}`}>
            {st.text}
          </div>

          <ChessBoard
            fen={fen}
            orientation={flipped ? 'b' : 'w'}
            interactive={status.kind === 'playing' && !teaching}
            demo={teaching}
            annotate={annotate}
            lastMove={last}
            checkSquare={kingInCheck}
            arrows={arrows}
            marks={marks}
            showCoordinates={coords}
            onMove={handleMove}
            onArrow={toggleArrow}
            onMark={toggleMark}
            labels={{ board: t('board.label'), promote: t('board.promote'), cancel: t('board.cancel') }}
          />

          <div className="flex flex-wrap justify-center gap-2">
            <button className={btn} onClick={() => go(goTo(game, 0))} disabled={game.ply === 0} aria-label={t('board.first')} title={t('board.first')}>⏮</button>
            <button className={btn} onClick={() => go(undo(game))} disabled={game.ply === 0} aria-label={t('board.undo')} title={t('board.undo')}>◀ {t('board.undo')}</button>
            <button className={btn} onClick={() => go(redo(game))} disabled={game.ply >= game.moves.length} aria-label={t('board.redo')} title={t('board.redo')}>{t('board.redo')} ▶</button>
            <button className={btn} onClick={() => go(goTo(game, game.moves.length))} disabled={game.ply >= game.moves.length} aria-label={t('board.last')} title={t('board.last')}>⏭</button>
            <button className={btn} onClick={() => setFlipped((f) => !f)}>⇅ {t('board.flip')}</button>
            <button className={btn} onClick={() => go(reset(game))}>↺ {t('board.reset')}</button>
          </div>
        </div>

        <div className="space-y-4">
          <section className={card}>
            <div className="flex flex-wrap gap-2">
              <button className={toggle(teaching)} aria-pressed={teaching} onClick={() => setTeaching((v) => !v)}>
                <Icon name="teacher" className="me-1.5 h-5 w-5 align-[-0.2em]" />{t('board.teaching')}
              </button>
              <button className={toggle(annotate)} aria-pressed={annotate} onClick={() => setAnnotate((v) => !v)}>
                ✏ {t('board.annotate')}
              </button>
              <button className={toggle(coords)} aria-pressed={coords} onClick={() => setCoords((v) => !v)}>
                a1 {t('board.coordinates')}
              </button>
              <button className={btn} onClick={toggleFullscreen}>
                ⛶ {t(fullscreen ? 'board.exitFullscreen' : 'board.fullscreen')}
              </button>
            </div>
            {teaching && <p className="mt-3 text-sm text-muted">{t('board.teachingHint')}</p>}
            {annotate && (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-muted">{t('board.annotateHint')}</p>
                <div className="flex items-center gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      aria-label={c}
                      aria-pressed={color === c}
                      className={`h-8 w-8 rounded-full border-2 ${color === c ? 'border-white ring-2 ring-gold' : 'border-transparent'}`}
                      style={{ background: c }}
                    />
                  ))}
                  <button className={`${btn} ms-auto`} onClick={() => { setArrows([]); setMarks([]) }}>
                    {t('board.clearAnnotations')}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className={card}>
            <h2 className="mb-2 font-extrabold text-gold-soft">{t('board.history')}</h2>
            {game.moves.length === 0 ? (
              <p className="text-sm text-muted">{t('board.historyEmpty')}</p>
            ) : (
              <ol className="max-h-56 overflow-y-auto font-mono text-sm" dir="ltr">
                {pairs.map((p) => (
                  <li key={p.n} className="flex items-center gap-1 py-0.5">
                    <span className="w-8 text-muted">{p.n}.</span>
                    <button className={`min-w-16 rounded px-2 py-0.5 text-start ${game.ply === p.wi ? 'bg-green text-white' : 'hover:bg-surface-2'}`} onClick={() => go(goTo(game, p.wi))} disabled={p.w === '…'}>
                      {p.w}
                    </button>
                    {p.b && (
                      <button className={`min-w-16 rounded px-2 py-0.5 text-start ${game.ply === p.bi ? 'bg-green text-white' : 'hover:bg-surface-2'}`} onClick={() => go(goTo(game, p.bi))}>
                        {p.b}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={card}>
            <label className="mb-1 block font-extrabold text-gold-soft" htmlFor="fen">{t('board.fen')}</label>
            <input id="fen" dir="ltr" value={fenText} onChange={(e) => setFenText(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs" spellCheck={false} />
            <button className={`${btn} mt-2`} onClick={onLoadFen}>{t('board.loadFen')}</button>

            <label className="mb-1 mt-4 block font-extrabold text-gold-soft" htmlFor="pgn">{t('board.pgn')}</label>
            <textarea id="pgn" dir="ltr" rows={4} value={pgnText} onChange={(e) => setPgnText(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs" spellCheck={false} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={btn} onClick={onLoadPgn}>{t('board.loadPgn')}</button>
              <button className={btn} onClick={onExportPgn}>{t('board.exportPgn')}</button>
              <button className={btn} onClick={onCopy}>{t('board.copy')}</button>
              <button className={btn} onClick={onDownload}>⬇ {t('board.download')}</button>
            </div>
            {message && (
              <p role="status" className={`mt-3 break-words text-sm font-semibold ${message.ok ? 'text-green-strong' : 'text-danger'}`}>
                {message.text}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
