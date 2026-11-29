/**
 * Moteur de tournoi pur (aucune dépendance au navigateur) : toutes les règles sont testées par vitest.
 * Résultats saisis à la main (parties jouées sur échiquier ou sur l'appli) : '1-0', '0-1', '1/2-1/2'.
 */
export type Result = '1-0' | '0-1' | '1/2-1/2'
export interface Player { id: string; name: string }
export interface Game { white: string; black: string | null; result: Result | null } // black === null : exempt (bye)
export type Round = Game[]
export type Format = 'roundrobin' | 'swiss'
export interface Tournament {
  id: string
  name: string
  format: Format
  players: Player[]
  rounds: Round[]
  totalRounds: number
  createdAt: number
}

export const BYE_POINTS = 1

/** Nombre de rondes d'un toutes-rondes (n pair : n−1 ; n impair : n, avec un exempt par ronde). */
export const roundRobinRounds = (n: number) => (n % 2 === 0 ? n - 1 : n)
/** Nombre de rondes suisse recommandé : ⌈log2 n⌉, jamais plus que n−1 (pas de rencontre répétée). */
export const defaultSwissRounds = (n: number) => Math.max(1, Math.min(maxSwissRounds(n), Math.ceil(Math.log2(Math.max(2, n)))))

/** Maximum de rondes suisses, établi par simulation (200 tournois aléatoires par taille, n=4…24) : n−1 si n≤4, n−2 si n impair, n−3 si n pair. Au-delà, l'appariement sans revanche peut échouer ; pour jouer contre tous, choisir le toutes-rondes. */
export const maxSwissRounds = (n: number) => (n <= 4 ? n - 1 : n % 2 === 1 ? n - 2 : n - 3)

/** Toutes-rondes par la méthode du cercle (Berger). Couleurs alternées pour équilibrer les joueurs. */
export function roundRobinSchedule(players: Player[]): Round[] {
  const ids: (string | null)[] = players.map((p) => p.id)
  if (ids.length % 2 === 1) ids.push(null) // exempt fictif
  const n = ids.length
  const rounds: Round[] = []
  const diff = new Map<string, number>() // blancs − noirs
  const last = new Map<string, number>() // dernière couleur (+1 blanc, −1 noir)
  const d = (id: string) => diff.get(id) ?? 0
  for (let r = 0; r < n - 1; r++) {
    const games: Game[] = []
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i], b = ids[n - 1 - i]
      if (a === null || b === null) { games.push({ white: (a ?? b) as string, black: null, result: null }); continue }
      // blancs à celui qui en a eu le moins ; à égalité, à celui dont la dernière couleur était noire
      let aWhite: boolean
      if (d(a) !== d(b)) aWhite = d(a) < d(b)
      else if ((last.get(a) ?? 0) !== (last.get(b) ?? 0)) aWhite = (last.get(a) ?? 0) < (last.get(b) ?? 0)
      else aWhite = (r + i) % 2 === 0
      const [w, bl] = aWhite ? [a, b] : [b, a]
      diff.set(w, d(w) + 1); diff.set(bl, d(bl) - 1); last.set(w, 1); last.set(bl, -1)
      games.push({ white: w, black: bl, result: null })
    }
    rounds.push(games)
    ids.splice(1, 0, ids.pop() as string | null)
  }
  return rounds
}

export interface Row {
  id: string
  name: string
  rank: number
  points: number
  played: number
  wins: number
  draws: number
  losses: number
  buchholz: number
  sonnebornBerger: number
  byes: number
  whites: number
  blacks: number
  opponents: string[]
}

const pts = (g: Game, id: string): number | null => {
  if (g.black === null) return g.white === id ? BYE_POINTS : null
  if (g.result === null) return null
  if (g.result === '1/2-1/2') return 0.5
  return (g.result === '1-0') === (g.white === id) ? 1 : 0
}

/** Classement : points, puis Buchholz, Sonneborn-Berger, victoires, puis ordre d'inscription. */
export function standings(t: Pick<Tournament, 'players' | 'rounds'>): Row[] {
  const rows = new Map<string, Row>(t.players.map((p) => [p.id, {
    id: p.id, name: p.name, rank: 0, points: 0, played: 0, wins: 0, draws: 0, losses: 0, buchholz: 0, sonnebornBerger: 0, byes: 0, whites: 0, blacks: 0, opponents: [],
  }]))
  for (const round of t.rounds) for (const g of round) {
    if (g.black === null) { const r = rows.get(g.white)!; r.points += BYE_POINTS; r.byes++; continue }
    if (g.result === null) continue
    const w = rows.get(g.white)!, b = rows.get(g.black)!
    const pw = pts(g, g.white)!, pb = pts(g, g.black)!
    w.points += pw; b.points += pb; w.played++; b.played++; w.whites++; b.blacks++
    w.opponents.push(b.id); b.opponents.push(w.id)
    if (pw === 1) { w.wins++; b.losses++ } else if (pb === 1) { b.wins++; w.losses++ } else { w.draws++; b.draws++ }
  }
  for (const round of t.rounds) for (const g of round) {
    if (g.black === null || g.result === null) continue
    const w = rows.get(g.white)!, b = rows.get(g.black)!
    w.sonnebornBerger += pts(g, g.white)! * b.points
    b.sonnebornBerger += pts(g, g.black)! * w.points
  }
  for (const r of rows.values()) r.buchholz = r.opponents.reduce((a, o) => a + rows.get(o)!.points, 0)
  const order = new Map(t.players.map((p, i) => [p.id, i]))
  const sorted = [...rows.values()].sort((a, b) =>
    b.points - a.points || b.buchholz - a.buchholz || b.sonnebornBerger - a.sonnebornBerger || b.wins - a.wins || order.get(a.id)! - order.get(b.id)!)
  sorted.forEach((r, i) => {
    const prev = sorted[i - 1]
    const tied = prev && prev.points === r.points && prev.buchholz === r.buchholz && prev.sonnebornBerger === r.sonnebornBerger && prev.wins === r.wins
    r.rank = tied ? prev.rank : i + 1
  })
  return sorted
}

const colourDiff = (row: Row) => row.whites - row.blacks // > 0 : a eu plus de blancs

/**
 * Appariement suisse (système néerlandais simplifié) :
 * - ordre : points décroissants, puis ordre d'inscription ;
 * - aucun joueur ne rencontre deux fois le même adversaire ;
 * - l'exempt (si n impair) va au joueur le plus bas du classement qui n'en a pas déjà eu ;
 * - couleurs : le joueur qui a eu le plus de blancs prend les noirs.
 * Recherche avec retour arrière : renvoie toujours un appariement valide quand il en existe un.
 */
export function swissPairing(t: Pick<Tournament, 'players' | 'rounds'>): Round | null {
  const rows = standings({ players: t.players, rounds: t.rounds })
  const order = new Map(t.players.map((p, i) => [p.id, i]))
  const list = [...rows].sort((a, b) => b.points - a.points || order.get(a.id)! - order.get(b.id)!)
  const met = new Set<string>()
  for (const r of t.rounds) for (const g of r) if (g.black) { met.add(`${g.white}|${g.black}`); met.add(`${g.black}|${g.white}`) }
  const hadBye = new Set(rows.filter((r) => r.byes > 0).map((r) => r.id))

  const pair = (pool: Row[]): Game[] | null => {
    if (pool.length === 0) return []
    const [p, ...rest] = pool
    for (let i = 0; i < rest.length; i++) {
      const q = rest[i]
      if (met.has(`${p.id}|${q.id}`)) continue
      const sub = pair(rest.filter((_, j) => j !== i))
      if (!sub) continue
      // couleurs : celui qui a eu le plus de blancs joue noir ; égalité → le mieux classé a les blancs
      const pWhite = colourDiff(p) < colourDiff(q) || (colourDiff(p) === colourDiff(q) && order.get(p.id)! < order.get(q.id)!)
      return [{ white: pWhite ? p.id : q.id, black: pWhite ? q.id : p.id, result: null }, ...sub]
    }
    return null
  }

  if (list.length % 2 === 0) {
    const g = pair(list)
    return g
  }
  // n impair : on teste les candidats à l'exempt du plus bas classé au plus haut
  for (let k = list.length - 1; k >= 0; k--) {
    if (hadBye.has(list[k].id)) continue
    const rest = list.filter((_, i) => i !== k)
    const g = pair(rest)
    if (g) return [...g, { white: list[k].id, black: null, result: null }]
  }
  return null
}

export function createTournament(name: string, format: Format, names: string[], totalRounds?: number): Tournament | { error: 'players' | 'rounds' } {
  const clean = names.map((n) => n.trim()).filter(Boolean)
  if (clean.length < 2 || clean.length > 64) return { error: 'players' }
  const players = clean.map((n, i) => ({ id: `p${i + 1}`, name: n }))
  const total = format === 'roundrobin' ? roundRobinRounds(players.length) : (totalRounds ?? defaultSwissRounds(players.length))
  if (format === 'swiss' && (total < 1 || total > maxSwissRounds(players.length))) return { error: 'rounds' }
  const t: Tournament = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: name.trim() || 'Tournoi', format, players, rounds: [], totalRounds: total, createdAt: Date.now() }
  t.rounds = format === 'roundrobin' ? roundRobinSchedule(players) : [swissPairing(t)!]
  return t
}

export const roundComplete = (r: Round) => r.every((g) => g.black === null || g.result !== null)
export const isFinished = (t: Tournament) => t.rounds.length === t.totalRounds && t.rounds.every(roundComplete)
export const canAddRound = (t: Tournament) => t.format === 'swiss' && t.rounds.length < t.totalRounds && roundComplete(t.rounds[t.rounds.length - 1])

/** Ajoute la ronde suivante d'un tournoi suisse (null si impossible). */
export function addSwissRound(t: Tournament): Tournament | null {
  if (!canAddRound(t)) return null
  const next = swissPairing(t)
  return next ? { ...t, rounds: [...t.rounds, next] } : null
}

export function setResult(t: Tournament, roundIdx: number, gameIdx: number, result: Result | null): Tournament {
  const rounds = t.rounds.map((r, i) => (i !== roundIdx ? r : r.map((g, j) => (j === gameIdx && g.black !== null ? { ...g, result } : g))))
  return { ...t, rounds }
}

const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`
/** CSV : classement puis appariements de chaque ronde (BOM UTF-8 pour Excel). */
export function tournamentCsv(t: Tournament, labels: { rank: string; name: string; points: string; played: string; wins: string; draws: string; losses: string; buchholz: string; sb: string; round: string; white: string; black: string; result: string; bye: string }): string {
  const rows = standings(t)
  const out: string[] = [q(t.name)]
  out.push([labels.rank, labels.name, labels.points, labels.played, labels.wins, labels.draws, labels.losses, labels.buchholz, labels.sb].map(q).join(','))
  for (const r of rows) out.push([r.rank, q(r.name), r.points, r.played, r.wins, r.draws, r.losses, r.buchholz, r.sonnebornBerger].join(','))
  out.push('')
  out.push([labels.round, labels.white, labels.black, labels.result].map(q).join(','))
  const name = (id: string) => t.players.find((p) => p.id === id)!.name
  t.rounds.forEach((round, i) => round.forEach((g) => out.push([i + 1, q(name(g.white)), g.black ? q(name(g.black)) : q(labels.bye), q(g.black ? (g.result ?? '') : '')].join(','))))
  return '﻿' + out.join('\r\n') + '\r\n'
}
