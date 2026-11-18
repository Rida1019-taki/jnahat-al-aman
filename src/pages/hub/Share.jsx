import { useState } from 'react'
import PageHead from '../../components/PageHead.jsx'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { LIMITS, STORY_CATEGORIES, STORY_KINDS } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import { ClosedNotice } from './Stories.jsx'
import { Loading, Paragraphs } from './shared.jsx'
import { useLoad } from './hooks.js'

const EMPTY = { kind: '', category: '', title: '', text: '', tried: '', seeking: '', solution: '' }
const total = (s) => [s.text, s.tried, s.seeking, s.solution].join('').trim().length

/** The story fields, shared by the first submission and later edits. */
function StoryFields({ value, onChange, idPrefix }) {
  const { t } = useI18n()
  const h = t.hub
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value })
  const area = (key, rows, max) => (
    <label className="field">
      <span>{h.share.fields[key]}</span>
      {key === 'text' && <small>{h.share.fields.textHint}</small>}
      <textarea className="input" id={`${idPrefix}-${key}`} rows={rows} maxLength={max} value={value[key]} onChange={set(key)} />
    </label>
  )
  return (
    <>
      <fieldset className="field">
        <legend>{h.share.kindLegend}</legend>
        <div className="hub-kinds">
          {STORY_KINDS.map((kind) => (
            <label key={kind} className="hub-kind">
              <input type="radio" name={`${idPrefix}-kind`} value={kind} checked={value.kind === kind} onChange={set('kind')} />
              <strong>{h.kinds[kind].label}</strong>
              <small>{h.kinds[kind].hint}</small>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>{h.share.category}</span>
        <select className="input" value={value.category} onChange={set('category')}>
          <option value="">—</option>
          {STORY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {h.categories[c]}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>{h.share.fields.title}</span>
        <input className="input" maxLength={LIMITS.title} value={value.title} onChange={set('title')} />
      </label>
      {area('text', 8, LIMITS.text)}
      {area('tried', 3, LIMITS.field)}
      {area('seeking', 3, LIMITS.field)}
      {area('solution', 3, LIMITS.solution)}
      <p className={`counter${total(value) > 0 && total(value) < LIMITS.minTotal ? ' is-short' : ''}`} dir="ltr">
        {h.share.count(total(value), LIMITS.text)}
      </p>
    </>
  )
}

function errorText(h, err) {
  if (err.status === 429) return h.common.rate
  return h.share.errors[err.code] ?? h.common.error
}

function Track() {
  const { t } = useI18n()
  const h = t.hub
  const tr = h.share.track
  const [code, setCode] = useState('')
  const [found, setFound] = useState(null)
  const [draft, setDraft] = useState(EMPTY)
  const [message, setMessage] = useState(null)
  const [confirm, setConfirm] = useState(false)

  const fail = (err) => setMessage({ ok: false, text: err.status === 404 ? tr.notFound : err.code === 'not_editable' ? tr.notEditable : errorText(h, err) })

  const check = async (event) => {
    event.preventDefault()
    setMessage(null)
    setConfirm(false)
    try {
      const res = await api.storyStatus(code)
      setFound(res)
      if (res.draft) setDraft(res.draft)
    } catch (err) {
      setFound(null)
      fail(err)
    }
  }

  const update = async () => {
    try {
      await api.updateStory(code, draft)
      setFound({ status: 'pending', message: '', draft })
      setMessage({ ok: true, text: tr.updated })
    } catch (err) {
      fail(err)
    }
  }

  const withdraw = async () => {
    try {
      await api.withdrawStory(code)
      setFound(null)
      setCode('')
      setMessage({ ok: true, text: tr.withdrawn })
    } catch (err) {
      fail(err)
    }
  }

  return (
    <section className="split" aria-labelledby="track-title">
      <h2 className="section-label" id="track-title">
        {tr.title}
      </h2>
      <div className="prose-stack hub-form">
        <p>{tr.lede}</p>
        <form className="mod-login" onSubmit={check}>
          <label htmlFor="track-code">{tr.code}</label>
          <input id="track-code" autoComplete="off" spellCheck={false} dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="button" disabled={code.replace(/[^A-Za-z0-9]/g, '').length !== 16}>
            {tr.check}
          </button>
        </form>
        {found && (
          <div className="hub-form">
            <p className="hub-meta">
              <strong>{tr.status}</strong> <span className="badge">{h.statuses[found.status]}</span>
            </p>
            {found.message && (
              <div className="caution">
                <strong>{tr.message}</strong>
                <p>{found.message}</p>
              </div>
            )}
            {found.draft && (
              <>
                <StoryFields value={draft} onChange={setDraft} idPrefix="edit" />
                <button type="button" className="button button-primary" onClick={update}>
                  {tr.update}
                </button>
              </>
            )}
            {!confirm ? (
              <button type="button" className="button" onClick={() => setConfirm(true)}>
                {tr.withdraw}
              </button>
            ) : (
              <button type="button" className="button button-primary hub-danger" onClick={withdraw}>
                {tr.withdrawConfirm}
              </button>
            )}
          </div>
        )}
        {message && (
          <p className={`form-message${message.ok ? ' is-ok' : ''}`} role="status">
            {message.text}
          </p>
        )}
      </div>
    </section>
  )
}

export default function Share() {
  const { t } = useI18n()
  const h = t.hub
  const s = h.share
  const state = useLoad(() => api.stories(), [])
  const [story, setStory] = useState(EMPTY)
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState('')
  const [step, setStep] = useState('write')
  const [error, setError] = useState('')
  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)

  const check = () => {
    if (!story.kind) return 'invalid_kind'
    if (!story.category) return 'invalid_category'
    if (total(story) < LIMITS.minTotal) return 'too_short'
    if (!consent) return 'consent_required'
    return ''
  }

  const preview = (event) => {
    event.preventDefault()
    const problem = check()
    setError(problem ? s.errors[problem] : '')
    if (!problem) setStep('preview')
  }

  const submit = async () => {
    setStep('sending')
    try {
      const res = await api.submitStory({ ...story, consent, website })
      setCode(res.code)
      setStory(EMPTY)
      setConsent(false)
      setStep('code')
    } catch (err) {
      setError(errorText(h, err))
      setStep('write')
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      // Clipboard can be blocked; the code stays visible to write down.
    }
  }

  const open = state.status === 'ready' && state.data.open === true

  return (
    <div className="page">
      <PageHead route="partager" eyebrow={s.eyebrow} title={s.title} lede={s.lede} />

      <div className="caution caution-strong hub-safety" role="note">
        <p>
          <strong>{s.safety}</strong>
        </p>
        <ul className="dash-list dash-list-small">
          {s.avoid.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <a href={href('urgences')}>{h.common.emergencyLink}</a>
      </div>

      {state.status !== 'ready' ? (
        <Loading state={state} />
      ) : !open ? (
        <ClosedNotice />
      ) : step === 'code' ? (
        <section className="split" aria-live="polite">
          <h2 className="section-label">{s.codeTitle}</h2>
          <div className="prose-stack">
            <p className="hub-code" dir="ltr">
              {code}
            </p>
            <p>{s.codeBody}</p>
            <div className="actions">
              <button type="button" className="button" onClick={copy}>
                {copied ? s.copied : s.copy}
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  setCode('')
                  setCopied(false)
                  setStep('write')
                }}
              >
                {s.done}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          {step === 'write' ? (
            <form className="split" onSubmit={preview} noValidate>
              <h2 className="section-label">{s.title}</h2>
              <div className="hub-form">
                <StoryFields value={story} onChange={setStory} idPrefix="share" />
                <div className="honeypot" aria-hidden="true">
                  <label>
                    Website
                    <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </label>
                </div>
                <label className="check consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span className="check-box" aria-hidden="true" />
                  <span>{s.consent}</span>
                </label>
                <button type="submit" className="button button-primary">
                  {s.preview}
                </button>
                {error && (
                  <p className="form-message" role="status">
                    {error}
                  </p>
                )}
              </div>
            </form>
          ) : (
            <section className="split">
              <h2 className="section-label">{s.previewTitle}</h2>
              <div className="prose-stack hub-preview">
                <p className="hint">{s.previewNote}</p>
                <p className="hub-byline">
                  {h.categories[story.category]} · {h.kinds[story.kind].label}
                </p>
                {story.title && (
                  <h3 className="hub-card-title" dir="auto">
                    {story.title}
                  </h3>
                )}
                <Paragraphs text={story.text} />
                {['tried', 'seeking', 'solution'].map(
                  (key) =>
                    story[key].trim() && (
                      <div key={key}>
                        <h4 className="risk-subtitle">{h.stories[key]}</h4>
                        <Paragraphs text={story[key]} />
                      </div>
                    ),
                )}
                <div className="actions">
                  <button type="button" className="button button-primary" disabled={step === 'sending'} onClick={submit}>
                    {step === 'sending' ? s.sending : s.submit}
                  </button>
                  <button type="button" className="button" onClick={() => setStep('write')}>
                    {s.edit}
                  </button>
                </div>
              </div>
            </section>
          )}
          <Track />
        </>
      )}
    </div>
  )
}
