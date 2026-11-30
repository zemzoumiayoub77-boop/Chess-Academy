import overrides from './en-overrides.json'

/**
 * Anglais des contenus pédagogiques : le contenu source est en arabe + français ; l'anglais est fourni ici
 * (dictionnaire français → anglais généré depuis scripts/i18n/*.tsv + motifs pour les textes générés par modèle).
 * Un test vérifie que 100 % des textes ont une version anglaise.
 */
const dict = overrides as Record<string, string>

const WIN = /^(\S+) est le seul coup gagnant selon Stockfish \(écart ≥ 2 pions avec le 2e meilleur coup\)\. Ligne probable : (.+)\. Gain de matériel sur la ligne : ([+-]\d+)\.$/
const MATE = /^Mat en (\d) coups? : (.+)\. Vérifié exhaustivement par le moteur de règles et par Stockfish\.$/
const WHO = /^Le coup se joue avec (un pion|un cavalier|un fou|une tour|la dame|le roi)\.$/
const PIECE: Record<string, string> = { 'un pion': 'a pawn', 'un cavalier': 'a knight', 'un fou': 'a bishop', 'une tour': 'a rook', 'la dame': 'the queen', 'le roi': 'the king' }

export function englishOf(fr: string | undefined): string | undefined {
  if (!fr) return undefined
  const d = dict[fr]
  if (d !== undefined) return d
  let m = WIN.exec(fr)
  if (m) return `${m[1]} is the only winning move according to Stockfish (at least 2 pawns better than the 2nd best move). Likely line: ${m[2]}. Material gain along the line: ${m[3]}.`
  m = MATE.exec(fr)
  if (m) return `Mate in ${m[1]} move${m[1] === '1' ? '' : 's'}: ${m[2]}. Exhaustively verified by the rules engine and by Stockfish.`
  m = WHO.exec(fr)
  if (m) return `The move is played with ${PIECE[m[1]]}.`
  return undefined
}
