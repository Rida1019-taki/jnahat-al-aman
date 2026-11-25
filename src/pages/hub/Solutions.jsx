import { useState } from 'react'
import PageHead from '../../components/PageHead.jsx'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { CONTRIBUTION_TYPES, STORY_CATEGORIES } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import { ChipFilter, ContributionCard, DemoBadge, EmergencyNote, Loading, Paragraphs, ReportButton, VideoPlayer } from './shared.jsx'
import { useDate, useLoad } from './hooks.js'

function Disclaimer() {
  const { t } = useI18n()
  return (
    <p className="caution hub-disclaimer" role="note">
      {t.hub.solutions.disclaimer}
    </p>
  )
}

function ExpertCard({ e }) {
  const { t } = useI18n()
  const h = t.hub
  return (
    <article className="hub-card">
      <p className="hub-meta">
        <span className="badge badge-verified">{h.solutions.verified}</span>
        <DemoBadge item={e} />
      </p>
      <h3 className="hub-card-title">
        <a href={href(`expert/${e.ref}`)}>{e.displayName}</a>
      </h3>
      <p className="hub-byline">{h.expertCategories[e.category]}</p>
      {e.areas.length > 0 && <p className="hint">{e.areas.join(' · ')}</p>}
    </article>
  )
}

function BackLink() {
  const { t } = useI18n()
  return (
    <p>
      <a href={href('solutions')}>
        <span className="arrow" aria-hidden="true">
          ←
        </span>{' '}
        {t.hub.common.back}
      </a>
    </p>
  )
}

export function Solutions() {
  const { t } = useI18n()
  const h = t.hub
  const s = h.solutions
  const [tab, setTab] = useState('content')
  const [type, setType] = useState('')
  const [category, setCategory] = useState('')
  const content = useLoad(() => api.contributions({ type, category }), [type, category])
  const experts = useLoad(() => api.experts(), [])

  return (
    <div className="page">
      <PageHead route="solutions" eyebrow={s.eyebrow} title={s.title} lede={s.lede} illustration="badge" />
      <Disclaimer />

      <div className="segmented hub-tabs" role="group" aria-label={s.title}>
        {['content', 'experts'].map((key) => (
          <button key={key} type="button" className="chip" aria-pressed={tab === key} onClick={() => setTab(key)}>
            {key === 'content' ? s.tabContent : s.tabExperts}
          </button>
        ))}
      </div>

      {tab === 'content' ? (
        <>
          <div className="hub-filters">
            <ChipFilter label={h.common.filterType} options={CONTRIBUTION_TYPES} labels={h.types} value={type} onChange={setType} />
            <ChipFilter label={h.common.filterCategory} options={STORY_CATEGORIES} labels={h.categories} value={category} onChange={setCategory} />
          </div>
          <section className="hub-cards" aria-busy={content.status === 'loading'}>
            <h2 className="visually-hidden">{s.tabContent}</h2>
            <Loading state={content} />
            {content.status === 'ready' && content.data.contributions.length === 0 && <p className="empty">{s.empty}</p>}
            {content.status === 'ready' && content.data.contributions.map((c) => <ContributionCard key={c.ref} c={c} />)}
          </section>
        </>
      ) : (
        <section className="hub-cards">
          <h2 className="visually-hidden">{s.tabExperts}</h2>
          <Loading state={experts} />
          {experts.status === 'ready' && experts.data.experts.length === 0 && <p className="empty">{s.expertsEmpty}</p>}
          {experts.status === 'ready' && experts.data.experts.map((e) => <ExpertCard key={e.ref} e={e} />)}
        </section>
      )}

      <p className="hub-pro-link">
        <a href={href('espace-pro')}>{s.proCta}</a>
      </p>
    </div>
  )
}

export function ContributionPage({ param }) {
  const { t } = useI18n()
  const h = t.hub
  const s = h.solutions
  const state = useLoad(() => api.contribution(param), [param])
  const date = useDate()
  const c = state.data?.contribution

  if (!c)
    return (
      <div className="page">
        <BackLink />
        <h1 className="page-title">{s.title}</h1>
        <Loading state={state} />
      </div>
    )

  const block = (key) =>
    c[key] && (
      <section key={key} className="hub-part">
        <h2 className="risk-subtitle">{s[key]}</h2>
        <Paragraphs text={c[key]} />
      </section>
    )

  return (
    <div className="page">
      <BackLink />
      <article className="hub-detail">
        <p className="hub-meta">
          <span className="badge">{c.type === 'resource' && c.kind ? h.resourceKinds[c.kind] : h.types[c.type]}</span>
          {c.author?.verified && <span className="badge badge-verified">{h.stories.linkedBadge}</span>}
          <DemoBadge item={c} />
        </p>
        <h1 className="page-title" dir="auto">
          {c.title}
        </h1>
        {c.author && (
          <p className="hub-byline">
            {s.by} {c.author.ref ? <a href={href(`expert/${c.author.ref}`)}>{c.author.displayName}</a> : <span dir="auto">{c.author.displayName}</span>} ·{' '}
            {c.author.org ? h.orgTypes[c.author.org] : h.expertCategories[c.author.category]}
          </p>
        )}
        <p className="hint">
          {h.common.published(date(c.publishedAt))} · {h.common.reviewed(date(c.reviewedAt))}
        </p>
        <Disclaimer />
        {c.summary && (
          <p className="lede" dir="auto">
            {c.summary}
          </p>
        )}
        {c.video && (
          <section className="hub-part">
            <h2 className="risk-subtitle">{s.video}</h2>
            <VideoPlayer id={c.video} title={c.title} />
          </section>
        )}
        {block('urgent')}
        {block('body')}
        {c.steps.length > 0 && (
          <section className="hub-part">
            <h2 className="risk-subtitle">{s.steps}</h2>
            <ol className="steps">
              {c.steps.map((step, i) => (
                <li key={i} dir="auto">
                  {step.title && <strong>{step.title}</strong>}
                  {step.text && <p dir="auto">{step.text}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}
        {['audience', 'needs', 'precautions', 'whenProfessional'].map(block)}
        {c.references.length > 0 && (
          <section className="hub-part">
            <h2 className="risk-subtitle">{s.references}</h2>
            <ul className="dash-list">
              {c.references.map((r) => (
                <li key={r.url}>
                  {/* Server only accepts https links; opened without referrer or opener. */}
                  <a href={r.url} target="_blank" rel="noopener noreferrer" dir="auto">
                    {r.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {(c.categories.length > 0 || c.storyRefs.length > 0) && (
          <section className="hub-part">
            {c.categories.length > 0 && (
              <p>
                <strong>{s.categories}</strong> — {c.categories.map((k) => h.categories[k]).join(' · ')}
              </p>
            )}
            {c.storyRefs.length > 0 && (
              <>
                <h2 className="risk-subtitle">{s.linkedStories}</h2>
                <ul className="dash-list">
                  {c.storyRefs.map((ref) => (
                    <li key={ref}>
                      <a href={href(`histoire/${ref}`)}>{h.stories.read}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
        <ReportButton type="contribution" refId={c.ref} />
      </article>
      <EmergencyNote />
    </div>
  )
}

export function ExpertPage({ param }) {
  const { t } = useI18n()
  const h = t.hub
  const s = h.solutions
  const state = useLoad(() => api.expert(param), [param])
  const e = state.data?.expert

  return (
    <div className="page">
      <BackLink />
      {!e ? (
        <>
          <h1 className="page-title">{s.tabExperts}</h1>
          <Loading state={state} />
        </>
      ) : (
        <article className="hub-detail">
          <p className="hub-meta">
            <span className="badge badge-verified">{s.verified}</span>
            <DemoBadge item={e} />
          </p>
          <h1 className="page-title">{e.displayName}</h1>
          <p className="hub-byline">{h.expertCategories[e.category]}</p>
          {e.bio && <Paragraphs text={e.bio} />}
          {e.qualifications && (
            <section className="hub-part">
              <h2 className="risk-subtitle">{s.qualifications}</h2>
              <Paragraphs text={e.qualifications} />
            </section>
          )}
          {e.areas.length > 0 && (
            <section className="hub-part">
              <h2 className="risk-subtitle">{s.areas}</h2>
              <p>{e.areas.join(' · ')}</p>
            </section>
          )}
          <section className="hub-part">
            <h2 className="risk-subtitle">{s.contributions}</h2>
            <div className="hub-cards">
              {state.data.contributions.length === 0 ? <p className="hint">{s.empty}</p> : state.data.contributions.map((c) => <ContributionCard key={c.ref} c={c} />)}
            </div>
          </section>
        </article>
      )}
    </div>
  )
}
