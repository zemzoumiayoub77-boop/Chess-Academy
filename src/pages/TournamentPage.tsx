import { useEffect, useState } from 'react'
import { useSettings } from '../state/settings'
import { backupFileName, downloadText } from '../storage/backup'
import { deleteTournament, listTournaments, saveTournament } from '../storage/db'
import {
  addSwissRound, canAddRound, createTournament, defaultSwissRounds, isFinished, maxSwissRounds, setResult, standings, tournamentCsv,
  type Format, type Result, type Tournament,
} from '../tournament/engine'

const btn = 'rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40'
const primary = 'rounded-xl bg-green px-5 py-2.5 font-bold text-white shadow transition hover:bg-green-strong disabled:opacity-40'
const field = 'w-full rounded-xl border border-line bg-surface-2 px-3 py-2'

export default function TournamentPage() {
  const { t, profiles } = useSettings()
  const [list, setList] = useState<Tournament[]>([])
  const [current, setCurrent] = useState<Tournament | null>(null)
  const [name, setName] = useState('')
  const [format, setFormat] = useState<Format>('swiss')
  const [names, setNames] = useState('')
  const [rounds, setRounds] = useState('')
  const [err, setErr] = useState('')

  const reload = async () => setList(await listTournaments())
  useEffect(() => { void reload() }, [])

  const nPlayers = names.split('\n').map((s) => s.trim()).filter(Boolean).length
  const maxR = Math.max(1, maxSwissRounds(Math.max(2, nPlayers)))

  const create = async () => {
    const res = createTournament(name, format, names.split('\n'), format === 'swiss' && rounds ? Number(rounds) : undefined)
    if ('error' in res) { setErr(t(res.error === 'players' ? 'tour.errPlayers' : 'tour.errRounds')); return }
    setErr('')
    await saveTournament(res)
    setCurrent(res); setName(''); setNames(''); setRounds('')
    await reload()
  }

  if (current) return <Viewer key={current.id} tour={current} onChange={async (nt) => { setCurrent(nt); await saveTournament(nt); await reload() }} onBack={() => setCurrent(null)} />

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="rounded-3xl border border-line bg-gradient-to-br from-green/30 via-surface to-surface p-6">
        <h2 className="text-2xl font-extrabold">{t('nav.tournament')}</h2>
        <p className="mt-1 text-muted">{t('tour.intro')}</p>
      </header>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <h3 className="text-lg font-bold">{t('tour.new')}</h3>
        <label className="block"><span className="mb-1 block text-sm text-muted">{t('tour.name')}</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} data-testid="tour-name" /></label>
        <div className="flex flex-wrap gap-3">
          {(['swiss', 'roundrobin'] as Format[]).map((f) => (
            <button key={f} className={`${btn} ${format === f ? 'border-gold text-gold-soft' : ''}`} onClick={() => setFormat(f)} data-testid={`tour-format-${f}`}>{t(`tour.${f}`)}</button>
          ))}
        </div>
        <label className="block"><span className="mb-1 block text-sm text-muted">{t('tour.players')}</span>
          <textarea className={`${field} h-40 font-mono`} value={names} onChange={(e) => setNames(e.target.value)} data-testid="tour-players" /></label>
        <div className="flex flex-wrap items-end gap-3">
          <button className={btn} disabled={profiles.length === 0} onClick={() => setNames(profiles.map((p) => p.name).join('\n'))} data-testid="tour-add-students">{t('tour.addStudents')}</button>
          {format === 'swiss' && (
            <label className="block"><span className="mb-1 block text-sm text-muted">{t('tour.rounds')} ({t('tour.maxRounds')} {maxR})</span>
              <input className={`${field} w-32`} type="number" min={1} max={maxR} placeholder={String(defaultSwissRounds(Math.max(2, nPlayers)))} value={rounds} onChange={(e) => setRounds(e.target.value)} data-testid="tour-rounds" /></label>
          )}
        </div>
        {err && <p className="text-red-400" role="alert" data-testid="tour-error">{err}</p>}
        <button className={primary} onClick={() => void create()} data-testid="tour-create">{t('tour.create')}</button>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
        <h3 className="text-lg font-bold">{t('tour.list')}</h3>
        {list.length === 0 && <p className="text-muted">{t('tour.none')}</p>}
        {list.map((x) => (
          <div key={x.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3" data-testid="tour-item">
            <span className="me-auto font-bold">{x.name} <span className="text-sm font-normal text-muted">· {t(`tour.${x.format}`)} · {x.players.length}</span></span>
            <button className={btn} onClick={() => setCurrent(x)}>{t('tour.open')}</button>
            <button className={btn} onClick={async () => { if (confirm(t('tour.confirmDelete'))) { await deleteTournament(x.id); await reload() } }}>{t('tour.delete')}</button>
          </div>
        ))}
      </section>
    </div>
  )
}

function Viewer({ tour, onChange, onBack }: { tour: Tournament; onChange: (t: Tournament) => void; onBack: () => void }) {
  const { t } = useSettings()
  const [tab, setTab] = useState<'standings' | 'rounds'>('standings')
  const [msg, setMsg] = useState('')
  const rows = standings(tour)
  const done = isFinished(tour)
  const nameOf = (id: string) => tour.players.find((p) => p.id === id)!.name
  const winners = done ? rows.filter((r) => r.rank === 1).map((r) => r.name).join(', ') : ''

  const next = () => {
    const nt = addSwissRound(tour)
    if (!nt) { setMsg(t(canAddRound(tour) ? 'tour.noPairing' : 'tour.needResults')); return }
    setMsg(''); onChange(nt); setTab('rounds')
  }
  const csv = () => {
    const L = { rank: t('tour.rank'), name: t('tour.player'), points: t('tour.points'), played: t('tour.played'), wins: t('tour.wins'), draws: t('tour.draws'), losses: t('tour.losses'), buchholz: t('tour.buchholz'), sb: t('tour.sb'), round: t('tour.round'), white: t('tour.white'), black: t('tour.black'), result: t('tour.result'), bye: t('tour.bye') }
    downloadText(backupFileName(`tournoi-${tour.name}`).replace(/\.json$/, '.csv'), tournamentCsv(tour, L), 'text/csv;charset=utf-8')
  }

  const standingsTable = (
    <table className="w-full text-start" data-testid="standings">
      <thead><tr className="border-b border-line text-sm text-muted">
        {(['rank', 'player', 'points', 'played', 'wins', 'draws', 'losses', 'buchholz', 'sb'] as const).map((k) => <th key={k} className="px-2 py-2 text-start">{t(`tour.${k}`)}</th>)}
      </tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-b border-line/50" data-testid="standing-row">
            <td className="px-2 py-2 font-bold">{r.rank}</td><td className="px-2 py-2 font-semibold">{r.name}</td>
            <td className="px-2 py-2 font-bold">{r.points}</td><td className="px-2 py-2">{r.played}</td><td className="px-2 py-2">{r.wins}</td>
            <td className="px-2 py-2">{r.draws}</td><td className="px-2 py-2">{r.losses}</td><td className="px-2 py-2">{r.buchholz}</td><td className="px-2 py-2">{r.sonnebornBerger}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <button className={btn} onClick={onBack}>← {t('tour.back')}</button>
        <h2 className="me-auto text-2xl font-extrabold">{tour.name}</h2>
        <button className={btn} onClick={csv} data-testid="tour-csv">{t('tour.csv')}</button>
        <button className={btn} onClick={() => window.print()} data-testid="tour-print">{t('tour.print')}</button>
      </div>
      <h2 className="hidden text-2xl font-extrabold print:block">{tour.name} — {t(`tour.${tour.format}`)}</h2>
      <p className="text-sm text-muted print:hidden">{t('tour.printHint')} {t('tour.tiebreak')}</p>
      {done && <div className="rounded-2xl border border-gold bg-surface p-4 font-bold" data-testid="tour-finished">🏆 {t('tour.finished')} — {t('tour.winner')}: {winners}</div>}

      <div className="flex gap-2 print:hidden">
        {(['standings', 'rounds'] as const).map((k) => (
          <button key={k} className={`${btn} ${tab === k ? 'border-gold text-gold-soft' : ''}`} onClick={() => setTab(k)} data-testid={`tab-${k}`}>{t(k === 'standings' ? 'tour.standings' : 'tour.roundsTab')}</button>
        ))}
      </div>

      <section className={`overflow-x-auto rounded-2xl border border-line bg-surface p-4 ${tab === 'standings' ? '' : 'hidden print:block'}`}>
        <h3 className="mb-2 hidden font-bold print:block">{t('tour.standings')}</h3>
        {standingsTable}
      </section>

      <section className={`space-y-4 ${tab === 'rounds' ? '' : 'hidden print:block'}`}>
        {tour.rounds.map((round, ri) => (
          <div key={ri} className="rounded-2xl border border-line bg-surface p-4 break-inside-avoid" data-testid={`round-${ri + 1}`}>
            <h3 className="mb-2 font-bold">{t('tour.round')} {ri + 1}</h3>
            <ul className="space-y-2">
              {round.map((g, gi) => (
                <li key={gi} className="flex flex-wrap items-center gap-2" data-testid="game">
                  <span className="min-w-0 flex-1">⬜ {nameOf(g.white)} <span className="text-muted">—</span> ⬛ {g.black ? nameOf(g.black) : <em>{t('tour.bye')}</em>}</span>
                  {g.black && (
                    <>
                      <select className="rounded-xl border border-line bg-surface-2 px-2 py-1.5 print:hidden" value={g.result ?? ''} data-testid={`result-${ri + 1}-${gi}`}
                        onChange={(e) => onChange(setResult(tour, ri, gi, (e.target.value || null) as Result | null))}>
                        <option value="">{t('tour.pending')}</option>
                        <option value="1-0">1-0 · {t('tour.whiteWins')}</option>
                        <option value="1/2-1/2">½-½ · {t('tour.draw')}</option>
                        <option value="0-1">0-1 · {t('tour.blackWins')}</option>
                      </select>
                      <span className="hidden font-bold print:inline">{g.result ?? '…'}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {tour.format === 'swiss' && !done && (
          <div className="print:hidden">
            <button className={primary} onClick={next} data-testid="tour-next">{t('tour.nextRound')} ({tour.rounds.length}/{tour.totalRounds})</button>
            {msg && <p className="mt-2 text-red-400" role="alert" data-testid="tour-msg">{msg}</p>}
          </div>
        )}
      </section>
    </div>
  )
}
