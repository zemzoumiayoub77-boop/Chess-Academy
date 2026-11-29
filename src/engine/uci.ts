import { Chess } from 'chess.js'
import { levelById, type Level } from './levels'

export interface EngineLine { multipv: number; depth: number; kind: 'cp' | 'mate'; value: number; pv: string[] }
export interface SearchResult { best: string; lines: Record<number, EngineLine> }

/** Score en centipions du point de vue du camp au trait ; les mats sont ramenés à ±(10000 − n). */
export const toCp = (l: EngineLine) => (l.kind === 'mate' ? (l.value > 0 ? 10000 - l.value : -10000 - l.value) : l.value)

/**
 * Enveloppe UCI autour du Web Worker Stockfish (WASM, fichiers locaux dans /engine).
 * Les recherches sont sérialisées : une nouvelle recherche arrête la précédente et attend sa fin.
 */
export class UciEngine {
  private worker: Worker
  private listeners = new Set<(line: string) => void>()
  private tail: Promise<unknown> = Promise.resolve()
  private active: (() => void) | null = null
  readonly ready: Promise<void>
  failed: string | null = null

  constructor(url = `${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`) {
    this.worker = new Worker(url)
    this.worker.onmessage = (e: MessageEvent) => this.listeners.forEach((f) => f(String(e.data)))
    this.ready = new Promise<void>((resolve, reject) => {
      this.worker.onerror = (e) => { this.failed = e.message || 'worker error'; reject(new Error(this.failed)) }
      const off = this.on((l) => { if (l === 'uciok') { this.send('isready') } else if (l === 'readyok') { off(); resolve() } })
      this.send('uci')
    })
    this.ready.catch(() => undefined)
  }

  private on(f: (line: string) => void) { this.listeners.add(f); return () => this.listeners.delete(f) }
  private send(cmd: string) { this.worker.postMessage(cmd) }

  /** Lance une recherche (profondeur et/ou durée). Résout avec le meilleur coup UCI et les lignes (multipv). */
  search(fen: string, go: { depth?: number; movetime?: number }, opts: { multipv?: number; level?: Level; onInfo?: (l: EngineLine) => void } = {}): Promise<SearchResult> {
    this.active?.() // arrête la recherche en cours (elle résout avec son meilleur coup actuel)
    const run = async (): Promise<SearchResult> => {
      await this.ready
      return new Promise<SearchResult>((resolve) => {
        const lines: Record<number, EngineLine> = {}
        const off = this.on((line) => {
          const m = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)$/.exec(line)
          if (m) {
            const pv = m[5].trim().split(/\s+/)
            lines[+m[2]] = { multipv: +m[2], depth: +m[1], kind: m[3] as 'cp' | 'mate', value: +m[4], pv }
            opts.onInfo?.(lines[+m[2]])
          }
          const b = /^bestmove (\S+)/.exec(line)
          if (b) { off(); this.active = null; resolve({ best: b[1], lines }) }
        })
        this.send('ucinewgame')
        const lv = opts.level
        if (lv) for (const [k, v] of Object.entries(lv.options)) this.send(`setoption name ${k} value ${v}`)
        else { this.send('setoption name UCI_LimitStrength value false'); this.send('setoption name Skill Level value 20') }
        this.send(`setoption name MultiPV value ${opts.multipv ?? 1}`)
        this.send(`position fen ${fen}`)
        const parts = ['go']
        if (go.depth) parts.push('depth', String(go.depth))
        if (go.movetime) parts.push('movetime', String(go.movetime))
        this.active = () => this.send('stop')
        this.send(parts.join(' '))
      })
    }
    const p = this.tail.then(run, run)
    this.tail = p.catch(() => undefined)
    return p
  }

  /** Coup de l'ordinateur pour un niveau donné. */
  async play(fen: string, levelId: number): Promise<SearchResult> {
    const lv = levelById(levelId)
    if (lv.random && Math.random() < lv.random) {
      // niveaux débutants : parfois un coup légal au hasard (le moteur seul, même limité, reste trop fort pour un débutant)
      const legal = new Chess(fen).moves({ verbose: true })
      if (legal.length) {
        const m = legal[Math.floor(Math.random() * legal.length)]
        return { best: m.from + m.to + (m.promotion ?? ''), lines: {} }
      }
    }
    return this.search(fen, lv.go, { level: lv })
  }

  stop() { this.active?.() }
  terminate() { this.worker.terminate() }
}

/** Convertit un coup UCI ("e2e4", "e7e8q") en objet pour chess.js. */
export const uciToMove = (u: string) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u.length > 4 ? u[4] : undefined })
