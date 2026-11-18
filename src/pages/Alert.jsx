import PageHead from '../components/PageHead.jsx'
import { SIGNAL_HANDS } from '../data/signal.js'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

function SignalHands({ labels }) {
  return (
    <figure className="signal">
      <svg viewBox="220 120 2680 1720" role="img" aria-label={`${labels[0]} ${labels[1]}`}>
        <ellipse cx="819" cy="979" rx="572" ry="832" className="signal-halo" />
        <ellipse cx="2297" cy="979" rx="572" ry="832" className="signal-halo" />
        <path d={SIGNAL_HANDS} className="signal-hand" fillRule="evenodd" />
      </svg>
      <figcaption>
        <ol>
          {labels.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ol>
      </figcaption>
    </figure>
  )
}

export default function Alert() {
  const { t } = useI18n()
  const a = t.alert

  return (
    <div className="page">
      <PageHead route="alerter" eyebrow={a.eyebrow} title={a.title} lede={a.lede} />

      <section className="split">
        <div>
          <h2 className="section-label">{a.signalTitle}</h2>
          <p className="hint">{a.signalSource}</p>
        </div>
        <div className="prose-stack">
          <p className="prose">{a.signalBody}</p>
          <SignalHands labels={a.signalSteps} />
          <h3 className="risk-subtitle">{a.seenTitle}</h3>
          <ul className="dash-list">
            {a.seen.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="split">
        <div>
          <h2 className="section-label">{a.sosTitle}</h2>
          <p className="hint">{a.sosHint}</p>
        </div>
        <div className="prose-stack">
          <p className="prose">{a.sosBody}</p>
          <a className="button button-primary" href={href('contacts')}>
            {a.toContacts}
          </a>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{a.codeTitle}</h2>
        <ul className="dash-list">
          {a.code.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
