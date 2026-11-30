import { describe, expect, it } from 'vitest'
import { ALL_LESSONS } from './lessons'
import puzzles from './puzzles.json'
import openings from './openings.json'
import { englishOf } from './english'
import { pick } from './lessons'

const collect = (x: unknown, out: { fr: string; en?: string; ar?: string }[]) => {
  if (Array.isArray(x)) x.forEach((v) => collect(v, out))
  else if (x && typeof x === 'object') {
    const o = x as Record<string, unknown>
    if (typeof o.fr === 'string' || typeof o.ar === 'string') out.push(o as { fr: string; en?: string; ar?: string })
    else Object.values(o).forEach((v) => collect(v, out))
  }
}
const all: { fr: string; en?: string; ar?: string }[] = []
collect(ALL_LESSONS, all); collect(puzzles, all); collect(openings, all)

describe('contenu en anglais', () => {
  it('chaque texte (leçons, problèmes, ouvertures) a une version arabe, française ET anglaise', () => {
    expect(all.length).toBeGreaterThan(1800)
    const bad = all.filter((t) => !t.ar || !t.fr || !(t.en ?? englishOf(t.fr)))
    expect(bad.map((t) => t.fr).slice(0, 5)).toEqual([])
  })
  it('l’anglais ne contient pas de mots français courants (contrôle de qualité)', () => {
    const french = /\b(le|la|les|des|une|est|pour|avec|dans|sur|qui|que|pas|sont|du|au|aux|ou)\b/i
    const bad = all.map((t) => pick(t as never, 'en')).filter((s) => french.test(s))
    expect(bad.slice(0, 8)).toEqual([])
  })
  it('notation anglaise des coups (pas de T/C/F/D français collés à une case)', () => {
    const bad = all.map((t) => pick(t as never, 'en')).filter((s) => /\b[TCFD]x?[a-h][1-8]\b/.test(s))
    expect(bad.slice(0, 8)).toEqual([])
  })
  it('modèles générés', () => {
    expect(englishOf('Le coup se joue avec la dame.')).toBe('The move is played with the queen.')
    expect(englishOf('Mat en 1 coup : Qxf7#. Vérifié exhaustivement par le moteur de règles et par Stockfish.')).toContain('Mate in 1 move: Qxf7#')
  })
})
