import PageHead from '../components/PageHead.jsx'
import SourceList from '../components/SourceList.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

// Deliberately no questionnaire, no testimony feature and no free-text field here.
export default function Minors() {
  const { t } = useI18n()
  const m = t.minors

  return (
    <div className="page">
      <PageHead route="mineures" eyebrow={m.eyebrow} title={m.title} lede={m.lede} illustration="kite" />

      <section className="minor-call">
        <p className="minor-call-label">{m.callLabel}</p>
        <a className="callout-number" href="tel:2511" dir="ltr">
          2511
        </a>
        <p>{m.callBody}</p>
        <div className="actions">
          <a className="button button-primary" href="tel:2511">
            {m.call2511}
          </a>
          <a className="button" href="tel:19">
            {m.call19}
          </a>
        </div>
        <p className="hint">{m.callHours}</p>
      </section>

      <section className="split">
        <h2 className="section-label">{m.truthTitle}</h2>
        <ul className="dash-list">
          {m.truths.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split">
        <h2 className="section-label">{m.adultTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{m.adultBody}</p>
          <ul className="dash-list">
            {m.adults.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3 className="risk-subtitle">{m.wordsTitle}</h3>
          <ul className="phrases">
            {m.words.map((line) => (
              <li key={line}>
                <q>{line}</q>
              </li>
            ))}
          </ul>
          <p className="hint">{m.adultAgain}</p>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{m.familyTitle}</h2>
        <ul className="dash-list">
          {m.family.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split">
        <h2 className="section-label">{m.onlineTitle}</h2>
        <ul className="dash-list">
          {m.online.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split">
        <h2 className="section-label">{m.servicesTitle}</h2>
        <div className="prose-stack">
          <ul className="dash-list">
            {m.services.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <a className="link-button" href={href('respirer')}>
            {m.toBreathe} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{m.adultsHelpingTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{m.adultsHelping}</p>
          <a className="link-button" href={href('proche')}>
            {m.toAlly} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{m.sourcesTitle}</h2>
        <SourceList ids={['onde', 'press-2511', 'unicef-protection', 'unicef-dtipe', 'sante-units']} />
      </section>
    </div>
  )
}
