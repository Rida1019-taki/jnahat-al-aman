import { useState } from 'react'
import PageHead from '../../components/PageHead.jsx'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { STORY_CATEGORIES } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import { ChipFilter, DemoBadge, EmergencyNote, Loading, VideoPlayer } from './shared.jsx'
import { useDate, useLoad } from './hooks.js'

function TrainingCard({ c }) {
  const { t } = useI18n()
  const h = t.hub
  const date = useDate()
  return (
    <article className="hub-card">
      <p className="hub-meta">
        <span className="badge">{h.types.video}</span>
        {c.author?.verified && <span className="badge badge-verified">{c.author.org ? h.solutions.verifiedOrg : h.solutions.verified}</span>}
        <DemoBadge item={c} />
      </p>
      <h3 className="hub-card-title" dir="auto">
        <a href={href(`solution/${c.ref}`)}>{c.title}</a>
      </h3>
      <VideoPlayer id={c.video} title={c.title} />
      <p dir="auto">{c.summary}</p>
      {c.author && (
        <p className="hub-byline">
          {h.solutions.by} {c.author.ref ? <a href={href(`expert/${c.author.ref}`)}>{c.author.displayName}</a> : <span dir="auto">{c.author.displayName}</span>} ·{' '}
          {c.author.org ? h.orgTypes[c.author.org] : h.expertCategories[c.author.category]}
        </p>
      )}
      <p className="hint">{h.common.published(date(c.publishedAt))}</p>
    </article>
  )
}

export default function Trainings() {
  const { t } = useI18n()
  const h = t.hub
  const v = h.trainings
  const [category, setCategory] = useState('')
  const state = useLoad(() => api.contributions({ type: 'video', category }), [category])
  const list = state.data?.contributions.filter((c) => c.video) ?? []

  return (
    <div className="page">
      <PageHead route="formations" eyebrow={v.eyebrow} title={v.title} lede={v.lede} illustration="phone" />

      <aside className="caution caution-strong">
        <h2 className="section-label">{v.privacyTitle}</h2>
        <ul className="dash-list">
          {v.privacy.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </aside>

      <p className="caution hub-disclaimer" role="note">
        {h.solutions.disclaimer}
      </p>

      <div className="hub-filters">
        <ChipFilter label={h.common.filterCategory} options={STORY_CATEGORIES} labels={h.categories} value={category} onChange={setCategory} />
      </div>

      <section className="hub-cards training-cards" aria-busy={state.status === 'loading'}>
        <h2 className="visually-hidden">{v.title}</h2>
        <Loading state={state} />
        {state.status === 'ready' && list.length === 0 && <p className="empty">{v.empty}</p>}
        {list.map((c) => (
          <TrainingCard key={c.ref} c={c} />
        ))}
      </section>

      <p className="hub-pro-link">
        <a href={href('numerique')}>{v.toDigital}</a>
        {' · '}
        <a href={href('espace-pro')}>{v.proCta}</a>
      </p>
      <EmergencyNote />
    </div>
  )
}
