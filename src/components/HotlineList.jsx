import { hotlines } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'

export default function HotlineList({ skipPrimary = false }) {
  const { t } = useI18n()
  return (
    <ul className="hotlines">
      {hotlines
        .filter((h) => !(skipPrimary && h.primary))
        .map((h) => (
          <li key={h.id}>
            <a href={`tel:${h.number}`} className="hotline">
              <span className="hotline-name">
                {t.hotlines[h.id].name}
                <small>{t.hotlines[h.id].desc}</small>
              </span>
              <span className="hotline-leader" aria-hidden="true" />
              <span className="hotline-number" dir="ltr">
                {h.number}
              </span>
            </a>
          </li>
        ))}
    </ul>
  )
}
