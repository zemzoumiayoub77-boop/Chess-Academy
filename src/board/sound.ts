import type { BoardSound } from './transition'

/**
 * Sons entièrement synthétisés avec Web Audio : aucun fichier, aucun téléchargement.
 * Le navigateur exige un premier geste de l'utilisateur ; avant cela on reste muet.
 */
export type SoundName = BoardSound | 'good' | 'bad' | 'win'

let ctx: AudioContext | null = null
let enabled = true
export function setSoundEnabled(on: boolean) { enabled = on }

/** Coup de bois : bruit filtré très court + résonance grave. */
function knock(c: AudioContext, at: number, freq: number, gain: number) {
  const len = 0.05
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
  const src = c.createBufferSource(); src.buffer = buf
  const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq * 6; filter.Q.value = 1.2
  const g = c.createGain(); g.gain.value = gain
  src.connect(filter).connect(g).connect(c.destination)
  src.start(at)
  tone(c, at, freq, 0.09, gain * 0.7, 'sine')
}

function tone(c: AudioContext, at: number, freq: number, dur: number, gain: number, type: OscillatorType = 'triangle') {
  const o = c.createOscillator(); o.type = type; o.frequency.value = freq
  const g = c.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(gain, at + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(c.destination)
  o.start(at); o.stop(at + dur + 0.02)
}

const PLAY: Record<SoundName, (c: AudioContext, t: number) => void> = {
  move: (c, t) => knock(c, t, 190, 0.5),
  capture: (c, t) => { knock(c, t, 260, 0.6); knock(c, t + 0.055, 150, 0.6) },
  castle: (c, t) => { knock(c, t, 190, 0.5); knock(c, t + 0.13, 210, 0.5) },
  check: (c, t) => { knock(c, t, 190, 0.45); tone(c, t + 0.04, 740, 0.22, 0.13); tone(c, t + 0.14, 988, 0.26, 0.11) },
  promote: (c, t) => { knock(c, t, 190, 0.45); [523, 659, 784].forEach((f, i) => tone(c, t + 0.05 + i * 0.08, f, 0.28, 0.12)) },
  end: (c, t) => { knock(c, t, 150, 0.6); [392, 523, 659].forEach((f) => tone(c, t + 0.08, f, 0.9, 0.08)) },
  good: (c, t) => { tone(c, t, 659, 0.18, 0.12); tone(c, t + 0.1, 880, 0.3, 0.12) },
  bad: (c, t) => { tone(c, t, 196, 0.2, 0.14); tone(c, t + 0.11, 165, 0.28, 0.14) },
  win: (c, t) => [523, 659, 784, 1047].forEach((f, i) => tone(c, t + i * 0.11, f, i === 3 ? 0.7 : 0.25, 0.12)),
}

export function playSound(name: SoundName, delay = 0) {
  if (!enabled || typeof AudioContext === 'undefined') return
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') ctx.resume().catch(() => {}) // suspendu, ou interrompu (appel, écran verrouillé)
    PLAY[name](ctx, ctx.currentTime + 0.005 + delay)
  } catch { /* audio indisponible : l'application reste utilisable sans son */ }
}
