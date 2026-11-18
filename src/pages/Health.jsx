import PageHead from '../components/PageHead.jsx'
import SourceList from '../components/SourceList.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

const SOURCES = ['who-2013', 'who-2014', 'who-ec', 'sante-units', 'glass2008', 'sante-ges']

export default function Health() {
  const { t } = useI18n()
  const h = t.health

  return (
    <div className="page">
      <PageHead route="sante" eyebrow={h.eyebrow} title={h.title} lede={h.lede} illustration="care" />

      <aside className="caution caution-strong">
        <h2 className="section-label">{h.urgentTitle}</h2>
        <ul className="dash-list">
          {h.urgent.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <div className="actions">
          <a className="button button-primary" href="tel:15">
            {h.call15}
          </a>
          <a className="button" href="tel:141">
            {h.call141}
          </a>
          <a className="button" href="tel:19">
            {h.call19}
          </a>
        </div>
        <p className="hint">{h.urgentNote}</p>
      </aside>

      <section className="split">
        <h2 className="section-label">{h.physicalTitle}</h2>
        <ul className="dash-list">
          {h.physical.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split">
        <h2 className="section-label">{h.sexualTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{h.sexualBody}</p>
          <dl className="forms">
            <div>
              <dt>{h.pepTitle}</dt>
              <dd>{h.pep}</dd>
            </div>
            <div>
              <dt>{h.ecTitle}</dt>
              <dd>{h.ec}</dd>
            </div>
            <div>
              <dt>{h.stiTitle}</dt>
              <dd>{h.sti}</dd>
            </div>
            <div>
              <dt>{h.laterTitle}</dt>
              <dd>{h.later}</dd>
            </div>
          </dl>
          <a className="link-button" href={href('apres')}>
            {h.toAfter} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{h.examTitle}</h2>
        <ul className="dash-list">
          {h.exam.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{h.servicesTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{h.servicesBody}</p>
          <ul className="dash-list">
            {h.services.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{h.mindTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{h.mindBody}</p>
          <a className="link-button" href={href('respirer')}>
            {h.toBreathe} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{h.sourcesTitle}</h2>
        <SourceList ids={SOURCES} />
      </section>

      <aside className="fineprint">
        <p>{h.disclaimer}</p>
      </aside>
    </div>
  )
}
