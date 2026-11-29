import { useMemo, useRef, useState } from 'react'
import { Chess, type PieceSymbol, type Square } from 'chess.js'
import { defaultPieces } from 'react-chessboard'
import { demoMovesFrom, isPromotion, legalMovesFrom } from '../chess/game'

export interface Arrow { from: Square; to: Square; color: string }
export interface SquareMark { square: Square; color: string }

interface Props {
  fen: string
  orientation?: 'w' | 'b'
  /** Autorise le déplacement des pièces du camp qui a le trait. */
  interactive?: boolean
  /** Mode enseignement : sélectionner n'importe quelle pièce pour voir ses coups, sans jouer. */
  demo?: boolean
  /** Mode annotation : glisser = flèche, toucher = case colorée. */
  annotate?: boolean
  /** Affiche les déplacements d'une pièce sans sélection (leçons). */
  showMovesFrom?: Square | null
  lastMove?: { from: Square; to: Square } | null
  checkSquare?: Square | null
  arrows?: Arrow[]
  marks?: SquareMark[]
  showCoordinates?: boolean
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean
  onArrow?: (from: Square, to: Square) => void
  onMark?: (square: Square) => void
  /** Textes d'accessibilité / sélecteur de promotion. */
  labels?: { board: string; promote: string; cancel: string }
}

const FILES = 'abcdefgh'
const PROMO: PieceSymbol[] = ['q', 'r', 'b', 'n']

function squareName(col: number, row: number, o: 'w' | 'b'): Square {
  const f = o === 'w' ? col : 7 - col
  const r = o === 'w' ? 8 - row : row + 1
  return `${FILES[f]}${r}` as Square
}
function squareCenter(sq: Square, o: 'w' | 'b'): [number, number] {
  const f = FILES.indexOf(sq[0])
  const r = Number(sq[1])
  return o === 'w' ? [f + 0.5, 8 - r + 0.5] : [7 - f + 0.5, r - 0.5]
}

export default function ChessBoard({
  fen, orientation = 'w', interactive = true, demo = false, annotate = false, showMovesFrom = null,
  lastMove, checkSquare, arrows = [], marks = [], showCoordinates = true,
  onMove, onArrow, onMark,
  labels = { board: 'Chessboard', promote: 'Promote to', cancel: 'Cancel' },
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<Square | null>(null)
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; active: boolean; startX: number; startY: number } | null>(null)
  const [ann, setAnn] = useState<Square | null>(null)
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null)

  const chess = useMemo(() => new Chess(fen), [fen])
  const turn = chess.turn()
  const pieces = useMemo(() => {
    const map = new Map<Square, { type: PieceSymbol; color: 'w' | 'b' }>()
    for (const row of chess.board()) for (const p of row) if (p) map.set(p.square, { type: p.type, color: p.color })
    return map
  }, [chess])

  // Si la position change (coup joué, annulation, FEN chargée), la sélection est réinitialisée.
  const [seenFen, setSeenFen] = useState(fen)
  if (seenFen !== fen) {
    setSeenFen(fen)
    setSelected(null)
    setDrag(null)
    setPromo(null)
  }

  const targets = useMemo(() => {
    const active = selected ?? showMovesFrom
    if (!active) return new Map<Square, boolean>()
    const moves = demo || !selected ? demoMovesFrom(fen, active) : legalMovesFrom(fen, active)
    return new Map(moves.map((m) => [m.to, Boolean(m.captured) || m.flags.includes('e')]))
  }, [selected, showMovesFrom, fen, demo])

  const canPick = (sq: Square) => {
    const p = pieces.get(sq)
    if (!p) return false
    return demo ? true : interactive && p.color === turn
  }

  const squareAt = (clientX: number, clientY: number): Square | null => {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return null
    const col = Math.floor(((clientX - rect.left) / rect.width) * 8)
    const row = Math.floor(((clientY - rect.top) / rect.height) * 8)
    if (col < 0 || col > 7 || row < 0 || row > 7) return null
    return squareName(col, row, orientation)
  }

  const attemptMove = (from: Square, to: Square) => {
    if (demo || !interactive || from === to) return
    if (isPromotion(fen, from, to)) {
      setPromo({ from, to })
      return
    }
    if (onMove?.(from, to)) setSelected(null)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    const sq = squareAt(e.clientX, e.clientY)
    if (!sq || promo) return
    // Annotations : clic droit, ou mode annotation activé.
    if (e.button === 2 || annotate) {
      e.preventDefault()
      boardRef.current?.setPointerCapture(e.pointerId)
      setAnn(sq)
      return
    }
    if (e.button !== 0) return
    if (selected && targets.has(sq) && !demo) {
      attemptMove(selected, sq) // clic sur une destination : coup immédiat
      return
    }
    if (canPick(sq)) {
      boardRef.current?.setPointerCapture(e.pointerId)
      setSelected(sq)
      setDrag({ from: sq, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, active: false })
    } else {
      setSelected(null)
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return
    const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5
    setDrag({ ...drag, x: e.clientX, y: e.clientY, active: drag.active || moved })
  }

  const onPointerUp = (e: React.PointerEvent) => {
    if (ann) {
      const to = squareAt(e.clientX, e.clientY)
      if (to) (to === ann ? onMark?.(to) : onArrow?.(ann, to))
      setAnn(null)
      return
    }
    if (!drag) return
    if (drag.active) {
      const to = squareAt(e.clientX, e.clientY)
      if (to && to !== drag.from && !demo) attemptMove(drag.from, to)
    }
    setDrag(null)
  }

  const choosePromotion = (p: PieceSymbol) => {
    if (!promo) return
    if (onMove?.(promo.from, promo.to, p)) setSelected(null)
    setPromo(null)
  }

  const rect = boardRef.current?.getBoundingClientRect()
  const cells = []
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = squareName(col, row, orientation)
      const light = (col + row) % 2 === 0
      const piece = pieces.get(sq)
      const isTarget = targets.has(sq)
      const isCapture = targets.get(sq)
      const mark = marks.find((m) => m.square === sq)
      const dragging = drag?.active && drag.from === sq
      cells.push(
        <div
          key={sq}
          data-square={sq}
          className="absolute"
          style={{
            left: `${col * 12.5}%`, top: `${row * 12.5}%`, width: '12.5%', height: '12.5%',
            background: light ? 'var(--board-light)' : 'var(--board-dark)',
          }}
        >
          {(lastMove?.from === sq || lastMove?.to === sq) && <div className="absolute inset-0" style={{ background: 'rgba(212,175,55,.42)' }} />}
          {selected === sq && <div className="absolute inset-0" style={{ background: 'rgba(255,230,80,.5)' }} />}
          {checkSquare === sq && <div className="absolute inset-0" style={{ background: 'radial-gradient(circle, rgba(224,50,40,.95) 0%, rgba(224,50,40,.55) 45%, transparent 75%)' }} />}
          {mark && <div className="absolute inset-0" style={{ background: mark.color, opacity: 0.6 }} />}
          {piece && (
            <div className="absolute inset-0 select-none" style={{ opacity: dragging ? 0.35 : 1 }}>
              {defaultPieces[`${piece.color}${piece.type.toUpperCase()}`]({ svgStyle: { width: '100%', height: '100%' } })}
            </div>
          )}
          {isTarget && !isCapture && <div className="absolute rounded-full" style={{ left: '35%', top: '35%', width: '30%', height: '30%', background: 'rgba(20,40,30,.4)' }} />}
          {isTarget && isCapture && <div className="absolute inset-[6%] rounded-full" style={{ border: '5px solid rgba(20,40,30,.45)' }} />}
          {showCoordinates && col === 0 && (
            <span className="absolute start-[4%] top-[2%] text-[clamp(8px,1.6vw,13px)] font-bold leading-none" style={{ color: light ? 'var(--board-dark)' : 'var(--board-light)', left: '4%' }}>
              {orientation === 'w' ? 8 - row : row + 1}
            </span>
          )}
          {showCoordinates && row === 7 && (
            <span className="absolute bottom-[2%] text-[clamp(8px,1.6vw,13px)] font-bold leading-none" style={{ color: light ? 'var(--board-dark)' : 'var(--board-light)', right: '4%' }}>
              {FILES[orientation === 'w' ? col : 7 - col]}
            </span>
          )}
        </div>,
      )
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,max(20rem,calc(100dvh-15rem)))]" dir="ltr">
      <div
        ref={boardRef}
        role="img"
        aria-label={labels.board}
        className="relative aspect-square w-full overflow-hidden rounded-lg shadow-2xl ring-4 ring-[var(--border)]"
        style={{ touchAction: 'none', cursor: annotate ? 'crosshair' : 'pointer' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { setDrag(null); setAnn(null) }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {cells}

        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 8 8" aria-hidden>
          {arrows.map((a, i) => {
            const [x1, y1] = squareCenter(a.from, orientation)
            const [x2, y2] = squareCenter(a.to, orientation)
            const dx = x2 - x1, dy = y2 - y1
            const len = Math.hypot(dx, dy) || 1
            const ux = dx / len, uy = dy / len
            const head = 0.34
            const bx = x2 - ux * head, by = y2 - uy * head
            return (
              <g key={`${a.from}${a.to}${i}`} opacity={0.85}>
                <line x1={x1} y1={y1} x2={bx} y2={by} stroke={a.color} strokeWidth={0.17} strokeLinecap="round" />
                <polygon points={`${x2},${y2} ${bx - uy * 0.2},${by + ux * 0.2} ${bx + uy * 0.2},${by - ux * 0.2}`} fill={a.color} />
              </g>
            )
          })}
        </svg>

        {promo && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60" onPointerDown={(e) => e.stopPropagation()}>
            <div className="rounded-2xl border border-[var(--gold)] bg-[var(--surface)] p-3 text-center" dir="auto">
              <div className="mb-2 text-sm font-bold text-[var(--gold-soft)]">{labels.promote}</div>
              <div className="flex gap-2">
                {PROMO.map((p) => (
                  <button
                    key={p}
                    onClick={() => choosePromotion(p)}
                    aria-label={p}
                    data-promo={p}
                    className="h-16 w-16 rounded-xl border border-[var(--border)] bg-[var(--board-light)] hover:border-[var(--gold)] sm:h-20 sm:w-20"
                  >
                    {defaultPieces[`${turn}${p.toUpperCase()}`]({ svgStyle: { width: '100%', height: '100%' } })}
                  </button>
                ))}
              </div>
              <button onClick={() => setPromo(null)} className="mt-2 text-sm text-[var(--muted)] underline">{labels.cancel}</button>
            </div>
          </div>
        )}
      </div>

      {/* Pièce « fantôme » qui suit le doigt ou la souris pendant le glisser-déposer. */}
      {drag?.active && rect && pieces.get(drag.from) && (
        <div
          className="pointer-events-none fixed z-50"
          style={{ left: drag.x - rect.width / 16, top: drag.y - rect.width / 16, width: rect.width / 8, height: rect.width / 8, filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.5))' }}
        >
          {defaultPieces[`${pieces.get(drag.from)!.color}${pieces.get(drag.from)!.type.toUpperCase()}`]({ svgStyle: { width: '100%', height: '100%' } })}
        </div>
      )}
    </div>
  )
}
