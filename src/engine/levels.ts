/** Niveaux de difficulté contre l'ordinateur. Chaque niveau = options UCI + limite de recherche. */
export interface Level {
  id: number
  /** Options UCI envoyées avant la recherche. */
  options: Record<string, string | number | boolean>
  go: { depth?: number; movetime?: number }
  /** Probabilité de jouer un coup légal au hasard au lieu du coup du moteur (niveaux débutants). */
  random?: number
  /** Estimation indicative (Elo UCI) — seulement affichée comme repère. */
  approxElo: number | null
}

export const LEVELS: Level[] = [
  { id: 1, options: { UCI_LimitStrength: false, 'Skill Level': 0 }, go: { depth: 1 }, random: 0.6, approxElo: null },
  { id: 2, options: { UCI_LimitStrength: false, 'Skill Level': 4 }, go: { depth: 2, movetime: 100 }, random: 0.25, approxElo: null },
  { id: 3, options: { UCI_LimitStrength: true, UCI_Elo: 1320 }, go: { movetime: 150 }, approxElo: 1320 },
  { id: 4, options: { UCI_LimitStrength: true, UCI_Elo: 1600 }, go: { movetime: 200 }, approxElo: 1600 },
  { id: 5, options: { UCI_LimitStrength: true, UCI_Elo: 1900 }, go: { movetime: 300 }, approxElo: 1900 },
  { id: 6, options: { UCI_LimitStrength: true, UCI_Elo: 2300 }, go: { movetime: 400 }, approxElo: 2300 },
  { id: 7, options: { UCI_LimitStrength: true, UCI_Elo: 2800 }, go: { movetime: 600 }, approxElo: 2800 },
  { id: 8, options: { UCI_LimitStrength: false, 'Skill Level': 20 }, go: { movetime: 1000 }, approxElo: null },
]

export const levelById = (id: number) => LEVELS.find((l) => l.id === id) ?? LEVELS[2]
