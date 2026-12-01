import { hotlines } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'

export default function UrgentLinks() {
  const { t } = useI18n()
  return (
    <div className="urgent-links" role="group" aria-label={t.nav.emergency}>
      {hotlines.filter(({ id }) => id === 'police' || id === 'gendarmerie').map(({ id, number }) => (
        <a key={id} href={`tel:${number}`}>
          <bdi dir="ltr">{number}</bdi>
          <span>{t.hotlines[id].name}<small>{t.hotlines[id].desc}</small></span>
        </a>
      ))}
    </div>
  )
}
