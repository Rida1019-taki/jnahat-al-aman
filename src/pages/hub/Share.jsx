import { useEffect, useRef, useState } from 'react'
import PageHead from '../../components/PageHead.jsx'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { LIMITS, STORY_CATEGORIES, STORY_KINDS, normalizeStoryCode } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import { ClosedNotice } from './Stories.jsx'
import { CopySecret, RecoverySetup, RecoverStory } from './StoryRecovery.jsx'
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

function StoryReceipt({ receipt, onDone }) {
  const { t } = useI18n()
  const h = t.hub
  const s = h.share
  const title = useRef(null)
  const [status, setStatus] = useState(receipt.status)
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState(null)

  useEffect(() => { title.current?.focus() }, [])

  const check = async () => {
    setChecking(true)
    setCheckError(null)
    try {
      const result = await api.storyStatus(receipt.code)
      setStatus(result.status)
    } catch (err) {
      setCheckError(err)
    } finally {
      setChecking(false)
    }
  }

  return (
    <section className="split">
      <h2 className="section-label" ref={title} tabIndex={-1}>{s.codeTitle}</h2>
      <div className="prose-stack">
        {receipt.recovered && <p>{s.recovery.activated}</p>}
        <p className="hub-code" dir="ltr" data-no-read>{receipt.code}</p>
        <p>{s.codeBody}</p>
        <p className={checkError ? 'form-message' : 'hub-meta'} role="status" aria-busy={checking}>
          {checking ? h.common.loading : checkError ? (
            checkError.status === 404 ? s.track.notFound : errorText(h, checkError)
          ) : (
            <><strong>{s.track.status}</strong> <span className="badge">{h.statuses[status]}</span></>
          )}
        </p>
        <div className="actions">
          <CopySecret value={receipt.code} label={s.copy} failure={s.copyFailed} />
          <button type="button" className="button" disabled={checking} onClick={check}>{s.track.check}</button>
          <button type="button" className="button button-primary" onClick={onDone}>{s.done}</button>
        </div>
        <RecoverySetup code={receipt.code} />
      </div>
    </section>
  )
}

function TrackForm() {
  const { t } = useI18n()
  const h = t.hub
  const tr = h.share.track
  const [code, setCode] = useState('')
  const [found, setFound] = useState(null)
  const [draft, setDraft] = useState(EMPTY)
  const [message, setMessage] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)

  const fail = (err) => setMessage({ ok: false, text: err.status === 404 ? tr.notFound : err.code === 'not_editable' ? tr.notEditable : errorText(h, err) })

  const check = async (event) => {
    event.preventDefault()
    const key = normalizeStoryCode(code)
    if (!key) {
      setInvalid(true)
      event.currentTarget.elements.namedItem('code').focus()
      return
    }
    setBusy(true)
    setMessage(null)
    setConfirm(false)
    try {
      const res = await api.storyStatus(key)
      setFound({ ...res, code: key })
      setDraft(res.draft ?? EMPTY)
    } catch (err) {
      setFound(null)
      setDraft(EMPTY)
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const update = async () => {
    setBusy(true)
    try {
      await api.updateStory(found.code, draft)
      setFound({ ...found, status: 'pending', message: '', draft })
      setMessage({ ok: true, text: tr.updated })
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const withdraw = async () => {
    setBusy(true)
    try {
      await api.withdrawStory(found.code)
      setFound(null)
      setCode('')
      setDraft(EMPTY)
      setConfirm(false)
      setMessage({ ok: true, text: tr.withdrawn })
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const changeCode = (value) => {
    setCode(value)
    setInvalid(false)
    setFound(null)
    setDraft(EMPTY)
    setConfirm(false)
    setMessage(null)
  }

  return (
    <div className="prose-stack hub-form">
      <p>{tr.lede}</p>
      <form className="hub-form" onSubmit={check}>
        <label className="field" htmlFor="track-code">
          <span>{tr.code}</span>
          <input className="input" id="track-code" name="code" dir="ltr" autoComplete="off" autoCapitalize="characters" spellCheck={false}
            aria-describedby="track-format" aria-invalid={invalid || undefined} placeholder="XXXX-XXXX-XXXX" readOnly={busy}
            value={code} onChange={(e) => changeCode(e.target.value)} />
        </label>
        <p className={invalid ? 'form-message' : 'hint'} id="track-format" role={invalid ? 'alert' : undefined}>
          {invalid ? tr.invalidCode : tr.format}
        </p>
        <button type="submit" className="button" disabled={busy}>{tr.check}</button>
      </form>
      {found && (
        <div className="hub-form">
          <p className="hub-meta" role="status">
            <strong>{tr.status}</strong> <span className="badge">{h.statuses[found.status]}</span>
          </p>
          <RecoverySetup key={found.code} code={found.code} initiallyEnabled={found.recoveryEnabled} />
          {found.message && (
            <div className="caution">
              <strong>{tr.message}</strong>
              <p>{found.message}</p>
            </div>
          )}
          {found.draft && (
            <>
              <StoryFields value={draft} onChange={setDraft} idPrefix="edit" />
              <button type="button" className="button button-primary" disabled={busy} onClick={update}>{tr.update}</button>
            </>
          )}
          {!confirm ? (
            <button type="button" className="button" disabled={busy} onClick={() => setConfirm(true)}>{tr.withdraw}</button>
          ) : (
            <button type="button" className="button button-primary hub-danger" disabled={busy} onClick={withdraw}>{tr.withdrawConfirm}</button>
          )}
        </div>
      )}
      {message && <p className={`form-message${message.ok ? ' is-ok' : ''}`} role="status">{message.text}</p>}
    </div>
  )
}

function Track({ onRecover }) {
  const { t } = useI18n()
  const tr = t.hub.share.track
  const [open, setOpen] = useState(false)
  return (
    <section className="split" aria-labelledby="track-title">
      <h2 className="section-label" id="track-title">{tr.title}</h2>
      <div className="hub-form">
        <details className="story-tracker" onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary>{tr.haveCode}</summary>
          {open && <TrackForm />}
        </details>
        <button type="button" className="link-button" onClick={onRecover}>{t.hub.share.recovery.forgot}</button>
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
  const [receipt, setReceipt] = useState(null)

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
      setReceipt(res)
      setStory(EMPTY)
      setConsent(false)
      setStep('code')
    } catch (err) {
      setError(errorText(h, err))
      setStep('write')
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
      ) : step === 'recover' ? (
        <RecoverStory onBack={() => setStep('write')} onRecovered={(result) => {
          setReceipt(result)
          setStep('code')
        }} />
      ) : step === 'code' ? (
        <StoryReceipt receipt={receipt} onDone={() => {
          setReceipt(null)
          setStep('write')
        }} />
      ) : !open ? (
        <>
          <ClosedNotice />
          <Track onRecover={() => setStep('recover')} />
        </>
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
                  <button type="button" className="button" disabled={step === 'sending'} onClick={() => setStep('write')}>
                    {s.edit}
                  </button>
                </div>
              </div>
            </section>
          )}
          {step === 'write' && <Track onRecover={() => setStep('recover')} />}
        </>
      )}
    </div>
  )
}
