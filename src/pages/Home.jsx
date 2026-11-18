import { useEffect, useState } from 'react'
import HotlineList from '../components/HotlineList.jsx'
import Illustration from '../components/Illustration.jsx'
import Photo from '../components/Photo.jsx'
import { organizations, regions } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { api } from '../lib/api.js'
import { href } from '../lib/router.js'

// Understand → Assess → Protect → Connect. Each step and each page stays directly reachable:
// nothing has to be completed before getting help.
const JOURNEY = [
  { id: 'understand', routes: ['parler', 'comprendre', 'droits'] },
  { id: 'assess', routes: ['danger'] },
  { id: 'protect', routes: ['plan', 'alerter', 'journal', 'numerique'] },
  { id: 'connect', routes: ['aide', 'apres', 'proche'] },
  { id: 'care', routes: ['respirer'] },
]

const More = ({ to, children }) => (
  <a className="link-button" href={href(to)}>
    {children} <span className="arrow" aria-hidden="true">→</span>
  </a>
)

/** Latest published stories and verified experts, when the hub is reachable. Silent otherwise. */
function useCommunity() {
  const [data, setData] = useState({ stories: [], experts: [] })
  useEffect(() => {
    let alive = true
    Promise.allSettled([api.stories(), api.experts()]).then(([s, e]) => {
      if (!alive) return
      setData({
        stories: s.status === 'fulfilled' && s.value.open ? s.value.stories.slice(0, 2) : [],
        experts: e.status === 'fulfilled' ? e.value.experts : [],
      })
    })
    return () => {
      alive = false
    }
  }, [])
  return data
}

export default function Home() {
  const { t } = useI18n()
  const h = t.home
  const f = h.features
  const byRoute = Object.fromEntries(h.paths.map((p) => [p.to, p]))
  // Numbering continues across the steps: 01, 02…
  const starts = JOURNEY.map((_, i) => JOURNEY.slice(0, i).reduce((n, s) => n + s.routes.length, 0))
  const community = useCommunity()
  const localCount = organizations.filter((o) => o.city).length
  const expertKinds = [...new Set(community.experts.map((e) => e.category))]

  return (
    <div className="page home">
      <section className="hero hero-flight">
        <Photo id="birds" className="hero-bg" sizes="100vw" priority />
        <div className="hero-text">
          <p className="eyebrow">{h.eyebrow}</p>
          <h1 className="hero-title">
            {h.titleA} <em>{h.titleB}</em>
          </h1>
          <p className="lede">{h.lede}</p>
          <div className="hero-actions">
            <a className="button button-primary" href={href('aide')}>
              {h.ctaHelp}
            </a>
            <a className="button button-light" href={href('droits')}>
              {h.ctaRights}
            </a>
          </div>
          <a className="hero-start" href={href('commencer')}>
            {h.startCta} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <aside className="callout callout-band" aria-labelledby="callout-label">
        <div className="callout-band-text">
          <p className="callout-label" id="callout-label">
            {h.callLabel}
          </p>
          <p className="callout-body">{h.callBody}</p>
        </div>
        <a className="callout-number" href="tel:8350" dir="ltr">
          8350
        </a>
        <a className="button button-primary" href="tel:8350">
          {h.callCta}
        </a>
      </aside>

      <section className="split">
        <h2 className="section-label">{h.emergencyTitle}</h2>
        <div className="prose-stack prose-full">
          <HotlineList skipPrimary />
          <a className="link-button" href={href('urgences')}>
            {h.numbersLink} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      {/* From pain to hope: four photographs read as one story. */}
      <section className="passage" aria-labelledby="passage-title">
        <div className="passage-head">
          <p className="feature-kicker">{h.passage.kicker}</p>
          <h2 className="feature-title" id="passage-title">
            {h.passage.title}
          </h2>
        </div>
        <ol className="passage-steps">
          {h.passage.steps.map((step, i) => (
            <li key={step.photo} className={`passage-step passage-step-${i + 1}`}>
              <Photo id={step.photo} className="passage-photo" sizes="(max-width: 860px) 92vw, 40vw" />
              <div className="passage-text">
                <p className="passage-n" dir="ltr">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <h3 className="passage-title">{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 1. Understanding violence: illustration beside text, forms as quiet tags. */}
      <section className="feature feature-understand" aria-labelledby="f-understand">
        <Illustration name="door" className="feature-art" />
        <div className="feature-body">
          <p className="feature-kicker">{f.understand.kicker}</p>
          <h2 className="feature-title" id="f-understand">
            {f.understand.title}
          </h2>
          <p className="prose">{f.understand.body}</p>
          <ul className="feature-tags">
            {f.understand.forms.map((form) => (
              <li key={form}>{form}</li>
            ))}
          </ul>
          <More to="comprendre">{f.understand.cta}</More>
        </div>
      </section>

      {/* 2. Warning signs: a tinted panel with a short, honest list. */}
      <section className="feature feature-signs" aria-labelledby="f-signs">
        <div className="feature-body">
          <p className="feature-kicker">{f.signs.kicker}</p>
          <h2 className="feature-title" id="f-signs">
            {f.signs.title}
          </h2>
          <ul className="feature-list">
            {f.signs.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="hint">{f.signs.note}</p>
          <More to="danger">{f.signs.cta}</More>
        </div>
        <Illustration name="lantern" className="feature-art" />
      </section>

      {/* 3. Safety plan: a dark band with the four parts of the plan. */}
      <section className="feature-plan" aria-labelledby="f-plan">
        <div className="feature-plan-head">
          <p className="feature-kicker">{f.plan.kicker}</p>
          <h2 className="feature-title" id="f-plan">
            {f.plan.title}
          </h2>
          <p>{f.plan.body}</p>
        </div>
        <ol className="feature-plan-steps">
          {f.plan.steps.map((step, i) => (
            <li key={step.title}>
              <span className="feature-plan-n" dir="ltr">
                {i + 1}
              </span>
              <strong>{step.title}</strong>
              <span>{step.body}</span>
            </li>
          ))}
        </ol>
        <a className="button button-light" href={href('plan')}>
          {f.plan.cta}
        </a>
      </section>

      {/* 4. Support near her: photo, plain numbers, the map. */}
      <section className="feature feature-support" aria-labelledby="f-support">
        <Photo id="riadWindow" className="arch feature-photo" sizes="(max-width: 860px) 70vw, 20rem" />
        <div className="feature-body">
          <p className="feature-kicker">{f.support.kicker}</p>
          <h2 className="feature-title" id="f-support">
            {f.support.title}
          </h2>
          <p className="prose">{f.support.body}</p>
          <dl className="feature-figures">
            <div>
              <dt dir="ltr">{localCount}</dt>
              <dd>{f.support.places}</dd>
            </div>
            <div>
              <dt dir="ltr">{Object.keys(regions).length}</dt>
              <dd>{f.support.regions}</dd>
            </div>
            <div>
              <dt dir="ltr">8350</dt>
              <dd>{f.support.line}</dd>
            </div>
          </dl>
          <More to="aide">{f.support.cta}</More>
        </div>
      </section>

      {/* 5. Stories: editorial quotes, no counters, no names. */}
      <section className="feature feature-stories" aria-labelledby="f-stories">
        <div className="feature-body">
          <p className="feature-kicker">{f.stories.kicker}</p>
          <h2 className="feature-title" id="f-stories">
            {f.stories.title}
          </h2>
          {community.stories.length > 0 ? (
            <div className="feature-quotes">
              {community.stories.map((s) => (
                <figure key={s.ref} className="feature-quote">
                  <blockquote dir="auto">{(s.title || s.text).slice(0, 140)}</blockquote>
                  <figcaption>
                    {s.alias} · {t.hub.categories[s.category]}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="prose">{f.stories.body}</p>
          )}
          <p className="hint">{f.stories.note}</p>
          <More to="histoires">{f.stories.cta}</More>
        </div>
        <Illustration name="letters" className="feature-art" />
      </section>

      {/* 6. Verified professionals: separate from stories, with their trade. */}
      <section className="feature feature-pros" aria-labelledby="f-pros">
        <Illustration name="badge" className="feature-art" />
        <div className="feature-body">
          <p className="feature-kicker">{f.pros.kicker}</p>
          <h2 className="feature-title" id="f-pros">
            {f.pros.title}
          </h2>
          <p className="prose">{f.pros.body}</p>
          {expertKinds.length > 0 && (
            <ul className="feature-tags">
              {expertKinds.map((k) => (
                <li key={k}>{t.hub.expertCategories[k]}</li>
              ))}
            </ul>
          )}
          <More to="solutions">{f.pros.cta}</More>
        </div>
      </section>

      <section className="stats" aria-labelledby="stats-title">
        <h2 className="stats-title" id="stats-title">
          {h.statsTitle}
        </h2>
        <dl className="stats-grid">
          {h.stats.map((s) => (
            <div key={s.value} className="stat">
              <dt className="stat-value">{s.value}</dt>
              <dd className="stat-label">{s.label}</dd>
            </div>
          ))}
        </dl>
        <p className="stats-source">{h.statsSource}</p>
      </section>

      <section className="split">
        <h2 className="section-label">{h.pathsTitle}</h2>
        <div className="journey">
          {JOURNEY.map((step, s) => (
            <section key={step.id} className="journey-step" aria-labelledby={`journey-${step.id}`}>
              <h3 className="journey-step-title" id={`journey-${step.id}`}>
                {h.journey[step.id].title}
              </h3>
              <p className="hint">{h.journey[step.id].body}</p>
              <ol className="paths">
                {step.routes.map((to, i) => {
                  const path = byRoute[to]
                  return (
                    <li key={to}>
                      <a href={href(to)}>
                        <span className="paths-index" dir="ltr">
                          {String(starts[s] + i + 1).padStart(2, '0')}
                        </span>
                        <span className="paths-body">
                          <strong>{path.title}</strong>
                          <span>{path.body}</span>
                        </span>
                        <span className="arrow" aria-hidden="true">
                          →
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>
      </section>

      <section className="wings">
        <Photo id="sunrise" className="wings-photo" sizes="100vw" />
        <div className="wings-body">
          <h2 className="wings-title">{h.wingsTitle}</h2>
          <p>{h.wingsBody}</p>
          <a className="button button-light" href={href('respirer')}>
            {h.wingsCta} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{h.safetyTitle}</h2>
        <div className="prose-stack">
          <ul className="dash-list">
            {h.safety.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <a className="link-button" href={href('traces')}>
            {h.toTraces} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </div>
  )
}
