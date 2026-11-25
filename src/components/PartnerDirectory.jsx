import { useEffect, useState } from 'react'
import { formatPhone } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { api } from '../lib/api.js'

/**
 * Organisations verified through the partner portal (jnahat-pro), shown under the checked
 * directory. The server never sends a shelter's address or any availability here.
 * Silent when the API cannot be reached (offline copy).
 */
export default function PartnerDirectory({ region }) {
  const { t } = useI18n()
  const p = t.hub.partners
  const h = t.help
  const [list, setList] = useState([])

  useEffect(() => {
    let alive = true
    api.partnerDirectory().then(
      (d) => alive && setList(d.organisations),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [])

  const rows = list.filter((o) => !region || o.region === region)
  if (rows.length === 0) return null

  return (
    <section className="partner-directory" aria-labelledby="partners-title">
      <h2 className="section-label" id="partners-title">
        {p.title}
      </h2>
      <p className="hint">{p.lede}</p>
      <ul className="orgs">
        {rows.map((o) => (
          <li key={o.ref} className="org">
            <div className="org-meta">
              <span className="tag tag-association">{t.hub.orgTypes[o.type]}</span>
              <span>{o.city ? `${h.cities[o.city]} · ${h.regions[o.region]}` : h.regions[o.region]}</span>
              {o.demo && <span className="badge badge-secondary">{t.hub.common.demo}</span>}
            </div>
            <h3 className="org-name" dir="auto">
              {o.name}
            </h3>
            <div className="org-details">
              <p className="org-services">{o.services.map((s) => p.services[s]).join(' · ')}</p>
              {o.description && <p dir="auto">{o.description}</p>}
              {o.address && <p dir="auto">{o.address}</p>}
              {o.hours && <p dir="auto">{o.hours}</p>}
              {o.languages.length > 0 && <p className="hint">{o.languages.map((l) => p.languages[l]).join(' · ')}</p>}
              <p className="org-status org-status-verified">{p.verified}</p>
            </div>
            <div className="org-actions">
              {o.phone && (
                <a className="org-phone" href={`tel:${o.phone}`} aria-label={`${h.call} ${formatPhone(o.phone)}`}>
                  <span dir="ltr">{formatPhone(o.phone)}</span>
                </a>
              )}
              {o.website && (
                <a className="org-link" href={o.website} target="_blank" rel="noopener noreferrer">
                  {h.website} <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
