import { useEffect, useRef } from 'react'
import ReadAloud from '../components/ReadAloud.jsx'
import SourceList from '../components/SourceList.jsx'
import { violenceTypes } from '../data/violenceTypes.js'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'
import { navKey } from '../lib/sections.js'
import './ViolenceTypes.css'

const entries = Object.entries(violenceTypes)
// Bundle the small plates together: an image request must not disclose which guide was opened.
const artwork = import.meta.glob('../assets/formes/*.svg', { eager: true, import: 'default', query: '?inline' })
const detailHref = (id) => href(`formes/${id}`)

function OtherNames({ type, lang }) {
  return (
    <p className="atlas-other-names">
      {['ar', 'fr'].filter((code) => code !== lang).map((code) => (
        <bdi key={code} lang={code} dir={code === 'ar' ? 'rtl' : 'ltr'}>{type[code]}</bdi>
      ))}
    </p>
  )
}

function Plate({ id, index, eager = false }) {
  const { t } = useI18n()
  return (
    <div className="atlas-plate">
      <img src={artwork[`../assets/formes/${id}.svg`]} width="480" height="300" loading={eager ? 'eager' : 'lazy'} decoding="async" alt={t.guide.topics[id].art} />
      <span className="atlas-folio" dir="ltr" aria-hidden="true">{String(index + 1).padStart(2, '0')} <span>/</span> {String(entries.length).padStart(2, '0')}</span>
    </div>
  )
}

export function ViolenceGallery({ embedded = false }) {
  const { t, lang } = useI18n()
  const g = t.guide
  const Title = embedded ? 'h2' : 'h1'
  const CardTitle = embedded ? 'h3' : 'h2'
  const heading = useRef(null)
  useEffect(() => {
    if (!embedded && document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  }, [embedded])
  return (
    <section className={`atlas-gallery${embedded ? ' atlas-embedded' : ' page'}`} aria-labelledby="atlas-heading">
      <header className="atlas-intro">
        <div>
          <p className="eyebrow">{g.eyebrow}</p>
          <Title className="atlas-title" id="atlas-heading" ref={heading} tabIndex={embedded ? undefined : -1}>{g.title}</Title>
        </div>
        <div className="atlas-invitation">
          <p>{g.intro}</p>
          {embedded && <a className="link-button" href={href('formes')}>{g.all} <span className="arrow" aria-hidden="true">→</span></a>}
          <ReadAloud sectionTitle={embedded ? g.title : undefined} />
        </div>
      </header>
      <ul className="atlas-grid">
        {entries.map(([id, type], index) => (
          <li className="atlas-card" key={id}>
            <Plate id={id} index={index} />
            <div className="atlas-card-copy">
              <CardTitle className="atlas-name" id={`atlas-name-${id}`} lang={lang}>{type[lang]}</CardTitle>
              <OtherNames type={type} lang={lang} />
              <p className="atlas-summary">{g.topics[id].summary}</p>
              <a className="atlas-action" href={detailHref(id)} aria-labelledby={`atlas-action-${id} atlas-name-${id}`}>
                <span id={`atlas-action-${id}`}>{g.explore}</span><span className="arrow" aria-hidden="true">→</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
      <footer className="atlas-footnote">
        <p>{g.note}</p>
        <a className="link-button" href={href('comprendre')}>{t.home.features.understand.cta} <span className="arrow" aria-hidden="true">→</span></a>
      </footer>
    </section>
  )
}

function GuideDetail({ id }) {
  const { t, lang } = useI18n()
  const g = t.guide
  const type = violenceTypes[id]
  const copy = g.topics[id]
  const heading = useRef(null)
  useEffect(() => {
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  }, [id])
  return (
    <article className="page atlas-reader">
      <header className="atlas-cover">
        <div>
          <p className="eyebrow">{g.eyebrow}</p>
          <h1 className="atlas-title" lang={lang} tabIndex={-1} ref={heading}>{type[lang]}</h1>
          <OtherNames type={type} lang={lang} />
          <p className="atlas-meaning">{copy.meaning}</p>
          <ReadAloud />
        </div>
        <Plate id={id} index={entries.findIndex(([slug]) => slug === id)} eager />
      </header>
      <div className="atlas-columns">
        <div className="atlas-reading">
          <section>
            <h2>{g.signs}</h2>
            <ul>{copy.signs.map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
          <section>
            <h2>{g.effects}</h2>
            <p>{copy.effects}</p>
          </section>
          <section>
            <h2>{g.options}</h2>
            <ul>{copy.options.map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
        </div>
        <aside className="atlas-support" aria-labelledby="atlas-professional">
          <h2 id="atlas-professional">{g.professional}</h2>
          <p>{copy.professional}</p>
          <h3>{g.resources}</h3>
          <ul>{type.routes.map((route) => (
            <li key={route}><a href={href(route)}>{t.nav[navKey[route]]}<span className="arrow" aria-hidden="true">→</span></a></li>
          ))}</ul>
        </aside>
      </div>
      <details className="atlas-references">
        <summary>{g.references}</summary>
        <SourceList ids={type.sources} />
      </details>
      <footer className="atlas-footnote">
        <p>{g.note}</p>
        <a className="link-button" href={href('formes')}><span className="arrow" aria-hidden="true">←</span> {g.back}</a>
      </footer>
    </article>
  )
}

export default function ViolenceTypes({ param }) {
  return param ? <GuideDetail id={param} /> : <ViolenceGallery />
}
