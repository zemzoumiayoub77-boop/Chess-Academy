import type { Chess } from 'chess.js'

/** Pendule d'échecs pure : le temps est injecté (testable sans horloge réelle). */
export interface Clock {
  white: number // ms restantes
  black: number
  increment: number // ms ajoutées après chaque coup
  running: 'w' | 'b' | null
  lastTick: number
  flagged: 'w' | 'b' | null
}

export const newClock = (baseMs: number, incMs: number): Clock => ({ white: baseMs, black: baseMs, increment: incMs, running: null, lastTick: 0, flagged: null })

/** Retire le temps écoulé au camp dont la pendule tourne. */
export function tick(c: Clock, now: number): Clock {
  if (!c.running || c.flagged) return c
  const spent = Math.max(0, now - c.lastTick)
  const key = c.running === 'w' ? 'white' : 'black'
  const left = c[key] - spent
  if (left <= 0) return { ...c, [key]: 0, lastTick: now, flagged: c.running, running: null }
  return { ...c, [key]: left, lastTick: now }
}

/** Le camp `mover` vient de jouer : on arrête sa pendule (+ incrément) et on lance celle de l'adversaire. */
export function press(c: Clock, mover: 'w' | 'b', now: number): Clock {
  const t = tick(c.running ? c : { ...c, running: mover, lastTick: now }, now)
  if (t.flagged) return t
  const key = mover === 'w' ? 'white' : 'black'
  return { ...t, [key]: t[key] + c.increment, running: mover === 'w' ? 'b' : 'w', lastTick: now }
}

export const pause = (c: Clock, now: number): Clock => ({ ...tick(c, now), running: null })
export const resume = (c: Clock, turn: 'w' | 'b', now: number): Clock => (c.flagged ? c : { ...c, running: turn, lastTick: now })

export function format(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** Un camp peut-il encore donner mat ? (règle FIDE du temps : pas de victoire si le mat est impossible) */
export function canMate(chess: Chess, color: 'w' | 'b'): boolean {
  let minors = 0
  for (const row of chess.board()) for (const p of row) {
    if (!p || p.color !== color || p.type === 'k') continue
    if (p.type === 'p' || p.type === 'r' || p.type === 'q') return true
    minors++
  }
  return minors >= 2
}

/** Résultat d'une chute de drapeau : victoire de l'adversaire, ou nulle s'il ne peut pas mater. */
export function flagResult(chess: Chess, flagged: 'w' | 'b'): 'w' | 'b' | 'draw' {
  const winner = flagged === 'w' ? 'b' : 'w'
  return canMate(chess, winner) ? winner : 'draw'
}
