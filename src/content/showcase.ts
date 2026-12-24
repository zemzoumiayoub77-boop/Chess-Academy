import { Chess, type Square } from 'chess.js'

/** Partie de l'Opéra (Morphy – duc de Brunswick et comte Isouard, Paris 1858), rejouée sur l'accueil. */
export const OPERA_GAME = ('e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 '
  + 'O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#').split(' ')

export interface Frame { fen: string; last: { from: Square; to: Square } | null }
export function framesOf(sans: string[]): Frame[] {
  const c = new Chess()
  const out: Frame[] = [{ fen: c.fen(), last: null }]
  for (const san of sans) { const m = c.move(san); out.push({ fen: c.fen(), last: { from: m.from, to: m.to } }) }
  return out
}
