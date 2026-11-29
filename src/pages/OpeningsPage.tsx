import { useState } from 'react'
import { Link } from 'react-router-dom'
import { OPENINGS, fenAfter } from '../content/openings'
import { pick } from '../content/lessons'
import { useLessonProgress } from '../state/progress'
import { useSettings, type TKey } from '../state/settings'
import type { Opening } from '../content/types'

type Filter = 'all' | 'white' | 'black'

export function movesPreview(op: Opening, n = 6): string {
  const parts: string[] = []
  op.line.slice(0, n).forEach((m, i) => parts.push(i % 2 === 0 ? `${i / 2 + 1}.${m.san}` : m.san))
  return parts.join(' ')
}

export default function OpeningsPage() {
  const { t, lang } = useSettings()
  const { progress } = useLessonProgress()
  const [filter, setFilter] = useState<Filter>('all')
  const list = OPENINGS.filter((o) => filter === 'all' || o.side === filter)
  const known = list.filter((o) => progress[`opening:${o.id}`]?.completed).length
  const tab = (f: Filter, label: TKey) => (
    <button
      key={f}
      aria-pressed={filter === f}
      onClick={() => setFilter(f)}
      className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${filter === f ? 'border-gold bg-green text-white' : 'border-line bg-surface-2 hover:border-gold'}`}
    >
      {t(label)}
    </button>
  )

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-line bg-gradient-to-br from-green/30 via-surface to-surface p-6">
        <h2 className="text-2xl font-extrabold">{t('nav.openings')}</h2>
        <p className="mt-1 text-muted">{t('openings.intro')}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {tab('all', 'openings.all')}
          {tab('white', 'openings.white')}
          {tab('black', 'openings.black')}
          <span className="ms-auto text-sm font-bold" data-testid="known-count">{known}/{list.length} {t('openings.known')}</span>
        </div>
      </header>

      {([1, 2, 3] as const).map((lv) => {
        const items = list.filter((o) => o.level === lv)
        if (!items.length) return null
        return (
          <section key={lv}>
            <h3 className="mb-3 text-lg font-extrabold text-gold-soft">{t(`diff.${lv}` as TKey)}</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((o) => {
                const p = progress[`opening:${o.id}`]
                return (
                  <Link key={o.id} to={`/opening/${o.id}`} data-opening={o.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-gold hover:bg-surface-2">
                    <div className="flex items-start gap-2">
                      <span className="text-2xl text-gold-soft" aria-hidden>{o.side === 'white' ? '♔' : '♚'}</span>
                      <div className="flex-1 leading-tight">
                        <div className="font-extrabold">{pick(o.name, lang)}</div>
                        <div className="text-xs text-muted" dir="ltr">{lang === 'en' ? o.name.fr : o.name.en} · {o.eco}</div>
                      </div>
                      {p?.completed && <span className="rounded-full bg-green/40 px-2 py-0.5 text-xs font-bold text-green-strong">✔</span>}
                    </div>
                    <div className="font-mono text-xs text-muted" dir="ltr">{movesPreview(o)}</div>
                    <span className="sr-only">{fenAfter(o.line.map((m) => m.san), 0)}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
