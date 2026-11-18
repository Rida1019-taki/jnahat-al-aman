import Photo from '../components/Photo.jsx'
import { CLAIMS, ORGS, VERIFIED_ON, claimStatus, photos, sourceById, sources } from '../data/credits.js'
import { useI18n } from '../i18n.jsx'
import { dateLocale, pick } from '../lib/locale.js'

const CATEGORIES = ['stats', 'law', 'health', 'numbers', 'child', 'privacy', 'research']

function formatDate(value, lang) {
  if (!value) return null
  const [y, m, d] = value.split('-').map(Number)
  if (!m) return String(y)
  const opts = d ? { dateStyle: 'long' } : { month: 'long', year: 'numeric' }
  return new Intl.DateTimeFormat(dateLocale[lang], opts).format(new Date(y, m - 1, d || 1))
}

export default function Sources() {
  const { t, lang } = useI18n()
  const c = t.credits

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="page-title">{c.title}</h1>
        <p className="lede">{c.lede}</p>
      </header>

      <section className="split">
        <h2 className="section-label">{c.statusTitle}</h2>
        <dl className="status-legend">
          {['verified', 'secondary', 'review'].map((s) => (
            <div key={s}>
              <dt>
                <span className={`badge badge-${s}`}>{c.status[s]}</span>
              </dt>
              <dd>{c.statusHelp[s]}</dd>
            </div>
          ))}
        </dl>
      </section>

      {CATEGORIES.map((cat) => (
        <section key={cat} className="split">
          <h2 className="section-label">{c.categories[cat]}</h2>
          <ul className="claims">
            {CLAIMS.filter((cl) => cl.category === cat).map((cl) => {
              const status = claimStatus(cl)
              return (
                <li key={cl.id} className="claim">
                  <p className="claim-text">
                    <span className={`badge badge-${status}`}>{c.status[status]}</span> {c.claims[cl.id]}
                  </p>
                  <ul className="claim-sources">
                    {cl.sources.map((id) => {
                      const s = sourceById(id)
                      return (
                        <li key={id}>
                          <a href={s.url} target="_blank" rel="noopener noreferrer" lang={s.lang}>
                            {s.title}
                          </a>
                          <span className="hint">
                            {' — '}
                            {pick(ORGS[s.org], lang)}
                            {s.published && ` · ${c.published} ${formatDate(s.published, lang)}`}
                            {` · ${c.language} ${c.langNames[s.lang]}`}
                            {` · ${c.checked} ${formatDate(VERIFIED_ON, lang)}`}
                            {s.status !== 'verified' && ` · ${c.status[s.status]}`}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      <section className="split">
        <h2 className="section-label">{c.allTitle}</h2>
        <p className="hint">{c.allHint(sources.length)}</p>
      </section>

      <section className="split">
        <h2 className="section-label">{c.photosTitle}</h2>
        <ul className="credit-grid">
          {Object.entries(photos).map(([id, p]) => (
            <li key={id}>
              <Photo id={id} className="credit-thumb" sizes="12rem" />
              <p>{t.photos[id]}</p>
              <p className="hint">
                {c.by} {p.author} —{' '}
                <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer">
                  {p.license}
                </a>
                {' · '}
                <a href={p.source} target="_blank" rel="noopener noreferrer">
                  Wikimedia Commons
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <aside className="fineprint">
        <p>{c.note}</p>
        <p>{c.signalNote}</p>
        <p>{c.reviewNote}</p>
      </aside>
    </div>
  )
}
