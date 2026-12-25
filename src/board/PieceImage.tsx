import type { Color, PieceSymbol } from 'chess.js'
import { defaultPieces } from 'react-chessboard'
import type { PieceSetId } from './appearance'
import { GEOMETRIC, STAUNTON, type Shape } from './shapes'

interface Ink { fill: string; stroke: string; detail: string }
const SETS: Record<Exclude<PieceSetId, 'classic'>, { shapes: Record<PieceSymbol, Shape>; w: Ink; b: Ink }> = {
  academy: {
    shapes: STAUNTON,
    w: { fill: '#fffaf0', stroke: '#2b2a28', detail: '#8a8172' },
    b: { fill: '#34383d', stroke: '#0c0d0f', detail: '#aab2ba' },
  },
  royal: {
    shapes: STAUNTON,
    w: { fill: '#fff6d8', stroke: '#8a6508', detail: '#c0921c' },
    b: { fill: '#123d2c', stroke: '#04150e', detail: '#e3bf4e' },
  },
  geometric: {
    shapes: GEOMETRIC,
    w: { fill: '#ffffff', stroke: '#1f2933', detail: '#1f2933' },
    b: { fill: '#1f2933', stroke: '#05080b', detail: '#ffffff' },
  },
}
const FULL = { width: '100%', height: '100%', display: 'block' } as const

/** Une pièce en SVG embarqué. « classic » = jeu Cburnett fourni par react-chessboard. */
export default function PieceImage({ set, color, type }: { set: PieceSetId; color: Color; type: PieceSymbol }) {
  if (set === 'classic') return defaultPieces[`${color}${type.toUpperCase()}`]({ svgStyle: FULL })
  const { shapes, [color]: ink } = SETS[set]
  const s = shapes[type]
  return (
    <svg viewBox="0 0 100 100" style={FULL} aria-hidden>
      <g fill={ink.fill} stroke={ink.stroke} strokeWidth={3.4} strokeLinejoin="round">
        {s.body.map((d) => <path key={d} d={d} />)}
      </g>
      <g fill="none" stroke={ink.detail} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
        {s.lines.map((d) => <path key={d} d={d} />)}
      </g>
      {s.dots?.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} fill={ink.detail} />)}
    </svg>
  )
}
