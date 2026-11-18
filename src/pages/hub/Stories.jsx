import { useState } from 'react'
import PageHead from '../../components/PageHead.jsx'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { STORY_CATEGORIES, STORY_KINDS } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import { ChipFilter, ContributionCard, DemoBadge, EmergencyNote, Loading, Paragraphs, ReportButton } from './shared.jsx'
import { useDate, useLoad } from './hooks.js'

/** Shown while sharing is closed on this server (the default). */
export function ClosedNotice() {
  const { t } = useI18n()
  const s = t.stories
  return (
    <section className="split">
      <h2 className="section-label">{s.closedTitle}</h2>
      <div className="prose-stack">
        <p className="prose">{s.closedBody}</p>
        <h3 className="risk-subtitle">{s.workflowTitle}</h3>
        <ol className="steps">
          {s.workflow.map((step) => (
            <li key={step}>
              <p>{step}</p>
            </li>
          ))}
        </ol>
        <p className="hint">{s.closedMeanwhile}</p>
        <a className="button" href={href('solutions')}>
          {t.hub.nav.solutions}
        </a>
      </div>
    </section>
  )
}

function StoryBadges({ story }) {
  const { t } = useI18n()
  const h = t.hub.stories
  return (
    <p className="hub-meta">
      <span className="badge">{h.badgeShared}</span>
      {story.reviewed && <span className="badge badge-verified">{h.badgeReviewed}</span>}
      <DemoBadge item={story} />
    </p>
  )
}

export function Stories() {
  const { t } = useI18n()
  const h = t.hub
  const [category, setCategory] = useState('')
  const [kind, setKind] = useState('')
  const state = useLoad(() => api.stories({ category, kind }), [category, kind])
  const date = useDate()
  const open = state.status === 'ready' && state.data.open === true

  return (
    <div className="page">
      <PageHead route="histoires" eyebrow={h.stories.eyebrow} title={h.stories.title} lede={open || state.status !== 'ready' ? h.stories.lede : h.stories.closedLede} photo="lanterns" />

      {state.status === 'ready' && !open ? (
        <ClosedNotice />
      ) : (
        <>
          <div className="hub-intro">
            <p className="hint">{h.stories.anonymity}</p>
            <a className="button button-primary" href={href('partager')}>
              {h.stories.shareCta}
            </a>
          </div>
          <div className="hub-filters">
            <ChipFilter label={h.common.filterCategory} options={STORY_CATEGORIES} labels={h.categories} value={category} onChange={setCategory} />
            <ChipFilter label={h.common.filterKind} options={STORY_KINDS} labels={h.kinds} value={kind} onChange={setKind} />
          </div>
          <section className="feed" aria-busy={state.status === 'loading'}>
            <h2 className="visually-hidden">{h.stories.title}</h2>
            <Loading state={state} />
            {open && state.data.stories.length === 0 && <p className="empty">{h.stories.empty}</p>}
            {open &&
              state.data.stories.map((story) => (
                <article key={story.ref} className="story hub-story">
                  <StoryBadges story={story} />
                  <h3 className="hub-card-title" dir={story.title ? 'auto' : undefined}>
                    <a href={href(`histoire/${story.ref}`)}>{story.title || h.kinds[story.kind].label}</a>
                  </h3>
                  <p className="hub-byline">
                    {story.alias} · {h.categories[story.category]} · {h.kinds[story.kind].label}
                  </p>
                  <p className="hub-excerpt" dir="auto">{(story.text || story.solution || story.seeking).slice(0, 260)}{(story.text || '').length > 260 ? '…' : ''}</p>
                  <footer>
                    <time dateTime={story.publishedAt}>{date(story.publishedAt)}</time>
                    <span className={story.guidance > 0 ? 'hub-guidance' : 'hint'}>{story.guidance > 0 ? h.stories.guidance(story.guidance) : h.stories.noGuidance}</span>
                  </footer>
                </article>
              ))}
          </section>
        </>
      )}
    </div>
  )
}

export function StoryPage({ param }) {
  const { t } = useI18n()
  const h = t.hub
  const state = useLoad(() => api.story(param), [param])
  const date = useDate()
  const story = state.data?.story

  return (
    <div className="page">
      <p>
        <a href={href('histoires')}>
          <span className="arrow" aria-hidden="true">
            ←
          </span>{' '}
          {h.common.back}
        </a>
      </p>
      {!story ? (
        <>
          <h1 className="page-title">{h.stories.title}</h1>
          <Loading state={state} />
        </>
      ) : (
        <>
          <article className="hub-detail">
            <StoryBadges story={story} />
            <h1 className="page-title" dir={story.title ? 'auto' : undefined}>
              {story.title || h.kinds[story.kind].label}
            </h1>
            <p className="hub-byline">
              {story.alias} · {h.categories[story.category]} · {h.kinds[story.kind].label} · <time dateTime={story.publishedAt}>{date(story.publishedAt)}</time>
            </p>
            <div className="hub-story-body">
              <Paragraphs text={story.text} />
            </div>
            {['tried', 'seeking', 'solution'].map(
              (key) =>
                story[key] && (
                  <section key={key} className="hub-part">
                    <h2 className="risk-subtitle">{h.stories[key]}</h2>
                    <Paragraphs text={story[key]} />
                  </section>
                ),
            )}
            <ReportButton type="story" refId={story.ref} />
          </article>

          <section className="split">
            <h2 className="section-label">{h.stories.linkedTitle}</h2>
            <div className="hub-cards">
              {state.data.linked.length === 0 ? (
                <div className="prose-stack">
                  <p>{h.stories.noLinked}</p>
                  <a href={href('aide')}>{h.stories.helpLink}</a>
                </div>
              ) : (
                state.data.linked.map((c) => <ContributionCard key={c.ref} c={c} badge={h.stories.linkedBadge} />)
              )}
            </div>
          </section>

          {state.data.general.length > 0 && (
            <section className="split">
              <h2 className="section-label">{h.stories.generalTitle}</h2>
              <div className="hub-cards">
                {state.data.general.map((c) => (
                  <ContributionCard key={c.ref} c={c} badge={h.stories.generalBadge} />
                ))}
              </div>
            </section>
          )}
          <EmergencyNote />
        </>
      )}
    </div>
  )
}
