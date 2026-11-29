import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { canMate, flagResult, format, newClock, pause, press, resume, tick } from './clock'

describe('pendule', () => {
  it('ne tourne pas avant le premier coup ; le 1er coup des Blancs lance la pendule noire', () => {
    let c = newClock(300_000, 0)
    expect(tick(c, 5000).white).toBe(300_000)
    c = press(c, 'w', 1000)
    expect(c.running).toBe('b')
    c = tick(c, 4000)
    expect(c.black).toBe(297_000)
    expect(c.white).toBe(300_000)
  })
  it('incrément ajouté au joueur qui vient de jouer', () => {
    let c = newClock(60_000, 2000)
    c = press(c, 'w', 0)           // blanc joue instantanément (+2 s)
    expect(c.white).toBe(62_000)
    c = press(c, 'b', 5000)        // noir a pris 5 s, +2 s
    expect(c.black).toBe(57_000)
    expect(c.running).toBe('w')
  })
  it('chute du drapeau : temps à 0, pendule arrêtée, drapeau levé', () => {
    let c = newClock(3000, 0)
    c = press(c, 'w', 0)
    c = tick(c, 3500)
    expect(c.flagged).toBe('b'); expect(c.black).toBe(0); expect(c.running).toBeNull()
    expect(press(c, 'b', 4000).flagged).toBe('b') // plus aucun effet
  })
  it('pause / reprise ne perd ni ne gagne de temps', () => {
    let c = press(newClock(10_000, 0), 'w', 0)
    c = pause(c, 2000)
    expect(c.black).toBe(8000)
    c = resume(c, 'b', 50_000)
    c = tick(c, 51_000)
    expect(c.black).toBe(7000)
  })
  it('format m:ss', () => { expect(format(300_000)).toBe('5:00'); expect(format(61_000)).toBe('1:01'); expect(format(999)).toBe('0:01'); expect(format(0)).toBe('0:00') })
})

describe('règle du temps (FIDE)', () => {
  it('roi seul ou roi + 1 pièce mineure : pas de mat possible → nulle', () => {
    const k = new Chess('8/8/8/4k3/8/8/8/R3K3 w - - 0 1')
    expect(flagResult(k, 'b')).toBe('w')   // blanc a une tour : il gagne au temps
    expect(flagResult(k, 'w')).toBe('draw') // noir n'a que le roi : nulle si les Blancs tombent
    const kn = new Chess('8/8/8/4k3/8/8/8/N3K3 w - - 0 1')
    expect(canMate(kn, 'w')).toBe(false)
    const kbb = new Chess('8/8/8/4k3/8/8/8/B1B1K3 w - - 0 1')
    expect(canMate(kbb, 'w')).toBe(true)
    const kp = new Chess('8/8/8/4k3/8/8/4P3/4K3 w - - 0 1')
    expect(canMate(kp, 'w')).toBe(true)
  })
})
