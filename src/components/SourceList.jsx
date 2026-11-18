import { ORGS, sourceById } from '../data/credits.js'
import { useI18n } from '../i18n.jsx'
import { pick } from '../lib/locale.js'

/** Sources for a page, with their verification status (see data/credits.js). */
export default function SourceList({ ids }) {
  const { t, lang } = useI18n()
  return (
    <ul className="source-list">
      {ids.map((id) => {
        const s = sourceById(id)
        return (
          <li key={id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" lang={s.lang}>
              {s.title}
            </a>{' '}
            <span className="hint">
              — {pick(ORGS[s.org], lang)} · <span className={`badge badge-${s.status}`}>{t.credits.status[s.status]}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
