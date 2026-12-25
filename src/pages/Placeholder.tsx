import Icon from '../components/Icon'
import { useLocation } from 'react-router-dom'
import { SECTIONS } from '../nav'
import { useSettings } from '../state/settings'

/** Page affichée pour les sections non encore implémentées : honnête, jamais présentée comme terminée. */
export default function Placeholder() {
  const { t } = useSettings()
  const { pathname } = useLocation()
  const section = SECTIONS.find((s) => s.path === pathname)

  return (
    <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-line bg-surface p-8 text-center">
      <div className="text-6xl text-gold-soft" aria-hidden>
        <Icon name={section?.icon ?? 'piece-p'} className="h-16 w-16" />
      </div>
      <h2 className="mt-4 text-2xl font-extrabold">{section ? t(section.label) : ''}</h2>
      <p className="mt-2 font-bold text-gold-soft">{t('placeholder.title')}</p>
      <p className="mt-2 text-muted">{t('placeholder.body')}</p>
      {section && (
        <p className="mt-4 inline-block rounded-full bg-surface-2 px-4 py-1 text-sm font-semibold">
          {t('placeholder.phase')} {section.phase}
        </p>
      )}
    </div>
  )
}
