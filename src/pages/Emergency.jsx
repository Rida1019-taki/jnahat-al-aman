import EmergencyNumbers from '../components/EmergencyNumbers.jsx'
import PageHead from '../components/PageHead.jsx'
import UrgentLinks from '../components/UrgentLinks.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

export default function Emergency() {
  const { t } = useI18n()
  const u = t.urgences

  return (
    <div className="page page-urgent">
      <PageHead eyebrow={u.eyebrow} title={u.title} lede={u.lede}>
        <UrgentLinks />
      </PageHead>
      <EmergencyNumbers />

      <section className="split">
        <h2 className="section-label">{u.nearbyTitle}</h2>
        <div className="prose-stack">
          <ul className="nearby-links">
            {u.nearby.map((item) => (
              <li key={item.to}>
                <a className="link-button" href={href(item.to)}>
                  {item.label} <span className="arrow" aria-hidden="true">→</span>
                </a>
                <span className="hint">{item.hint}</span>
              </li>
            ))}
          </ul>
          <p className="hint">{u.noGps}</p>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{u.howTitle}</h2>
        <ul className="dash-list">
          {u.how.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <aside className="fineprint">
        <p>{u.disclaimer}</p>
      </aside>
    </div>
  )
}
