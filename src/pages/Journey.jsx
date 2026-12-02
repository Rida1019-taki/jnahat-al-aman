import { useState } from 'react'
import EmergencyNumbers from '../components/EmergencyNumbers.jsx'
import PageHead from '../components/PageHead.jsx'
import UrgentLinks from '../components/UrgentLinks.jsx'
import { JOURNEY, PATHS, next } from '../data/journey.js'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'
import { navKey, sectionIndex } from '../lib/sections.js'

export default function Journey() {
  const { t } = useI18n()
  const j = t.journey
  // Each entry is a step: { node } for a question, { path } for the result. Kept in memory only.
  const [trail, setTrail] = useState([{ node: 'root' }])
  const step = trail.at(-1)

  const choose = (option) => setTrail((tr) => [...tr, next(option)])
  const back = () => setTrail((tr) => (tr.length > 1 ? tr.slice(0, -1) : tr))
  const restart = () => setTrail([{ node: 'root' }])

  return (
    <div className="page page-urgent" data-read-actions>
      <PageHead key={step.node ?? step.path} eyebrow={j.eyebrow} title={j.title}>
        <p className="danger-now">{j.urgentNote}</p>
        <UrgentLinks />
      </PageHead>

      <section className="journey" aria-live="polite">
        {trail.length > 1 && (
          <div className="journey-nav">
            <button type="button" className="link-button" onClick={back}>
              <span className="arrow arrow-back" aria-hidden="true">
                ←
              </span>{' '}
              {j.back}
            </button>
            <button type="button" className="link-button" onClick={restart}>
              {j.restart}
            </button>
          </div>
        )}

        {step.node && (
          <fieldset className="journey-question">
            <legend className="journey-title">{j.nodes[step.node]}</legend>
            <div className="journey-options">
              {JOURNEY[step.node].options.map((option) => (
                <button key={option} type="button" className={`journey-option${option === 'danger' ? ' is-danger' : ''}`} onClick={() => choose(option)}>
                  <strong>{j.options[option].title}</strong>
                  {j.options[option].body && <span>{j.options[option].body}</span>}
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step.path && (
          <div className="journey-result">
            <h2 className="journey-title">{j.results[step.path]}</h2>
            {step.path === 'danger' && <EmergencyNumbers compact />}
            <ol className="journey-path">
              {PATHS[step.path].map((route, i) => (
                <li key={route}>
                  <a href={href(route)}>
                    <span className="paths-index" dir="ltr">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="paths-body">
                      <strong>{t.nav[navKey[route]]}</strong>
                      <span>{j.why[route]}</span>
                    </span>
                    <span className="tab-index" dir="ltr" aria-hidden="true">
                      {sectionIndex(route)}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {step.node === 'root' && <a className="link-button" href={href('mineures')}>{j.options.minor.title} <span className="arrow" aria-hidden="true">→</span></a>}

      <aside className="fineprint">
        <p>{j.privacy}</p>
      </aside>
    </div>
  )
}
