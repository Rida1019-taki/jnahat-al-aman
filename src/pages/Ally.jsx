import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

function List({ items, className = 'dash-list' }) {
  return (
    <ul className={className}>
      {items.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

/** Example phrases are shown in French and in Moroccan Darija (Arabic and Latin script) in every language. */
function Phrases({ rows, caption }) {
  const { t } = useI18n()
  const a = t.ally
  return (
    <div className="table-wrap" role="region" aria-label={caption} tabIndex={0}>
      <table className="phrase-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{a.colMeaning}</th>
            <th scope="col" lang="fr">
              Français
            </th>
            <th scope="col" lang="ar">
              الدارجة
            </th>
            <th scope="col">Darija (latin)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.fr}>
              <th scope="row">{r.meaning}</th>
              <td lang="fr" dir="ltr">
                {r.fr}
              </td>
              <td lang="ar" dir="rtl">
                {r.ar}
              </td>
              <td dir="ltr">{r.latin}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Ally() {
  const { t } = useI18n()
  const a = t.ally

  return (
    <div className="page">
      <PageHead route="proche" eyebrow={a.eyebrow} title={a.title} lede={a.lede} photo="tea" />

      <section className="split">
        <h2 className="section-label">{a.signsTitle}</h2>
        <List items={a.signs} />
      </section>

      <section className="split">
        <h2 className="section-label">{a.listenTitle}</h2>
        <ol className="steps">
          {a.listen.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="split">
        <div>
          <h2 className="section-label">{a.sayTitle}</h2>
          <p className="hint">{a.sayHint}</p>
        </div>
        <Phrases rows={a.phrases} caption={a.sayTitle} />
      </section>

      <section className="split">
        <div>
          <h2 className="section-label">{a.notSayTitle}</h2>
          <p className="hint">{a.notSayHint}</p>
        </div>
        <Phrases rows={a.notPhrases} caption={a.notSayTitle} />
      </section>

      <section className="split">
        <h2 className="section-label">{a.doTitle}</h2>
        <div className="do-dont">
          <List items={a.do} className="do-list" />
          <div>
            <h3 className="do-dont-title">{a.dontTitle}</h3>
            <List items={a.dont} className="dont-list" />
          </div>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{a.respectTitle}</h2>
        <List items={a.respect} />
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{a.confrontTitle}</h2>
        <List items={a.confront} />
      </section>

      <section className="split">
        <h2 className="section-label">{a.proTitle}</h2>
        <div className="prose-stack">
          <ol className="steps">
            {a.pro.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="actions">
            <a className="button" href={href('aide')}>
              {a.toHelp}
            </a>
            <a className="button" href={href('urgences')}>
              {a.toNumbers}
            </a>
          </div>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{a.minorTitle}</h2>
        <div className="prose-stack">
          <List items={a.minor} />
          <div className="actions">
            <a className="button button-primary" href="tel:2511">
              {a.call2511}
            </a>
            <a className="link-button" href={href('mineures')}>
              {a.toMinors} <span className="arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{a.dangerTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{a.dangerBody}</p>
          <div className="actions">
            <a className="button button-primary" href="tel:19">
              {a.call19}
            </a>
            <a className="button" href="tel:177">
              {a.call177}
            </a>
            <a className="button" href="tel:8350">
              {a.call8350}
            </a>
          </div>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{a.selfTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{a.selfBody}</p>
          <a className="link-button" href={href('plan')}>
            {a.toPlan} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </div>
  )
}
