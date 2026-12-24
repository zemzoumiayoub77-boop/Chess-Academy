import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { PUZZLES } from '../content/puzzles'
import { OPERA_GAME, framesOf } from '../content/showcase'
import { dailyPuzzle } from '../content/daily'
import ar from '../i18n/ar'
import fr from '../i18n/fr'
import en from '../i18n/en'
import { DEFAULT_APPEARANCE, readAppearance } from './appearance'
import { GEOMETRIC, STAUNTON } from './shapes'
import { slides, soundOf } from './transition'

const after = (fen: string, san: string) => { const c = new Chess(fen); c.move(san); return c.fen() }

describe('transitions de l’échiquier', () => {
  it('tout coup légal glisse de sa case de départ à sa case d’arrivée, dans les deux sens', () => {
    let n = 0
    for (const p of PUZZLES) {
      for (const m of new Chess(p.fen).moves({ verbose: true })) {
        expect(slides(m.before, m.after), `${p.id} ${m.san}`).toContainEqual({ from: m.from, to: m.to })
        expect(slides(m.after, m.before), `${p.id} ${m.san} annulé`).toContainEqual({ from: m.to, to: m.from })
        n++
      }
    }
    expect(n).toBeGreaterThan(1000)
  }, 60_000)
  it('le roque déplace le roi et la tour ; la prise en passant et la promotion glissent aussi', () => {
    const castle = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'
    expect(slides(castle, after(castle, 'O-O'))).toEqual(expect.arrayContaining([{ from: 'e1', to: 'g1' }, { from: 'h1', to: 'f1' }]))
    expect(slides(castle, after(castle, 'O-O-O'))).toEqual(expect.arrayContaining([{ from: 'e1', to: 'c1' }, { from: 'a1', to: 'd1' }]))
    const ep = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'
    expect(slides(ep, after(ep, 'exd6'))).toEqual([{ from: 'e5', to: 'd6' }])
    const promo = '1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1'
    expect(slides(promo, after(promo, 'axb8=N'))).toEqual([{ from: 'a7', to: 'b8' }])
  })
  it('une position sans rapport n’est pas animée', () => {
    expect(slides(new Chess().fen(), PUZZLES[0].fen)).toEqual([])
    expect(slides(PUZZLES[0].fen, PUZZLES[0].fen)).toEqual([])
  })
  it('choisit le bon son, et reste muet pour une annulation', () => {
    const start = new Chess().fen()
    expect(soundOf(start, after(start, 'e4'))).toBe('move')
    expect(soundOf(after(start, 'e4'), start)).toBeNull()
    const cases: [string, string, string][] = [
      ['4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'exd5', 'capture'],
      ['4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'O-O', 'castle'],
      ['4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'Rh8+', 'check'],
      ['8/P7/8/7k/8/8/8/4K3 w - - 0 1', 'a8=Q', 'promote'],
      ['6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'Ra8#', 'end'],
    ]
    for (const [fen, san, want] of cases) expect(soundOf(fen, after(fen, san)), san).toBe(want)
  })
})

describe('apparence', () => {
  it('réglages anciens ou abîmés : valeurs par défaut', () => {
    for (const bad of [null, 3, {}, { boardTheme: 'x', pieceSet: 4, sound: 'oui' }]) expect(readAppearance(bad)).toEqual(DEFAULT_APPEARANCE)
    expect(readAppearance({ boardTheme: 'wood', pieceSet: 'royal', sound: false, animations: false }))
      .toEqual({ boardTheme: 'wood', pieceSet: 'royal', sound: false, animations: false })
  })
  it('chaque jeu dessiné contient les 6 pièces', () => {
    for (const set of [STAUNTON, GEOMETRIC]) for (const p of 'pnbrqk') expect(set[p as 'p'].body.length).toBeGreaterThan(1)
  })
})

describe('accueil', () => {
  it('partie de l’Opéra : 33 demi-coups légaux, mat final', () => {
    const c = new Chess()
    for (const san of OPERA_GAME) expect(c.move(san).san).toBe(san)
    expect(OPERA_GAME.length).toBe(33)
    expect(c.isCheckmate()).toBe(true)
    expect(framesOf(OPERA_GAME).at(-1)!.fen).toBe(c.fen())
  })
  it('problème du jour : stable dans la journée, tous les problèmes passent avant répétition', () => {
    expect(dailyPuzzle(new Date(2026, 0, 5, 0, 1)).id).toBe(dailyPuzzle(new Date(2026, 0, 5, 23, 59)).id)
    const ids = PUZZLES.map((_, i) => dailyPuzzle(new Date(2026, 0, 1 + i)).id)
    expect(new Set(ids).size).toBe(PUZZLES.length)
  })
  it('traductions : mêmes clés, aucun texte vide', () => {
    for (const d of [fr, en]) {
      expect(Object.keys(d).sort()).toEqual(Object.keys(ar).sort())
      for (const [k, v] of Object.entries(d)) expect(v.trim(), k).not.toBe('')
    }
    for (const [k, v] of Object.entries(ar)) expect(v.trim(), k).not.toBe('')
  })
})
