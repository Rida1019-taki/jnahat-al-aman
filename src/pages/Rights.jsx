import PageHead from '../components/PageHead.jsx'
import SourceList from '../components/SourceList.jsx'
import { useI18n } from '../i18n.jsx'

export default function Rights() {
  const { t } = useI18n()
  const r = t.rights

  return (
    <div className="page">
      <PageHead route="droits" eyebrow={r.eyebrow} title={r.title} lede={r.lede} photo="zellige" />

      <ol className="articles">
        {r.items.map((item, i) => (
          <li key={item.title}>
            <span className="articles-index" dir="ltr">
              {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]}
            </span>
            <h2>{item.title}</h2>
            <p>{item.body}</p>
          </li>
        ))}
      </ol>

      <section className="split">
        <div>
          <h2 className="section-label">{r.textsTitle}</h2>
          <p className="hint">{r.textsHint}</p>
        </div>
        <div className="law-texts">
          {r.texts.map((law) => (
            <article key={law.id} className="law-text">
              <p className="law-ref">{law.ref}</p>
              <h3>{law.title}</h3>
              <p>{law.summary}</p>
              {law.penalty && (
                <p className="law-penalty">
                  <strong>{r.penaltyLabel}</strong> {law.penalty}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{r.stepsTitle}</h2>
        <ol className="steps">
          {r.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="split">
        <h2 className="section-label">{r.sourcesTitle}</h2>
        <SourceList ids={['law-lahfaia', 'law-mra', 'law-social', 'eblagh', 'cndp']} />
      </section>

      <aside className="fineprint">
        <p>{r.disclaimer}</p>
        <p>{r.source}</p>
      </aside>
    </div>
  )
}
