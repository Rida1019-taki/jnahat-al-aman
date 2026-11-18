import { useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { FACTORS, LEVELS, riskLevel } from '../lib/risk.js'
import { href } from '../lib/router.js'

const CHOICES = ['yes', 'no', 'unsure']

export default function Danger() {
  const { t } = useI18n()
  const d = t.danger
  // Answers live only in memory and vanish when the page is left.
  const [answers, setAnswers] = useState({})

  const done = Object.keys(answers).length
  const flags = FACTORS.filter((f) => answers[f.id] === 'yes')
  const level = riskLevel(answers)
  const finished = done === FACTORS.length
  // Shown as soon as one of the strongest warning signs is answered, without waiting for the end.
  const criticalNow = flags.some((f) => f.critical)

  return (
    <div className="page">
      <PageHead route="danger" eyebrow={d.eyebrow} title={d.title} lede={d.lede} photo="storm" />

      <aside className="caution">
        <ul className="dash-list">
          {d.before.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="danger-now">
          {d.nowNote}{' '}
          <a href="tel:19" dir="ltr">
            19
          </a>{' '}
          ·{' '}
          <a href="tel:177" dir="ltr">
            177
          </a>
        </p>
      </aside>

      {criticalNow && !finished && (
        <div className="caution caution-strong danger-alert" role="alert">
          <p className="prose">{d.criticalAlert}</p>
          <div className="actions">
            <a className="button button-primary" href="tel:19">
              {d.call19}
            </a>
            <a className="button" href="tel:177">
              {d.call177}
            </a>
            <a className="button" href="tel:8350">
              {d.call8350}
            </a>
          </div>
        </div>
      )}

      <div className="progress" role="progressbar" aria-label={d.eyebrow} aria-valuemin={0} aria-valuemax={FACTORS.length} aria-valuenow={done}>
        <span className="progress-bar" style={{ inlineSize: `${(done / FACTORS.length) * 100}%` }} />
        <span className="progress-text">{d.progress(done, FACTORS.length)}</span>
      </div>

      <ol className="quiz">
        {FACTORS.map((f, i) => (
          <li key={f.id} className={answers[f.id] ? 'is-answered' : undefined}>
            <fieldset>
              <legend>
                <span className="quiz-index" dir="ltr">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {d.questions[f.id]}
              </legend>
              <div className="segmented">
                {CHOICES.map((choice) => (
                  <label key={choice} className={`seg seg-${choice}`}>
                    <input
                      type="radio"
                      name={`danger-${f.id}`}
                      value={choice}
                      checked={answers[f.id] === choice}
                      onChange={() => setAnswers((a) => ({ ...a, [f.id]: choice }))}
                    />
                    <span>{d.answers[choice]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      {finished && (
        <section className={`result risk risk-${level}`} aria-live="polite">
          <p className="risk-meter" aria-hidden="true">
            {LEVELS.map((step, i) => (
              <span key={step} className={i <= LEVELS.indexOf(level) ? 'is-on' : undefined} />
            ))}
          </p>
          <h2 className="result-title">{d.levels[level].title}</h2>
          <p className="result-body">{d.levels[level].body}</p>

          {(level === 'severe' || level === 'high') && (
            <div className="actions risk-calls">
              <a className="button button-primary" href="tel:19">
                {d.call19}
              </a>
              <a className="button" href="tel:177">
                {d.call177}
              </a>
              <a className="button" href="tel:8350">
                {d.call8350}
              </a>
            </div>
          )}

          {flags.length > 0 && (
            <>
              <h3 className="risk-subtitle">{d.whyTitle}</h3>
              <dl className="forms">
                {flags.map((f) => (
                  <div key={f.id}>
                    <dt>{d.why[f.id].name}</dt>
                    <dd>{d.why[f.id].body}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}

          <h3 className="risk-subtitle">{d.nextTitle}</h3>
          <ul className="dash-list">
            {d.levels[level].next.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          <div className="actions risk-links">
            <a className="button button-primary" href={href('plan')}>
              {d.toPlan}
            </a>
            <a className="button" href={href('contacts')}>
              {d.toAlert}
            </a>
            <button type="button" className="link-button" onClick={() => setAnswers({})}>
              {d.reset}
            </button>
          </div>
        </section>
      )}

      {!finished && (
        <section className="split split-tinted">
          <h2 className="section-label">{d.anytimeTitle}</h2>
          <div className="prose-stack">
            <p className="prose">{d.anytimeBody}</p>
            <div className="actions">
              <a className="button" href={href('urgences')}>
                {d.toNumbers}
              </a>
              <a className="button" href={href('plan')}>
                {d.toPlan}
              </a>
              <a className="link-button" href={href('parler')}>
                {d.toChat}
              </a>
            </div>
          </div>
        </section>
      )}

      <aside className="fineprint">
        <p>{d.disclaimer}</p>
        <p>{d.source}</p>
      </aside>
    </div>
  )
}
