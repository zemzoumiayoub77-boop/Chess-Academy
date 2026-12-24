/** Apparence de l'échiquier : identifiants et valeurs par défaut (les couleurs sont dans index.css). */
export const BOARD_THEMES = ['academy', 'wood', 'ocean', 'slate', 'sand', 'plum'] as const
export const PIECE_SETS = ['classic', 'academy', 'royal', 'geometric'] as const
export type BoardTheme = (typeof BOARD_THEMES)[number]
export type PieceSetId = (typeof PIECE_SETS)[number]

export interface Appearance {
  boardTheme: BoardTheme
  pieceSet: PieceSetId
  sound: boolean
  animations: boolean
}

export const DEFAULT_APPEARANCE: Appearance = { boardTheme: 'academy', pieceSet: 'classic', sound: true, animations: true }

/** Lit des réglages enregistrés (éventuellement anciens ou abîmés) sans jamais échouer. */
export function readAppearance(raw: unknown): Appearance {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const oneOf = <T extends string>(list: readonly T[], v: unknown, d: T): T => (list.includes(v as T) ? (v as T) : d)
  return {
    boardTheme: oneOf(BOARD_THEMES, p.boardTheme, DEFAULT_APPEARANCE.boardTheme),
    pieceSet: oneOf(PIECE_SETS, p.pieceSet, DEFAULT_APPEARANCE.pieceSet),
    sound: typeof p.sound === 'boolean' ? p.sound : DEFAULT_APPEARANCE.sound,
    animations: typeof p.animations === 'boolean' ? p.animations : DEFAULT_APPEARANCE.animations,
  }
}
