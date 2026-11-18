import { useEffect, useState } from 'react'
import { organizations } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { hasConsent, setConsent, track } from '../lib/impact.js'
import { href } from '../lib/router.js'

const COUNTED = ['awareness', 'directory', 'call', 'referral']
const FEEDBACK = ['feedback_useful', 'feedback_hard', 'feedback_a11y']

export default function Impact() {
  const { t, lang } = useI18n()
  const m = t.impact
  const [consent, setConsentState] = useState(hasConsent)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [sent, setSent] = useState('')

  useEffect(() => {
    let alive = true
    fetch('/api/impact')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => alive && setData(d))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [])

  const toggle = (on) => {
    setConsent(on)
    setConsentState(on)
  }

  const feedback = (event) => {
    track(event, { explicit: true })
    setSent(event)
  }

  const fmt = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat(lang === 'ar' ? 'ar-MA' : lang).format(n))
  const directory = {
    total: organizations.length,
    verified: organizations.filter((o) => o.status === 'verified').length,
    directory: organizations.filter((o) => o.status === 'directory').length,
    review: organizations.filter((o) => o.status === 'review').length,
  }

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1 className="page-title">{m.title}</h1>
        <p className="lede">{m.lede}</p>
      </header>

      <section className="split">
        <h2 className="section-label">{m.publishedTitle}</h2>
        <div className="prose-stack prose-full">
          <dl className="stats-grid impact-grid">
            <div className="stat">
              <dt className="stat-value">{fmt(directory.total)}</dt>
              <dd className="stat-label">{m.directory(directory)}</dd>
            </div>
            <div className="stat">
              <dt className="stat-value">{fmt(data?.verifiedExperts)}</dt>
              <dd className="stat-label">{m.experts}</dd>
            </div>
            <div className="stat">
              <dt className="stat-value">{fmt(data?.publishedAnswers)}</dt>
              <dd className="stat-label">{m.answers(data?.linkedAnswers ?? 0)}</dd>
            </div>
            {data?.publishedStories !== null && data?.publishedStories !== undefined && (
              <div className="stat">
                <dt className="stat-value">{fmt(data.publishedStories)}</dt>
                <dd className="stat-label">{m.stories}</dd>
              </div>
            )}
          </dl>
          <p className="hint">{m.demoNote}</p>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{m.usageTitle(data?.windowDays ?? 90)}</h2>
        <div className="prose-stack prose-full">
          {error ? (
            <p className="hint">{t.status.needsInternet}</p>
          ) : (
            <dl className="stats-grid impact-grid">
              {[...COUNTED, ...FEEDBACK].map((e) => (
                <div key={e} className="stat">
                  <dt className="stat-value">{fmt(data?.totals?.[e])}</dt>
                  <dd className="stat-label">{m.events[e]}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="hint">{m.usageNote}</p>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{m.consentTitle}</h2>
        <div className="prose-stack">
          <label className="switch">
            <input type="checkbox" checked={consent} onChange={(e) => toggle(e.target.checked)} />
            <span className="switch-track" aria-hidden="true" />
            <span>
              {m.consentToggle}
              <small>{consent ? m.consentOn : m.consentOff}</small>
            </span>
          </label>
          <div className="do-dont">
            <div>
              <h3 className="do-dont-title">{m.countedTitle}</h3>
              <ul className="do-list">
                {m.counted.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="do-dont-title">{m.neverTitle}</h3>
              <ul className="dont-list">
                {m.never.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{m.feedbackTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{m.feedbackBody}</p>
          <div className="actions">
            {FEEDBACK.map((e) => (
              <button key={e} type="button" className="button" onClick={() => feedback(e)} disabled={Boolean(sent)}>
                {m.feedback[e]}
              </button>
            ))}
          </div>
          <p className="hint" role="status">
            {sent ? m.thanks : m.feedbackNote}
          </p>
        </div>
      </section>

      <aside className="fineprint">
        <p>
          {m.footer} <a href={href('traces')}>{t.nav.traces}</a>
        </p>
      </aside>
    </div>
  )
}
