import { useState } from 'react'
import { BOARD_THEMES, PIECE_SETS } from '../board/appearance'
import PieceImage from '../board/PieceImage'
import { playSound } from '../board/sound'
import { newGame, playMove, fenAt, lastMoveOf } from '../chess/game'
import { useSettings } from '../state/settings'
import ChessBoard from './ChessBoard'
import Icon from './Icon'

const tile = (on: boolean) =>
  `rounded-xl border p-2 text-center text-sm font-semibold transition ${on ? 'border-gold bg-gold/10 ring-1 ring-gold' : 'border-line bg-surface-2 hover:border-gold'}`

/** Choix du thème d'échiquier, des pièces, des sons et des animations, avec un aperçu jouable. */
export default function AppearancePanel() {
  const { t, boardTheme, pieceSet, sound, animations, setAppearance } = useSettings()
  const [game, setGame] = useState(() => newGame())
  const toggle = (label: string, on: boolean, onClick: () => void, id: string) => (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} data-testid={id}
      className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-2.5 text-start font-semibold transition hover:border-gold">
      <span className="flex-1">{label}</span>
      <span className="text-sm text-muted">{t(on ? 'look.on' : 'look.off')}</span>
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${on ? 'justify-end bg-green-strong' : 'justify-start bg-line'}`} aria-hidden>
        <span className="h-5 w-5 rounded-full bg-white shadow" />
      </span>
    </button>
  )
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-5">
        <div>
          <h3 className="mb-2 font-bold">{t('look.board')}</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label={t('look.board')}>
            {BOARD_THEMES.map((id) => (
              <button key={id} type="button" className={tile(boardTheme === id)} aria-pressed={boardTheme === id} data-board-choice={id} onClick={() => setAppearance({ boardTheme: id })}>
                <span data-board={id} className="mb-1.5 grid aspect-square grid-cols-2 overflow-hidden rounded-lg" aria-hidden>
                  {['light', 'dark', 'dark', 'light'].map((c, i) => <span key={i} style={{ background: `var(--board-${c}-fill, var(--board-${c}))` }} />)}
                </span>
                {t(`boardTheme.${id}`)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-2 font-bold">{t('look.pieces')}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t('look.pieces')}>
            {PIECE_SETS.map((id) => (
              <button key={id} type="button" className={tile(pieceSet === id)} aria-pressed={pieceSet === id} data-piece-choice={id} onClick={() => setAppearance({ pieceSet: id })}>
                <span className="mb-1.5 grid grid-cols-2 overflow-hidden rounded-lg" aria-hidden>
                  <span className="aspect-square p-0.5" style={{ background: 'var(--board-dark)' }}><PieceImage set={id} color="w" type="n" /></span>
                  <span className="aspect-square p-0.5" style={{ background: 'var(--board-light)' }}><PieceImage set={id} color="b" type="q" /></span>
                </span>
                {t(`pieceSet.${id}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {toggle(t('look.sound'), sound, () => setAppearance({ sound: !sound }), 'look-sound')}
          {toggle(t('look.animations'), animations, () => setAppearance({ animations: !animations }), 'look-animations')}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!sound} onClick={() => playSound('win')} data-testid="look-test"
            className="rounded-xl border border-line bg-surface-2 px-4 py-2 font-semibold transition hover:border-gold disabled:opacity-40">
            <Icon name="sound" className="me-2 h-5 w-5 align-[-0.2em]" />{t('look.test')}
          </button>
          <span className="text-sm text-muted">{t('look.hint')}</span>
        </div>
      </div>
      <div>
        <h3 className="mb-2 font-bold">{t('look.preview')}</h3>
        <ChessBoard
          fen={fenAt(game)}
          lastMove={lastMoveOf(game)}
          onMove={(from, to, promotion) => {
            const next = playMove(game, from, to, promotion)
            if (next) setGame(next)
            return next !== null
          }}
          labels={{ board: t('look.preview'), promote: t('board.promote'), cancel: t('board.cancel') }}
        />
      </div>
    </div>
  )
}
