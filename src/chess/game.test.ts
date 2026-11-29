import { describe, expect, it } from 'vitest'
import {
  checkSquare, exportPgn, fenAt, goTo, isPromotion, lastMoveOf, legalMovesFrom,
  loadFen, loadPgn, newGame, playMove, redo, reset, statusOf, undo, verifyLine, START_FEN,
} from './game'

const play = (s: ReturnType<typeof newGame>, ...pairs: [string, string][]) => {
  let cur = s
  for (const [f, t] of pairs) {
    const n = playMove(cur, f as never, t as never)
    if (!n) throw new Error(`coup illégal ${f}${t}`)
    cur = n
  }
  return cur
}

describe('coups légaux', () => {
  it('accepte e2-e4 et refuse e2-e5', () => {
    expect(playMove(newGame(), 'e2', 'e4')).not.toBeNull()
    expect(playMove(newGame(), 'e2', 'e5')).toBeNull()
  })
  it('refuse de jouer une pièce adverse', () => {
    expect(playMove(newGame(), 'e7', 'e5')).toBeNull()
  })
  it('le cavalier a 2 coups au départ', () => {
    expect(legalMovesFrom(START_FEN, 'g1').map((m) => m.to).sort()).toEqual(['f3', 'h3'])
  })
  it('un roi ne peut pas se mettre en échec', () => {
    const fen = '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1'
    expect(legalMovesFrom(fen, 'e1').map((m) => m.to)).not.toContain('d2')
  })
})

describe('règles spéciales', () => {
  it('petit roque', () => {
    const s = playMove(newGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1', 'g1')!
    expect(fenAt(s).split(' ')[0]).toBe('r3k2r/8/8/8/8/8/8/R4RK1')
  })
  it('roque interdit à travers une case attaquée', () => {
    const fen = 'r3k3/8/8/8/8/8/5r2/R3K2R w KQq - 0 1'
    expect(playMove(newGame(fen), 'e1', 'g1')).toBeNull()
  })
  it('prise en passant', () => {
    const s = play(newGame(), ['e2', 'e4'], ['a7', 'a6'], ['e4', 'e5'], ['d7', 'd5'], ['e5', 'd6'])
    expect(fenAt(s).split(' ')[0]).toBe('rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR')
  })
  it('promotion détectée et jouée', () => {
    const fen = '8/P6k/8/8/8/8/8/K7 w - - 0 1'
    expect(isPromotion(fen, 'a7', 'a8')).toBe(true)
    expect(isPromotion(START_FEN, 'e2', 'e4')).toBe(false)
    const s = playMove(newGame(fen), 'a7', 'a8', 'q')!
    expect(fenAt(s).split(' ')[0]).toBe('Q7/7k/8/8/8/8/8/K7')
  })
  it('promotion sans pièce choisie est refusée', () => {
    expect(playMove(newGame('8/P6k/8/8/8/8/8/K7 w - - 0 1'), 'a7', 'a8')).toBeNull()
  })
})

describe('fin de partie', () => {
  it('mat du berger', () => {
    const s = play(newGame(), ['e2', 'e4'], ['e7', 'e5'], ['d1', 'h5'], ['b8', 'c6'], ['f1', 'c4'], ['g8', 'f6'], ['h5', 'f7'])
    expect(statusOf(s)).toEqual({ kind: 'checkmate', winner: 'w' })
    expect(checkSquare(s)).toBe('e8')
  })
  it('pat', () => {
    expect(statusOf(newGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).kind).toBe('stalemate')
  })
  it('nulle par matériel insuffisant', () => {
    expect(statusOf(newGame('8/8/8/4k3/8/3K4/8/8 w - - 0 1'))).toEqual({ kind: 'draw', reason: 'insufficient' })
  })
  it('échec détecté', () => {
    const s = newGame('4k3/8/8/8/8/8/8/4RK2 b - - 0 1')
    expect(statusOf(s)).toMatchObject({ kind: 'playing', check: true })
  })
})

describe('historique, annuler/refaire', () => {
  it('annule, refait et tronque la ligne', () => {
    let s = play(newGame(), ['e2', 'e4'], ['e7', 'e5'])
    s = undo(s)
    expect(s.ply).toBe(1)
    expect(redo(s).ply).toBe(2)
    s = playMove(s, 'c7', 'c5')!
    expect(s.moves).toEqual(['e4', 'c5'])
    expect(goTo(s, 0).ply).toBe(0)
    expect(reset(s).moves).toEqual([])
  })
  it('dernier coup', () => {
    expect(lastMoveOf(play(newGame(), ['g1', 'f3']))).toEqual({ from: 'g1', to: 'f3' })
    expect(lastMoveOf(newGame())).toBeNull()
  })
})

describe('FEN / PGN', () => {
  it('charge une FEN valide et rejette une FEN invalide', () => {
    expect(loadFen('8/8/8/4k3/8/3K4/8/8 w - - 0 1').ok).toBe(true)
    expect(loadFen('pas une fen').ok).toBe(false)
    expect(loadFen('').ok).toBe(false)
  })
  it('PGN : aller-retour export/import', () => {
    const s = play(newGame(), ['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'])
    const r = loadPgn(exportPgn(s, { White: 'A', Black: 'B' }))
    expect(r.ok && r.state.moves).toEqual(['e4', 'e5', 'Nf3'])
  })
  it('PGN avec position de départ personnalisée', () => {
    const s = play(newGame('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), ['e2', 'e4'])
    const r = loadPgn(exportPgn(s))
    expect(r.ok && r.state.startFen.startsWith('4k3/8/8/8/8/8/4P3/4K3')).toBe(true)
    expect(r.ok && r.state.moves).toEqual(['e4'])
  })
  it('PGN illégal rejeté', () => {
    expect(loadPgn('1. e4 e5 2. Qh8').ok).toBe(false)
    expect(loadPgn('').ok).toBe(false)
  })
})

describe('verifyLine', () => {
  it('valide une ligne légale et signale le coup fautif', () => {
    expect(verifyLine(START_FEN, ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']).ok).toBe(true)
    expect(verifyLine(START_FEN, ['e4', 'e5', 'Ke3'])).toEqual({ ok: false, at: 2, move: 'Ke3' })
  })
})
