import { describe, expect, it } from 'vitest'
import { hasPin, isValidPin, removePin, resetWithRecovery, setPin, sha256, verify, LOCK_MS, MAX_TRIES, type KV } from './pin'

const mem = (): KV => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) } }

describe('sha256', () => {
  it('vecteurs de référence', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
    expect(sha256('é'.repeat(100))).toHaveLength(64)
  })
})
describe('code enseignant', () => {
  it('format : 4 à 8 chiffres', () => { expect(isValidPin('1234')).toBe(true); expect(isValidPin('123')).toBe(false); expect(isValidPin('12a4')).toBe(false); expect(isValidPin('123456789')).toBe(false) })
  it('sans code : accès libre ; avec code : bon/mauvais', () => {
    const kv = mem()
    expect(hasPin(kv)).toBe(false); expect(verify(kv, 'x', 0).ok).toBe(true)
    expect(setPin(kv, '12').ok).toBe(false)
    expect(setPin(kv, '2468').ok).toBe(true)
    expect(hasPin(kv)).toBe(true)
    expect(verify(kv, '2468', 0).ok).toBe(true)
    expect(verify(kv, '1111', 0)).toEqual({ ok: false, reason: 'wrong', triesLeft: MAX_TRIES - 1 })
  })
  it('le code n’est pas stocké en clair', () => {
    const kv = mem(); setPin(kv, '2468')
    expect(JSON.stringify(kv.getItem('chess-academy.teacherPin.v1'))).not.toContain('2468')
  })
  it('blocage 30 s après 5 erreurs, puis déblocage', () => {
    const kv = mem(); setPin(kv, '2468')
    for (let i = 0; i < MAX_TRIES - 1; i++) expect(verify(kv, '0000', 1000).ok).toBe(false)
    const r = verify(kv, '0000', 1000)
    expect(r).toEqual({ ok: false, reason: 'locked', retryInMs: LOCK_MS })
    expect(verify(kv, '2468', 1000 + 5000)).toMatchObject({ ok: false, reason: 'locked' }) // même le bon code est refusé pendant le blocage
    expect(verify(kv, '2468', 1000 + LOCK_MS + 1).ok).toBe(true)
  })
  it('code de secours : supprime le code ; un faux code de secours échoue', () => {
    const kv = mem(); const r = setPin(kv, '2468')
    if (!r.ok) throw new Error()
    expect(r.recovery).toMatch(/^[A-Z2-9]{12}$/)
    expect(resetWithRecovery(kv, 'AAAAAAAAAAAA')).toBe(false); expect(hasPin(kv)).toBe(true)
    expect(resetWithRecovery(kv, r.recovery.toLowerCase())).toBe(true); expect(hasPin(kv)).toBe(false)
  })
  it('suppression', () => { const kv = mem(); setPin(kv, '1357'); removePin(kv); expect(hasPin(kv)).toBe(false) })
})
