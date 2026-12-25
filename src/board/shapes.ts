import type { PieceSymbol } from 'chess.js'

/** Silhouettes originales dessinées pour l'application (viewBox 0 0 100 100). */
export interface Shape {
  /** Contours pleins. */
  body: string[]
  /** Traits décoratifs (non remplis). */
  lines: string[]
  /** Petits points (œil, perles) : cx, cy, r. */
  dots?: [number, number, number][]
}

const ball = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const FOOT = 'M27 78H73C77 78 79 81 79 85V89H21V85C21 81 23 78 27 78Z'

/** Style Staunton : courbes douces, proche des vraies pièces de club. */
export const STAUNTON: Record<PieceSymbol, Shape> = {
  p: {
    body: ['M43 45C43 58 35 66 32 78H68C65 66 57 58 57 45Z', 'M38 41H62C64 41 65 43 64 45L62 48H38L36 45C35 43 36 41 38 41Z', ball(50, 29, 13), FOOT],
    lines: ['M36 71H64'],
  },
  r: {
    body: ['M36 40C37 55 34 66 30 78H70C66 66 63 55 64 40Z', 'M27 17H38V24H45V17H55V24H62V17H73V33L66 41H34L27 33Z', FOOT],
    lines: ['M29 33H71', 'M34 70H66'],
  },
  n: {
    body: ['M33 78C32 64 47 57 47 45C40 49 35 50 30 55C26 59 18 56 18 49C19 42 28 36 31 27C32 23 34 21 37 19L36 9L47 16C67 17 78 36 76 58C75 66 72 72 71 78Z', FOOT],
    lines: ['M52 19C66 25 70 42 67 62', 'M47 45C51 42 53 38 53 34', 'M34 70H70'],
    dots: [[39, 29, 2.8], [23.5, 48.5, 1.6]],
  },
  b: {
    body: ['M42 55C42 64 35 70 32 78H68C65 70 58 64 58 55Z', 'M50 17C63 25 69 36 65 47C63 52 58 55 50 55C42 55 37 52 35 47C31 36 37 25 50 17Z', 'M37 53H63C65 53 66 55 65 57L63 60H37L35 57C34 55 35 53 37 53Z', ball(50, 13, 5.5), FOOT],
    lines: ['M57 26L49 40', 'M36 71H64'],
  },
  q: {
    body: ['M36 56C37 66 32 71 30 78H70C68 71 63 66 64 56Z', 'M19 28L33 57H67L81 28L66 42L62 21L50 40L38 21L34 42Z', ball(18, 25, 5), ball(37, 17, 5), ball(63, 17, 5), ball(82, 25, 5), FOOT],
    lines: ['M33 57H67', 'M35 64H65', 'M33 71H67'],
  },
  k: {
    body: ['M36 56C37 66 32 71 30 78H70C68 71 63 66 64 56Z', 'M46 7H54V13H60V20H54V28H46V20H40V13H46Z', 'M50 34C56 25 71 24 77 33C82 42 73 50 67 58H33C27 50 18 42 23 33C29 24 44 25 50 34Z', FOOT],
    lines: ['M50 34V57', 'M33 58H67', 'M34 65H66', 'M33 71H67'],
  },
}

const SLAB = 'M22 80H78V90H22Z'
/** Style géométrique : formes simples, très lisibles projetées ou sur petit écran. */
export const GEOMETRIC: Record<PieceSymbol, Shape> = {
  p: { body: ['M50 44L66 80H34Z', ball(50, 34, 15), SLAB], lines: [] },
  r: { body: ['M34 38H66V80H34Z', 'M26 18H39V27H44V18H56V27H61V18H74V42H26Z', SLAB], lines: ['M34 61H66'] },
  n: { body: ['M32 80L48 52L24 58L18 46L36 24V10L50 19L68 27L76 48L72 80Z', SLAB], lines: ['M50 19L62 42L60 68'], dots: [[41, 33, 3.4]] },
  b: { body: ['M50 14L69 42L58 62L64 80H36L42 62L31 42Z', ball(50, 13, 6), SLAB], lines: ['M50 32V52', 'M41 42H59'] },
  q: { body: ['M18 22L34 44L50 14L66 44L82 22L70 80H30Z', ball(18, 21, 6), ball(50, 13, 6), ball(82, 21, 6), SLAB], lines: ['M31 66H69'] },
  k: { body: ['M45 6H55V14H63V23H55V34H45V23H37V14H45Z', 'M24 36H76L68 80H32Z', SLAB], lines: ['M29 60H71', 'M50 36V60'] },
}
