/**
 * Code secret du mode enseignant. Protection LOCALE (empêche un élève de passer en mode enseignant par curiosité) :
 * le code est stocké haché (SHA-256 salé, itéré) dans le navigateur. Quelqu'un qui maîtrise les outils de
 * développement du navigateur peut la contourner : ce n'est pas un coffre-fort.
 */
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

const KEY = 'chess-academy.teacherPin.v1'
export const MAX_TRIES = 5
export const LOCK_MS = 30_000
const ITER = 5000

// SHA-256 en JavaScript pur : crypto.subtle n'existe pas en http simple (réseau local), donc pas de dépendance.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])
const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

export function sha256(msg: string): string {
  const bytes = new TextEncoder().encode(msg)
  const l = bytes.length
  const padded = new Uint8Array(((l + 9 + 63) >> 6) << 6)
  padded.set(bytes); padded[l] = 0x80
  const dv = new DataView(padded.buffer)
  dv.setUint32(padded.length - 4, (l * 8) >>> 0); dv.setUint32(padded.length - 8, Math.floor((l * 8) / 2 ** 32))
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  for (let o = 0; o < padded.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h
  }
  return [...H].map((x) => x.toString(16).padStart(8, '0')).join('')
}

const slow = (secret: string, salt: string) => { let h = sha256(salt + ':' + secret); for (let i = 0; i < ITER; i++) h = sha256(h + salt); return h }
const rand = (n: number, alphabet: string) => {
  const a = new Uint32Array(n); crypto.getRandomValues(a)
  return [...a].map((x) => alphabet[x % alphabet.length]).join('')
}

interface Stored { salt: string; hash: string; recHash: string; fails: number; lockedUntil: number }
const read = (kv: KV): Stored | null => {
  try {
    const p = JSON.parse(kv.getItem(KEY) ?? 'null')
    return p && typeof p.salt === 'string' && typeof p.hash === 'string' && typeof p.recHash === 'string' ? { fails: 0, lockedUntil: 0, ...p } : null
  } catch { return null }
}

export const isValidPin = (pin: string) => /^\d{4,8}$/.test(pin)
export const hasPin = (kv: KV) => read(kv) !== null

/** Définit (ou remplace) le code ; renvoie le code de secours à noter (affiché une seule fois). */
export function setPin(kv: KV, pin: string): { ok: true; recovery: string } | { ok: false } {
  if (!isValidPin(pin)) return { ok: false }
  const salt = rand(16, '0123456789abcdef')
  const recovery = rand(12, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789')
  kv.setItem(KEY, JSON.stringify({ salt, hash: slow(pin, salt), recHash: slow(recovery, salt), fails: 0, lockedUntil: 0 } satisfies Stored))
  return { ok: true, recovery }
}
export const removePin = (kv: KV) => kv.removeItem(KEY)

export type Check = { ok: true } | { ok: false; reason: 'wrong' | 'locked'; retryInMs?: number; triesLeft?: number }

/** Vérifie le code ; 5 erreurs de suite → blocage de 30 s. */
export function verify(kv: KV, pin: string, now: number): Check {
  const s = read(kv)
  if (!s) return { ok: true }
  if (s.lockedUntil > now) return { ok: false, reason: 'locked', retryInMs: s.lockedUntil - now }
  if (slow(pin, s.salt) === s.hash) { kv.setItem(KEY, JSON.stringify({ ...s, fails: 0, lockedUntil: 0 })); return { ok: true } }
  const fails = s.fails + 1
  const locked = fails >= MAX_TRIES
  kv.setItem(KEY, JSON.stringify({ ...s, fails: locked ? 0 : fails, lockedUntil: locked ? now + LOCK_MS : 0 }))
  return locked ? { ok: false, reason: 'locked', retryInMs: LOCK_MS } : { ok: false, reason: 'wrong', triesLeft: MAX_TRIES - fails }
}

/** Code de secours : si correct, supprime le code (il faudra en définir un nouveau). */
export function resetWithRecovery(kv: KV, recovery: string): boolean {
  const s = read(kv)
  if (!s || slow(recovery.trim().toUpperCase(), s.salt) !== s.recHash) return false
  removePin(kv); return true
}
