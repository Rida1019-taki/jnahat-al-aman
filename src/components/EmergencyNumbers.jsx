import { ORGS, sourceById } from '../data/credits.js'
import { hotlines } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { pick } from '../lib/locale.js'
import { href } from '../lib/router.js'

/**
 * Emergency and helpline numbers with what each is for, where it works and its source.
 * Hours are shown only when an official source states them (see data/resources.js).
 */
export default function EmergencyNumbers({ compact = false }) {
  const { t, lang } = useI18n()
  const u = t.urgences

  return (
    <div className={`numbers${compact ? ' numbers-compact' : ''}`}>
      <ul className="numbers-list">
        {hotlines.map((h) => {
          const info = t.hotlines[h.id]
          const source = sourceById(h.source)
          return (
            <li key={h.id} className={`number-card${h.primary ? ' is-primary' : ''}`}>
              <a className="number-call" href={`tel:${h.number}`}>
                <span className="number-digits" dir="ltr">
                  {h.number}
                </span>
                <span className="number-cta">
                  {u.call}
                  <span className="visually-hidden"> {info.name}</span>
                </span>
              </a>
              <div className="number-body">
                <h3 className="number-name">{info.name}</h3>
                <p>{info.purpose}</p>
                {!compact && (
                  <dl className="number-meta">
                    <div>
                      <dt>{u.scopeLabel}</dt>
                      <dd>{info.scope}</dd>
                    </div>
                    <div>
                      <dt>{u.hoursLabel}</dt>
                      <dd>{info.hours ?? u.hoursUnknown}</dd>
                    </div>
                    {source && (
                      <div>
                        <dt>{u.sourceLabel}</dt>
                        <dd>
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            {pick(ORGS[source.org], lang)}
                          </a>
                          {' · '}
                          {t.credits.status[source.status]}
                          {source.status !== 'verified' && <small className="number-unverified">{t.credits.statusHelp[source.status]}</small>}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {compact && (
        <a className="link-button" href={href('urgences')}>
          {u.details} <span className="arrow" aria-hidden="true">→</span>
        </a>
      )}
    </div>
  )
}
