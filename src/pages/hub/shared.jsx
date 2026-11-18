import { useState } from 'react'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { href } from '../../lib/router.js'
import { useDate } from './hooks.js'

/**
 * Splits user text on blank lines; always rendered as text, never as HTML.
 * dir="auto" lets French text read left-to-right inside the Arabic UI, and vice versa.
 */
export function Paragraphs({ text }) {
  return String(text ?? '')
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((para, i) => (
      <p key={i} dir="auto">
        {para}
      </p>
    ))
}

export function Loading({ state }) {
  const { t } = useI18n()
  if (state.status === 'loading') return <p className="hint">{t.hub.common.loading}</p>
  if (state.status === 'error' && typeof navigator !== 'undefined' && navigator.onLine === false) return <p className="hint">{t.status.needsInternet}</p>
  if (state.status === 'error') return <p className="hint">{state.error?.status === 404 ? t.hub.common.notFound : t.hub.common.loadError}</p>
  return null
}

export function DemoBadge({ item }) {
  const { t } = useI18n()
  return item.demo ? <span className="badge badge-secondary">{t.hub.common.demo}</span> : null
}

/** Chip filter row. The value '' means "all". */
export function ChipFilter({ label, options, labels, value, onChange }) {
  const { t } = useI18n()
  return (
    <div className="hub-filter" role="group" aria-label={label}>
      <p className="hub-filter-label">{label}</p>
      <div className="chips">
        {['', ...options].map((key) => (
          <button key={key || 'all'} type="button" className="chip" aria-pressed={value === key} onClick={() => onChange(key)}>
            {key ? (labels[key].label ?? labels[key]) : t.hub.common.all}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ReportButton({ type, refId }) {
  const { t } = useI18n()
  const r = t.hub.report
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [state, setState] = useState('idle')

  const submit = async (event) => {
    event.preventDefault()
    if (!reason) return
    setState('sending')
    try {
      await api.report(type, refId, reason)
      setState('sent')
    } catch (err) {
      setState(err.status === 429 ? 'rate' : 'error')
    }
  }

  if (state === 'sent')
    return (
      <p className="form-message is-ok" role="status">
        {r.sent}
      </p>
    )
  if (!open)
    return (
      <button type="button" className="link-button hub-report" onClick={() => setOpen(true)}>
        {r.button}
      </button>
    )
  return (
    <form className="hub-report-form" onSubmit={submit}>
      <fieldset className="field">
        <legend>{r.title}</legend>
        {Object.entries(t.hub.reasons).map(([key, label]) => (
          <label key={key} className="check">
            <input type="radio" name={`reason-${refId}`} value={key} checked={reason === key} onChange={() => setReason(key)} />
            <span className="check-box" aria-hidden="true" />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={!reason || state === 'sending'}>
          {r.send}
        </button>
        <button type="button" className="link-button" onClick={() => setOpen(false)}>
          {t.hub.common.cancel}
        </button>
      </div>
      {(state === 'error' || state === 'rate') && (
        <p className="form-message" role="status">
          {state === 'rate' ? t.hub.common.rate : r.error}
        </p>
      )}
    </form>
  )
}

/** Short card for an expert contribution; `badge` says why it is shown (linked or general). */
export function ContributionCard({ c, badge }) {
  const { t } = useI18n()
  const h = t.hub
  const date = useDate()
  return (
    <article className="hub-card">
      <p className="hub-meta">
        {badge && <span className="badge badge-verified">{badge}</span>}
        <span className="badge">{c.type === 'resource' && c.kind ? h.resourceKinds[c.kind] : h.types[c.type]}</span>
        <DemoBadge item={c} />
      </p>
      <h3 className="hub-card-title" dir="auto">
        <a href={href(`solution/${c.ref}`)}>{c.title}</a>
      </h3>
      {c.summary && <p dir="auto">{c.summary}</p>}
      {c.author && (
        <p className="hub-byline">
          {h.solutions.by} {c.author.displayName} · {h.expertCategories[c.author.category]}{' '}
          {c.author.verified && <span className="badge badge-verified">{h.solutions.verified}</span>}
        </p>
      )}
      <p className="hint">{h.common.published(date(c.publishedAt))}</p>
    </article>
  )
}

export function EmergencyNote() {
  const { t } = useI18n()
  return (
    <p className="hub-emergency">
      {t.hub.common.emergency} <a href={href('urgences')}>{t.hub.common.emergencyLink}</a>
    </p>
  )
}
