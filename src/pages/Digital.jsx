import { useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

// Which guides answer which situation. Guides are advice only: the app never changes a setting itself.
const SITUATIONS = {
  phoneAccess: ['surveillance', 'apps', 'accounts'],
  knowsPasswords: ['passwords', 'accounts'],
  knowsWhere: ['location', 'surveillance'],
  photos: ['photos', 'fakes'],
  fakeAccount: ['fakes', 'social'],
  leaving: ['location', 'accounts', 'social'],
}
const GUIDES = ['surveillance', 'location', 'apps', 'passwords', 'social', 'fakes', 'photos', 'accounts']

function Guide({ g, open }) {
  return (
    <details className="guide" open={open}>
      <summary>
        <span className="guide-title">{g.title}</span>
        <span className="hint">{g.summary}</span>
      </summary>
      <ol className="guide-steps">
        {g.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {g.risk && (
        <p className="caution guide-risk" role="note">
          {g.risk}
        </p>
      )}
    </details>
  )
}

export default function Digital() {
  const { t } = useI18n()
  const d = t.digital
  // Kept in memory only: a checklist about spyware should not leave traces either.
  const [checked, setChecked] = useState(() => new Set())
  const [situation, setSituation] = useState('')
  const first = situation ? SITUATIONS[situation] : []
  const ordered = [...first, ...GUIDES.filter((id) => !first.includes(id))]

  const toggle = (key) =>
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  return (
    <div className="page">
      <PageHead route="numerique" eyebrow={d.eyebrow} title={d.title} lede={d.lede} illustration="phone" />

      <p className="hint">
        <a className="link-button" href={href('formations')}>
          {t.hub.trainings.fromDigital} <span className="arrow" aria-hidden="true">→</span>
        </a>
      </p>

      <aside className="caution caution-strong">
        <h2 className="section-label">{d.cautionTitle}</h2>
        <ul className="dash-list">
          {d.caution.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </aside>

      <section className="split">
        <h2 className="section-label">{d.signsTitle}</h2>
        <ul className="dash-list">
          {d.signs.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split split-stack" aria-labelledby="digital-guides">
        <div>
          <h2 className="section-label" id="digital-guides">
            {d.guidesTitle}
          </h2>
          <p className="hint">{d.guidesHint}</p>
        </div>
        <div className="prose-stack">
          <div className="field">
            <span id="digital-situation">{d.situationLabel}</span>
            <div className="chips" role="group" aria-labelledby="digital-situation">
              {Object.keys(SITUATIONS).map((id) => (
                <button key={id} type="button" className="chip" aria-pressed={situation === id} onClick={() => setSituation(situation === id ? '' : id)}>
                  {d.situations[id]}
                </button>
              ))}
            </div>
          </div>
          {situation && (
            <p className="hint" role="status">
              {d.situationResult(first.length)}{' '}
              <a href={href('plan')}>{d.toPlan}</a>
            </p>
          )}
          <div className="guides">
            {ordered.map((id) => (
              // Re-mounted when the situation changes, so the relevant guides open.
              <Guide key={`${situation}-${id}`} g={d.guides[id]} open={first.includes(id)} />
            ))}
          </div>
        </div>
      </section>

      <section className="split split-stack">
        <div>
          <h2 className="section-label">{d.checksTitle}</h2>
          <p className="hint">{d.checksHint}</p>
        </div>
        <div className="plan-grid">
          {d.groups.map((group) => (
            <fieldset key={group.id} className="plan-group">
              <legend>
                {group.title}
                <span className="plan-group-count" dir="ltr">
                  {group.items.filter((_, i) => checked.has(`${group.id}-${i}`)).length}/{group.items.length}
                </span>
              </legend>
              {group.items.map((item, i) => {
                const key = `${group.id}-${i}`
                return (
                  <label key={key} className="check">
                    <input type="checkbox" checked={checked.has(key)} onChange={() => toggle(key)} />
                    <span className="check-box" aria-hidden="true" />
                    <span>{item}</span>
                  </label>
                )
              })}
            </fieldset>
          ))}
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{d.sextTitle}</h2>
        <div className="prose-stack">
          <ol className="steps">
            {d.sext.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <a className="button button-primary" href="https://www.e-blagh.ma" target="_blank" rel="noopener noreferrer">
            {d.eblagh} <span aria-hidden="true">↗</span>
          </a>
          <p className="hint">{d.eblaghHint}</p>
        </div>
      </section>

      <aside className="fineprint">
        <p>{d.lawNote}</p>
        <p>{d.source}</p>
      </aside>
    </div>
  )
}
