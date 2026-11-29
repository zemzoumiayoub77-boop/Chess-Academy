import { Chess, DEFAULT_POSITION, type Move, type PieceSymbol, type Square } from 'chess.js'

/**
 * Modèle de partie : une position de départ + une ligne de coups (SAN) + un curseur.
 * Annuler/refaire/aller à un coup = déplacer le curseur. Jouer un coup au milieu
 * de la ligne supprime la suite. Toute la validation est faite par chess.js.
 */
export interface GameState {
  startFen: string
  moves: string[] // SAN
  ply: number // nombre de demi-coups joués (curseur)
}

export type GameStatus =
  | { kind: 'playing'; check: boolean; turn: 'w' | 'b' }
  | { kind: 'checkmate'; winner: 'w' | 'b' }
  | { kind: 'stalemate' }
  | { kind: 'draw'; reason: 'insufficient' | 'threefold' | 'fifty' | 'other' }

export const START_FEN = DEFAULT_POSITION

export function newGame(startFen: string = START_FEN): GameState {
  return { startFen, moves: [], ply: 0 }
}

/** Reconstruit la position au curseur. */
export function replay(state: GameState): Chess {
  const chess = new Chess(state.startFen)
  for (let i = 0; i < state.ply; i++) chess.move(state.moves[i])
  return chess
}

export function fenAt(state: GameState): string {
  return replay(state).fen()
}

export function lastMoveOf(state: GameState): { from: Square; to: Square } | null {
  if (state.ply === 0) return null
  const chess = new Chess(state.startFen)
  let last: Move | null = null
  for (let i = 0; i < state.ply; i++) last = chess.move(state.moves[i])
  return last ? { from: last.from, to: last.to } : null
}

export function statusOf(state: GameState): GameStatus {
  const chess = replay(state)
  return statusOfChess(chess)
}

export function statusOfChess(chess: Chess): GameStatus {
  if (chess.isCheckmate()) return { kind: 'checkmate', winner: chess.turn() === 'w' ? 'b' : 'w' }
  if (chess.isStalemate()) return { kind: 'stalemate' }
  if (chess.isInsufficientMaterial()) return { kind: 'draw', reason: 'insufficient' }
  if (chess.isThreefoldRepetition()) return { kind: 'draw', reason: 'threefold' }
  if (chess.isDrawByFiftyMoves()) return { kind: 'draw', reason: 'fifty' }
  if (chess.isDraw()) return { kind: 'draw', reason: 'other' }
  return { kind: 'playing', check: chess.inCheck(), turn: chess.turn() }
}

/** Case du roi en échec (pour la surbrillance), ou null. */
export function checkSquare(state: GameState): Square | null {
  const chess = replay(state)
  if (!chess.inCheck() && !chess.isCheckmate()) return null
  const turn = chess.turn()
  for (const row of chess.board()) {
    for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square
  }
  return null
}

/** Coups légaux depuis une case, avec leurs destinations. */
export function legalMovesFrom(fen: string, from: Square): Move[] {
  return new Chess(fen).moves({ square: from, verbose: true })
}

/** Teste si un déplacement est une promotion (donc nécessite un choix de pièce). */
export function isPromotion(fen: string, from: Square, to: Square): boolean {
  return legalMovesFrom(fen, from).some((m) => m.to === to && m.promotion)
}

/** Joue un coup. Retourne le nouvel état, ou null si le coup est illégal. */
export function playMove(
  state: GameState,
  from: Square,
  to: Square,
  promotion?: PieceSymbol,
): GameState | null {
  const chess = replay(state)
  let move: Move
  try {
    move = chess.move({ from, to, promotion })
  } catch {
    return null
  }
  const moves = [...state.moves.slice(0, state.ply), move.san]
  return { ...state, moves, ply: moves.length }
}

export const undo = (s: GameState): GameState => ({ ...s, ply: Math.max(0, s.ply - 1) })
export const redo = (s: GameState): GameState => ({ ...s, ply: Math.min(s.moves.length, s.ply + 1) })
export const goTo = (s: GameState, ply: number): GameState => ({
  ...s,
  ply: Math.max(0, Math.min(s.moves.length, ply)),
})
export const reset = (s: GameState): GameState => newGame(s.startFen)

/** Charge une FEN. Retourne l'état, ou une erreur lisible. */
export function loadFen(fen: string): { ok: true; state: GameState } | { ok: false; error: string } {
  const clean = fen.trim().replace(/\s+/g, ' ')
  if (!clean) return { ok: false, error: 'empty' }
  try {
    const chess = new Chess(clean) // lève une exception si la FEN est invalide
    return { ok: true, state: newGame(chess.fen()) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'invalid' }
  }
}

/** Charge un PGN complet (avec ou sans en-têtes, avec FEN de départ éventuelle). */
export function loadPgn(pgn: string): { ok: true; state: GameState } | { ok: false; error: string } {
  const text = pgn.trim()
  if (!text) return { ok: false, error: 'empty' }
  try {
    const chess = new Chess()
    chess.loadPgn(text)
    const startFen = chess.header().FEN || START_FEN
    const moves = chess.history()
    if (moves.length === 0 && !chess.header().FEN) return { ok: false, error: 'no moves' }
    return { ok: true, state: { startFen, moves, ply: moves.length } }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'invalid' }
  }
}

export function exportPgn(state: GameState, headers: Record<string, string> = {}): string {
  const chess = new Chess(state.startFen)
  for (const san of state.moves) chess.move(san)
  for (const [k, v] of Object.entries(headers)) chess.setHeader(k, v)
  return chess.pgn()
}

/**
 * Vérifie qu'une ligne de coups SAN est jouable depuis une position.
 * Utilisé pour contrôler toutes les ouvertures, leçons et solutions de puzzle.
 */
export function verifyLine(fen: string, sanMoves: string[]): { ok: true } | { ok: false; at: number; move: string } {
  let chess: Chess
  try {
    chess = new Chess(fen)
  } catch {
    return { ok: false, at: -1, move: 'FEN' }
  }
  for (let i = 0; i < sanMoves.length; i++) {
    try {
      chess.move(sanMoves[i])
    } catch {
      return { ok: false, at: i, move: sanMoves[i] }
    }
  }
  return { ok: true }
}

/**
 * Mode enseignement : destinations d'une pièce même si ce n'est pas son tour.
 * On force le trait dans la FEN (sans case de prise en passant) uniquement pour le calcul.
 */
export function demoMovesFrom(fen: string, from: Square): Move[] {
  try {
    const base = new Chess(fen)
    const piece = base.get(from)
    if (!piece) return []
    const parts = fen.split(' ')
    parts[1] = piece.color
    parts[3] = piece.color === base.turn() ? parts[3] : '-'
    return new Chess(parts.join(' ')).moves({ square: from, verbose: true })
  } catch {
    return []
  }
}

/** Case du roi en échec pour une FEN donnée, ou null. */
export function checkSquareOfFen(fen: string): Square | null {
  return checkSquare(newGame(fen))
}
