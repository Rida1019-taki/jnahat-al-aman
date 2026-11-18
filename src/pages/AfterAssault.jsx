import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

export default function AfterAssault() {
  const { t } = useI18n()
  const a = t.after

  return (
    <div className="page">
      <PageHead route="apres" eyebrow={a.eyebrow} title={a.title} lede={a.lede} />

      <aside className="caution caution-strong">
        <p className="prose">{a.notYourFault}</p>
        <div className="actions">
          <a className="button button-primary" href="tel:19">
            {a.call19}
          </a>
          <a className="button" href="tel:177">
            {a.call177}
          </a>
          <a className="button" href="tel:8350">
            {a.call8350}
          </a>
        </div>
      </aside>

      <section className="split">
        <h2 className="section-label">{a.timelineTitle}</h2>
        <ol className="timeline">
          {a.timeline.map((step) => (
            <li key={step.when}>
              <p className="timeline-when">{step.when}</p>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="split">
        <h2 className="section-label">{a.evidenceTitle}</h2>
        <div className="do-dont">
          <ul className="do-list">
            {a.evidenceDo.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <ul className="dont-list">
            {a.evidenceDont.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <p className="hint split-note">{a.evidenceNote}</p>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{a.hospitalTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{a.hospitalBody}</p>
          <ul className="dash-list">
            {a.hospitalList.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{a.minorTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{a.minorBody}</p>
          <a className="button button-primary" href="tel:2511">
            {a.call2511}
          </a>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{a.laterTitle}</h2>
        <div className="prose-stack">
          <ul className="dash-list">
            {a.later.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <a className="link-button" href={href('respirer')}>
            {a.toBreathe} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <aside className="fineprint">
        <p>{a.disclaimer}</p>
        <p>{a.source}</p>
      </aside>
    </div>
  )
}
