import type { PieceSymbol } from 'chess.js'
import { STAUNTON } from '../board/shapes'

/**
 * Icônes dessinées pour l'application. Les caractères Unicode ♟♞… s'affichaient différemment
 * (parfois en émoji) selon l'appareil : ces tracés sont identiques partout.
 */
const LINES = {
  home: 'M4 11L12 4L20 11M6 10V20H18V10M10 20V14H14V20',
  book: 'M12 6C10 4 7 4 3 5V19C7 18 10 18 12 20C14 18 17 18 21 19V5C17 4 14 4 12 6ZM12 6V20',
  rules: 'M6 3H18V21H6ZM9 8H15M9 12H15M9 16H12',
  bolt: 'M13 3L5 14H11L10 21L19 10H13Z',
  compass: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM15.5 8.5L13.5 13.5L8.5 15.5L10.5 10.5Z',
  layers: 'M12 4L21 9L12 14L3 9ZM3 14L12 19L21 14',
  flag: 'M6 21V4M6 5H18L15 9L18 13H6',
  board: 'M4 4H20V20H4ZM4 12H20M12 4V20M8 4V20M16 4V20M4 8H20M4 16H20',
  target: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8ZM12 12V12.01',
  computer: 'M3 5H21V16H3ZM9 20H15M12 16V20M9.5 9V10.5M14.5 9V10.5M9.5 13H14.5',
  menu: 'M4 7H20M4 12H20M4 17H20',
  person: 'M12 4A4 4 0 1 0 12 12A4 4 0 1 0 12 4ZM4.5 20C4.5 16.5 8 14.8 12 14.8S19.5 16.5 19.5 20',
  student: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM9 9.5V10.5M15 9.5V10.5M8.5 14.5C10 16.5 14 16.5 15.5 14.5',
  people: 'M8.5 4.5A3 3 0 1 0 8.5 10.5A3 3 0 1 0 8.5 4.5ZM3 19C3 15.5 5.5 13.5 8.5 13.5S14 15.5 14 19M16 5A3 3 0 0 1 16 10.5M17 13.8C19.5 14.4 21 16.3 21 19',
  trophy: 'M7 4H17V10A5 5 0 0 1 7 10ZM7 6H4C4 9 5 11 7.5 11.5M17 6H20C20 9 19 11 16.5 11.5M12 15V18M8 20H16M9.5 18H14.5',
  chart: 'M4 4V20H20M8 16V12M12.5 16V8M17 16V5.5',
  teacher: 'M12 5L22 9.5L12 14L2 9.5ZM6 11.5V16C9 18.5 15 18.5 18 16V11.5M22 9.5V15',
  settings: 'M4 7H13M17 7H20M4 17H7M11 17H20M15 5A2 2 0 1 0 15 9A2 2 0 1 0 15 5ZM9 15A2 2 0 1 0 9 19A2 2 0 1 0 9 15Z',
  play: 'M8 5L19 12L8 19Z',
  pause: 'M8 5V19M16 5V19',
  sound: 'M4 9.5V14.5H8L13 19V5L8 9.5ZM16.5 9C18 10.5 18 13.5 16.5 15M19 6.5C22 9.5 22 14.5 19 17.5',
  sun: 'M12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8ZM12 2.5V4.5M12 19.5V21.5M2.5 12H4.5M19.5 12H21.5M5.3 5.3L6.7 6.7M17.3 17.3L18.7 18.7M5.3 18.7L6.7 17.3M17.3 6.7L18.7 5.3',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4A8.5 8.5 0 1 0 20 14.5Z',
  mute: 'M4 9.5V14.5H8L13 19V5L8 9.5ZM17 9.5L22 14.5M22 9.5L17 14.5',
} as const

export type IconName = keyof typeof LINES | `piece-${PieceSymbol}`

export default function Icon({ name, className = 'h-6 w-6' }: { name: IconName; className?: string }) {
  if (name.startsWith('piece-')) {
    const s = STAUNTON[name.slice(6) as PieceSymbol]
    return (
      <svg viewBox="8 2 84 92" className={`inline-block ${className}`} fill="currentColor" aria-hidden>
        {s.body.map((d) => <path key={d} d={d} />)}
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={`inline-block ${className}`} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={LINES[name as keyof typeof LINES]} />
    </svg>
  )
}
