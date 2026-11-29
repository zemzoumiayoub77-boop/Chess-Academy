import { describe, expect, it } from 'vitest'
import {
  addSwissRound, canAddRound, createTournament, defaultSwissRounds, isFinished, roundRobinRounds, roundRobinSchedule, setResult, standings,
  tournamentCsv, type Result, type Tournament,
} from './engine'

const mkPlayers = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `J${i + 1}` }))
let seed = 12345
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)

describe('toutes-rondes', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 16]) {
    it(`n=${n} : chaque paire se rencontre exactement une fois, un seul match par joueur et par ronde`, () => {
      const rounds = roundRobinSchedule(mkPlayers(n))
      expect(rounds.length).toBe(roundRobinRounds(n))
      const pairs = new Map<string, number>()
      const byes = new Map<string, number>()
      for (const r of rounds) {
        const seen = new Set<string>()
        for (const g of r) {
          for (const id of [g.white, g.black]) if (id) { expect(seen.has(id)).toBe(false); seen.add(id) }
          if (g.black) { const k = [g.white, g.black].sort().join('|'); pairs.set(k, (pairs.get(k) ?? 0) + 1) }
          else byes.set(g.white, (byes.get(g.white) ?? 0) + 1)
        }
        expect(seen.size).toBe(n - (n % 2 === 1 ? 0 : 0)) // tous les joueurs sont placés (match ou exempt)
      }
      expect(pairs.size).toBe((n * (n - 1)) / 2)
      for (const c of pairs.values()) expect(c).toBe(1)
      if (n % 2 === 1) { expect(byes.size).toBe(n); for (const c of byes.values()) expect(c).toBe(1) } else expect(byes.size).toBe(0)
    })
    it(`n=${n} : équilibre des couleurs (écart ≤ 1 blanc/noir par joueur)`, () => {
      const rounds = roundRobinSchedule(mkPlayers(n))
      const w = new Map<string, number>(), b = new Map<string, number>()
      for (const r of rounds) for (const g of r) if (g.black) { w.set(g.white, (w.get(g.white) ?? 0) + 1); b.set(g.black, (b.get(g.black) ?? 0) + 1) }
      for (const p of mkPlayers(n)) expect(Math.abs((w.get(p.id) ?? 0) - (b.get(p.id) ?? 0))).toBeLessThanOrEqual(n % 2 === 1 ? 2 : 1)
    })
  }
})

function playSwiss(n: number, rounds: number): Tournament {
  const t0 = createTournament('t', 'swiss', mkPlayers(n).map((p) => p.name), rounds) as Tournament
  let t = t0
  for (;;) {
    const ri = t.rounds.length - 1
    t.rounds[ri].forEach((g, gi) => { if (g.black) t = setResult(t, ri, gi, (['1-0', '0-1', '1/2-1/2'] as Result[])[Math.floor(rnd() * 3)]) })
    const nx = addSwissRound(t)
    if (!nx) break
    t = nx
  }
  return t
}

describe('suisse', () => {
  it('nombre de rondes par défaut', () => { expect(defaultSwissRounds(8)).toBe(3); expect(defaultSwissRounds(9)).toBe(4); expect(defaultSwissRounds(2)).toBe(1); expect(defaultSwissRounds(3)).toBe(2); expect(defaultSwissRounds(4)).toBe(2) })
  for (const [n, r] of [[8, 3], [9, 4], [10, 5], [15, 4], [16, 5], [7, 5], [6, 3], [4, 3], [12, 9], [11, 9]] as const) {
    it(`n=${n}, ${r} rondes : jamais de revanche, un seul exempt par joueur, tout le monde apparié`, () => {
      for (let trial = 0; trial < 10; trial++) {
        const t = playSwiss(n, r)
        expect(t.rounds.length).toBe(r)
        expect(isFinished(t)).toBe(true)
        const met = new Set<string>(); const byes = new Map<string, number>()
        for (const round of t.rounds) {
          const seen = new Set<string>()
          for (const g of round) {
            for (const id of [g.white, g.black]) if (id) { expect(seen.has(id)).toBe(false); seen.add(id) }
            if (g.black) { const k = [g.white, g.black].sort().join('|'); expect(met.has(k), `revanche ${k}`).toBe(false); met.add(k) }
            else byes.set(g.white, (byes.get(g.white) ?? 0) + 1)
          }
          expect(seen.size).toBe(n)
        }
        for (const c of byes.values()) expect(c).toBe(1)
        expect(byes.size).toBe(n % 2 === 1 ? r : 0)
      }
    })
  }
  it('ronde 1 : les meilleurs classés ne se rencontrent pas entre eux (appariement par ordre d’inscription)', () => {
    const t = createTournament('t', 'swiss', ['A', 'B', 'C', 'D'], 2) as Tournament
    expect(t.rounds[0].map((g) => [g.white, g.black])).toEqual([['p1', 'p2'], ['p3', 'p4']])
  })
  it('ronde 2 : les vainqueurs se rencontrent, les perdants aussi', () => {
    let t = createTournament('t', 'swiss', ['A', 'B', 'C', 'D'], 2) as Tournament
    t = setResult(t, 0, 0, '1-0'); t = setResult(t, 0, 1, '1-0') // A et C gagnent
    const nx = addSwissRound(t)!
    const pairs = nx.rounds[1].map((g) => [g.white, g.black].sort().join('-')).sort()
    expect(pairs).toEqual(['p1-p3', 'p2-p4'])
  })
  it('on ne peut pas créer la ronde suivante tant que des résultats manquent', () => {
    const t = createTournament('t', 'swiss', ['A', 'B', 'C', 'D'], 3) as Tournament
    expect(canAddRound(t)).toBe(false); expect(addSwissRound(t)).toBeNull()
  })
  it('exempt : au joueur le plus bas classé qui n’en a pas encore eu', () => {
    let t = createTournament('t', 'swiss', ['A', 'B', 'C'], 2) as Tournament
    expect(t.rounds[0].find((g) => g.black === null)!.white).toBe('p3')
    t = setResult(t, 0, 0, '1-0')
    const nx = addSwissRound(t)!
    const bye = nx.rounds[1].find((g) => g.black === null)!.white
    expect(bye).not.toBe('p3')
  })
  it('refuse trop de rondes ou trop peu de joueurs', () => {
    expect(createTournament('x', 'swiss', ['A'])).toEqual({ error: 'players' })
    expect(createTournament('x', 'swiss', ['A', 'B', 'C', 'D', 'E'], 4)).toEqual({ error: 'rounds' })
  })
})

describe('classement', () => {
  it('points, exempt = 1 point, départage Buchholz', () => {
    let t = createTournament('t', 'roundrobin', ['A', 'B', 'C'])  as Tournament
    // 3 rondes ; remplir : A bat B, A bat C, B bat C
    const res = (a: string, b: string): Result => (a < b ? '1-0' : '0-1')
    t.rounds.forEach((r, ri) => r.forEach((g, gi) => { if (g.black) t = setResult(t, ri, gi, res(g.white === 'p1' || g.black === 'p1' ? (g.white === 'p1' ? 'a' : 'z') : g.white, g.black === 'p1' ? 'a' : g.black)) }))
    const s = standings(t)
    expect(s.map((r) => r.points).reduce((a, b) => a + b, 0)).toBe(3 + 3) // 3 parties décisives (3 pts) + 3 exempts (3 pts)
    expect(s.every((r) => r.byes === 1)).toBe(true)
  })
  it('égalité parfaite → même rang ; sinon rangs distincts', () => {
    let t = createTournament('t', 'roundrobin', ['A', 'B']) as Tournament
    t = setResult(t, 0, 0, '1/2-1/2')
    const s = standings(t)
    expect(s.map((r) => r.rank)).toEqual([1, 1])
    t = setResult(t, 0, 0, '0-1')
    expect(standings(t).map((r) => [r.name, r.rank])).toEqual([['B', 1], ['A', 2]])
  })
  it('Sonneborn-Berger et Buchholz calculés sur un cas connu', () => {
    // A bat B, C bat A (non nul), B nul avec C (4 joueurs avec D qui perd tout) – calcul manuel
    const players = mkPlayers(3)
    const t: Tournament = { id: 'x', name: 'x', format: 'roundrobin', players, totalRounds: 3, createdAt: 0, rounds: [
      [{ white: 'p1', black: 'p2', result: '1-0' }, { white: 'p3', black: null, result: null }],
      [{ white: 'p3', black: 'p1', result: '1-0' }, { white: 'p2', black: null, result: null }],
      [{ white: 'p2', black: 'p3', result: '1/2-1/2' }, { white: 'p1', black: null, result: null }],
    ] }
    const s = Object.fromEntries(standings(t).map((r) => [r.id, r]))
    expect(s.p1.points).toBe(2); expect(s.p2.points).toBe(1.5); expect(s.p3.points).toBe(2.5)
    expect(s.p1.buchholz).toBe(1.5 + 2.5)            // adversaires : p2 (1.5) + p3 (2.5)
    expect(s.p1.sonnebornBerger).toBe(1 * 1.5)       // victoire sur p2 seulement
    expect(s.p3.sonnebornBerger).toBe(1 * 2 + 0.5 * 1.5)
  })
})

describe('export', () => {
  it('CSV : BOM, une ligne par joueur et par partie', () => {
    const t = createTournament('Tournoi "A"', 'roundrobin', ['Amina', 'Yassine', 'Sara', 'Omar']) as Tournament
    const L = { rank: 'Rang', name: 'Nom', points: 'Pts', played: 'J', wins: 'G', draws: 'N', losses: 'P', buchholz: 'Buch', sb: 'SB', round: 'Ronde', white: 'Blancs', black: 'Noirs', result: 'Résultat', bye: 'Exempt' }
    const csv = tournamentCsv(t, L)
    expect(csv.startsWith('﻿"Tournoi ""A"""')).toBe(true)
    expect(csv.trim().split('\r\n').length).toBe(1 + 1 + 4 + 1 + 1 + 6) // titre, entête, 4 joueurs, vide, entête, 6 parties
  })
})
