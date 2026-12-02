import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { normalizeStoryCode, STORY_RECOVERY_WORD_COUNT } from '../../lib/hub.js'

const hasWords = (text) => typeof text === 'string' && text.trim().split(/\s+/u).length === STORY_RECOVERY_WORD_COUNT

export function CopySecret({ value, label, failure }) {
  const { t } = useI18n()
  const [state, setState] = useState('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <>
      <button type="button" className="button" onClick={copy}>{state === 'copied' ? t.hub.share.copied : label}</button>
      {state === 'failed' && <span className="hint" role="status">{failure}</span>}
    </>
  )
}

function PhraseControls({ code, enabled, onEnabled }) {
  const { t, lang } = useI18n()
  const r = t.hub.share.recovery
  const [phrase, setPhrase] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const change = async (enable) => {
    setBusy(true)
    setNotice(null)
    try {
      if (enable) {
        const result = await api.createStoryRecovery(code, lang, enabled)
        if (!hasWords(result.phrase)) throw new Error('Invalid recovery phrase receipt')
        setPhrase(result.phrase)
      } else {
        const result = await api.disableStoryRecovery(code)
        if (result.enabled !== false) throw new Error('Invalid recovery settings receipt')
        setNotice({ text: r.disabled, ok: true })
      }
      onEnabled(enable)
    } catch (err) {
      if (err.code === 'recovery_already_enabled') {
        onEnabled(true)
        setNotice({ text: r.alreadyEnabled, ok: false })
      } else {
        setNotice({ text: err.status === 429 ? t.hub.common.rate : err.status === 404 ? t.hub.share.track.notFound : t.hub.common.error, ok: false })
      }
    } finally {
      setBusy(false)
    }
  }

  if (phrase) return (
    <div className="hub-form">
      <p role="status">{r.keep}</p>
      <p className="hub-code recovery-words" dir="auto" data-no-read>{phrase}</p>
      <div className="actions">
        <CopySecret value={phrase} label={r.copy} failure={r.copyFailed} />
        <button type="button" className="button" onClick={() => setPhrase('')}>{r.saved}</button>
      </div>
    </div>
  )
  return (
    <div className="hub-form">
      <p>{enabled ? r.activeHint : r.optIn}</p>
      <div className="actions">
        <button type="button" className="button" disabled={busy} onClick={() => change(true)}>{enabled ? r.replace : r.enable}</button>
        {enabled && <button type="button" className="link-button" disabled={busy} onClick={() => change(false)}>{r.disable}</button>}
      </div>
      {notice && <p className={`form-message${notice.ok ? ' is-ok' : ''}`} role="status">{notice.text}</p>}
    </div>
  )
}

export function RecoverySetup({ code, initiallyEnabled = false }) {
  const { t } = useI18n()
  const [enabled, setEnabled] = useState(initiallyEnabled)
  const [open, setOpen] = useState(false)
  return (
    <details className="story-tracker" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{t.hub.share.recovery.settings}</summary>
      {open && <PhraseControls code={code} enabled={enabled} onEnabled={setEnabled} />}
    </details>
  )
}

export function RecoverStory({ onBack, onRecovered }) {
  const { t } = useI18n()
  const s = t.hub.share
  const r = s.recovery
  const [phrase, setPhrase] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [candidate, setCandidate] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [candidate])

  const prepare = async (event) => {
    event.preventDefault()
    if (!hasWords(phrase)) {
      setError(r.format)
      event.currentTarget.elements.namedItem('phrase').focus()
      return
    }
    setBusy(true)
    setError('')
    try {
      const { code } = await api.recoverStoryCode(phrase)
      if (!normalizeStoryCode(code)) throw new Error('Invalid replacement code receipt')
      setCandidate(code)
    } catch (err) {
      setError(err.status === 429 ? t.hub.common.rate : err.status === 404 ? r.noMatch : t.hub.common.error)
    } finally {
      setBusy(false)
    }
  }

  const activate = async () => {
    setBusy(true)
    setError('')
    try {
      const { status } = await api.activateStoryCode(phrase, candidate)
      if (!Object.hasOwn(t.hub.statuses, status)) throw new Error('Invalid activation receipt')
      onRecovered({ code: candidate, status, recovered: true })
    } catch (err) {
      setError(err.status === 429 ? t.hub.common.rate : r.activationError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="split">
      <h2 className="section-label" tabIndex={-1} ref={heading}>{candidate ? r.newCode : r.forgot}</h2>
      <div className="hub-form">
        {candidate ? (
          <>
            <p>{r.saveFirst}</p>
            <p className="hub-code" dir="ltr" data-no-read>{candidate}</p>
            <div className="actions">
              <CopySecret value={candidate} label={s.copy} failure={s.copyFailed} />
              <button type="button" className="button button-primary" disabled={busy} onClick={activate}>{r.activate}</button>
            </div>
          </>
        ) : (
          <form className="hub-form" onSubmit={prepare}>
            <label className="field">
              <span>{r.question}</span>
              <input className="input" id="recovery-phrase" type={revealed ? 'text' : 'password'} dir="auto" name="phrase" aria-describedby={error ? 'phrase-hint recovery-error' : 'phrase-hint'} maxLength={512}
                autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} readOnly={busy}
                value={phrase} onChange={(e) => { setPhrase(e.target.value); setError('') }} />
            </label>
            <p className="hint" id="phrase-hint">{r.hint}</p>
            <button type="button" className="link-button" aria-pressed={revealed} aria-controls="recovery-phrase" onClick={() => setRevealed(!revealed)}>{r.showWords}</button>
            <button type="submit" className="button button-primary" disabled={busy}>{r.prepare}</button>
          </form>
        )}
        {error && <p className="form-message" id="recovery-error" role="alert">{error}</p>}
        <button type="button" className="link-button" disabled={busy} onClick={onBack}>{t.hub.common.back}</button>
      </div>
    </section>
  )
}
