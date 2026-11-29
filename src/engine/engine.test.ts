import { describe, expect, it } from 'vitest'
import { LEVELS, levelById } from './levels'
import { toCp, uciToMove } from './uci'

describe('moteur : configuration', () => {
  it('8 niveaux numérotés 1..8, Elo croissant quand il est défini', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    const elos = LEVELS.map((l) => l.approxElo).filter((x): x is number => x !== null)
    expect([...elos].sort((a, b) => a - b)).toEqual(elos)
    for (const l of LEVELS) expect(l.go.depth || l.go.movetime).toBeTruthy()
  })
  it('niveau inconnu : repli sur le niveau 3', () => expect(levelById(99).id).toBe(3))
  it('uciToMove gère la promotion', () => {
    expect(uciToMove('e2e4')).toEqual({ from: 'e2', to: 'e4', promotion: undefined })
    expect(uciToMove('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
  })
  it('toCp : mat > tout centipion, mat plus court = meilleur', () => {
    const cp = { multipv: 1, depth: 1, pv: [] }
    expect(toCp({ ...cp, kind: 'mate', value: 2 })).toBeGreaterThan(toCp({ ...cp, kind: 'mate', value: 5 }))
    expect(toCp({ ...cp, kind: 'mate', value: 9 })).toBeGreaterThan(toCp({ ...cp, kind: 'cp', value: 3000 }))
    expect(toCp({ ...cp, kind: 'mate', value: -1 })).toBeLessThan(-9000)
  })
})
