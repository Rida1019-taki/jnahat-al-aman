import { useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

const FORM_ORDER = ['phys', 'psy', 'sex', 'eco']
const FORM_GUIDES = { phys: 'physique', psy: 'psychologique', sex: 'sexuelle', eco: 'economique' }
const CHOICES = ['yes', 'sometimes', 'no']

export default function Understand() {
  const { t } = useI18n()
  const u = t.understand
  const [answers, setAnswers] = useState({})

  const total = u.questions.length
  const done = Object.keys(answers).length
  const flagged = new Set(u.questions.filter((_, i) => answers[i] && answers[i] !== 'no').map((q) => q.form))
  const forms = FORM_ORDER.filter((f) => flagged.has(f))

  return (
    <div className="page">
      <PageHead route="comprendre" eyebrow={u.eyebrow} title={u.title} lede={u.lede} illustration="door">
        <a className="link-button atlas-entry" href={href('formes')}>{t.guide.all}</a>
      </PageHead>

      <div className="progress" role="progressbar" aria-label={u.eyebrow} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span className="progress-bar" style={{ inlineSize: `${(done / total) * 100}%` }} />
        <span className="progress-text">{u.progress(done, total)}</span>
      </div>

      <ol className="quiz">
        {u.questions.map((q, i) => (
          <li key={q.text} className={answers[i] ? 'is-answered' : undefined}>
            <fieldset>
              <legend>
                <span className="quiz-index" dir="ltr">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {q.text}
              </legend>
              <div className="segmented">
                {CHOICES.map((choice) => (
                  <label key={choice} className={`seg seg-${choice}`}>
                    <input
                      type="radio"
                      name={`q${i}`}
                      value={choice}
                      checked={answers[i] === choice}
                      onChange={() => setAnswers((a) => ({ ...a, [i]: choice }))}
                    />
                    <span>{u.answers[choice]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      {done === total && (
        <section className="result" aria-live="polite">
          {forms.length > 0 ? (
            <>
              <h2 className="result-title">{u.resultTitle}</h2>
              <p className="result-body">{u.resultBody}</p>
              <dl className="forms">
                {forms.map((f) => (
                  <div key={f}>
                    <dt><a href={href(`formes/${FORM_GUIDES[f]}`)}>{u.forms[f].name}</a></dt>
                    <dd>{u.forms[f].body}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <>
              <h2 className="result-title">{u.resultNoneTitle}</h2>
              <p className="result-body">{u.resultNoneBody}</p>
            </>
          )}
          <div className="actions">
            <a className="button button-primary" href={href('droits')}>
              {u.toRights}
            </a>
            <a className="button" href={href('plan')}>
              {u.toPlan}
            </a>
            <button type="button" className="link-button" onClick={() => setAnswers({})}>
              {u.reset}
            </button>
          </div>
        </section>
      )}

      <CycleOfViolence />

      <section className="split">
        <div>
          <h2 className="section-label">{u.controlTitle}</h2>
          <p className="hint">{u.controlHint}</p>
        </div>
        <dl className="forms">
          {u.control.map((c) => (
            <div key={c.name}>
              <dt>{c.name}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="split">
        <h2 className="section-label">{u.mythsTitle}</h2>
        <div className="myths">
          {u.myths.map((m) => (
            <details key={m.myth} className="myth">
              <summary>
                <span className="myth-tag">{u.mythLabel}</span>
                {m.myth}
              </summary>
              <p>
                <span className="myth-tag myth-tag-fact">{u.factLabel}</span>
                {m.fact}
              </p>
            </details>
          ))}
        </div>
      </section>

      <aside className="fineprint">
        <p>{u.source}</p>
      </aside>
    </div>
  )
}

function CycleOfViolence() {
  const { t } = useI18n()
  const u = t.understand
  const [active, setActive] = useState(0)
  const phase = u.cycle[active]

  return (
    <section className="split">
      <div>
        <h2 className="section-label">{u.cycleTitle}</h2>
        <p className="hint">{u.cycleHint}</p>
      </div>
      <div className="cycle">
        <ol className="cycle-ring" role="tablist" aria-label={u.cycleTitle}>
          {u.cycle.map((p, i) => (
            <li key={p.name} role="presentation">
              <button
                type="button"
                role="tab"
                id={`cycle-tab-${i}`}
                aria-selected={active === i}
                aria-controls="cycle-panel"
                className="cycle-step"
                onClick={() => setActive(i)}
              >
                <span className="cycle-n" dir="ltr">
                  {i + 1}
                </span>
                {p.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="cycle-panel" id="cycle-panel" role="tabpanel" aria-labelledby={`cycle-tab-${active}`}>
          <h3>{phase.name}</h3>
          <p>{phase.body}</p>
          <p className="hint">{phase.example}</p>
        </div>
        <p className="cycle-note">{u.cycleNote}</p>
      </div>
    </section>
  )
}
