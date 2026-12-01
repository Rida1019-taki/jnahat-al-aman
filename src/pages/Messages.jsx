import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { formatPhone } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { api } from '../lib/api.js'
import { matchIntents } from '../lib/chat/engine.js'
import { dateLocale } from '../lib/locale.js'
import { MESSAGE_LANGUAGES, MESSAGE_LIMITS } from '../lib/messaging.js'
import { href } from '../lib/router.js'
import { ChipFilter } from './hub/shared.jsx'

// Her code, the conversation and her drafts live in memory only: nothing is written to the device.
const IDLE_MS = 5 * 60 * 1000
const REFRESH_MS = 60 * 1000
// Screens that hold or show something private (including her code being typed) close after a few idle minutes.
const PRIVATE_VIEWS = ['write', 'code', 'open', 'thread']

const kindLabel = (t, r) => (r.kind === 'org' ? t.hub.orgTypes[r.type] : t.hub.expertCategories[r.type])

/** Danger now (or self-harm) and "under 18" in what she is writing: the right numbers show at once. */
function signalsIn(text) {
  const intents = text.trim().length < 4 ? [] : matchIntents(text).map((m) => m.intent)
  return { danger: intents.some((i) => i.urgent), minor: intents.some((i) => i.id === 'minor') }
}

function Calls({ numbers }) {
  const { t } = useI18n()
  return (
    <div className="bubble-calls">
      {numbers.map((n) => (
        <a key={n} className="call-chip" href={`tel:${n}`} aria-label={`${t.chat.call} ${n}`}>
          <span aria-hidden="true">☎</span> <span dir="ltr">{n}</span>
        </a>
      ))}
    </div>
  )
}

function Signals({ text }) {
  const { t } = useI18n()
  const m = t.hub.messages
  const { danger, minor } = useMemo(() => signalsIn(text), [text])
  if (!danger && !minor) return null
  return (
    <div className="caution caution-strong" role="alert">
      {danger && (
        <>
          <p>
            <strong>{m.dangerTitle}</strong> {m.danger}
          </p>
          <Calls numbers={['19', '177', '8350']} />
        </>
      )}
      {minor && (
        <>
          <p>{m.minor}</p>
          <Calls numbers={['2511']} />
        </>
      )}
    </div>
  )
}

/** Two-click confirmation, so nothing is deleted by a stray tap. */
function ConfirmButton({ label, confirmLabel, onConfirm }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button type="button" className={`link-button${armed ? ' is-armed' : ''}`} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirmLabel : label}
    </button>
  )
}

function Notice({ notice }) {
  if (!notice) return null
  return (
    <p className={`form-message${notice.ok ? ' is-ok' : ''}`} role="status">
      {notice.text}
    </p>
  )
}

function Recipients({ recipients, onWrite, onBack, notice }) {
  const { t } = useI18n()
  const m = t.hub.messages
  const p = t.hub.partners
  const h = t.help
  const [kind, setKind] = useState('')
  const list = (recipients ?? []).filter((r) => !kind || r.kind === kind)

  return (
    <section className="split" aria-labelledby="msg-choose">
      <h2 className="section-label" id="msg-choose">
        {m.chooseTitle}
      </h2>
      <div className="hub-form">
        <ChipFilter label={m.filter} options={['org', 'expert']} labels={m.kinds} value={kind} onChange={setKind} />
        {recipients === null ? (
          <p className="hint">{t.hub.common.loading}</p>
        ) : list.length === 0 ? (
          <p className="hint">{m.none}</p>
        ) : (
          <ul className="orgs">
            {list.map((r) => (
              <li key={`${r.kind}:${r.ref}`} className="org">
                <div className="org-meta">
                  <span className="tag tag-association">{kindLabel(t, r)}</span>
                  {r.kind === 'org' && <span>{r.city ? `${h.cities[r.city]} · ${h.regions[r.region]}` : h.regions[r.region]}</span>}
                  {r.demo && <span className="badge badge-secondary">{t.hub.common.demo}</span>}
                </div>
                <h3 className="org-name" dir="auto">
                  {r.name}
                </h3>
                <div className="org-details">
                  {r.kind === 'org' && r.services.length > 0 && <p className="org-services">{r.services.map((s) => p.services[s]).join(' · ')}</p>}
                  {r.kind === 'expert' && r.qualifications && <p dir="auto">{r.qualifications}</p>}
                  {r.kind === 'expert' && r.areas.length > 0 && <p dir="auto">{r.areas.join(' · ')}</p>}
                  {r.hours && <p dir="auto">{m.hours(r.hours)}</p>}
                  {r.languages?.length > 0 && <p className="hint">{r.languages.map((l) => p.languages[l]).join(' · ')}</p>}
                  <p className="org-status org-status-verified">{r.kind === 'org' ? p.verified : t.hub.solutions.verified}</p>
                </div>
                <div className="org-actions">
                  <button type="button" className="button button-primary" onClick={() => onWrite(r)}>
                    {m.write}
                  </button>
                  {r.phone && (
                    <a className="org-phone" href={`tel:${r.phone}`} aria-label={`${h.call} ${formatPhone(r.phone)}`}>
                      <span dir="ltr">{formatPhone(r.phone)}</span>
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="actions">
          <button type="button" className="link-button" onClick={onBack}>
            {m.back}
          </button>
        </div>
        <Notice notice={notice} />
      </div>
    </section>
  )
}

function WriteForm({ to, onSent, onBack, errorText }) {
  const { t, lang } = useI18n()
  const m = t.hub.messages
  const [language, setLanguage] = useState(() => (MESSAGE_LANGUAGES.includes(lang) ? lang : 'ar'))
  const [draft, setDraft] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    if (!draft.trim()) return setError(m.errors.empty_message)
    if (!consent) return setError(m.errors.consent_required)
    setBusy(true)
    setError('')
    try {
      onSent(await api.startConversation({ to: { kind: to.kind, ref: to.ref }, language, text: draft, consent }))
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form className="split" onSubmit={submit} noValidate>
      <h2 className="section-label">{m.start}</h2>
      <div className="hub-form">
        <p>
          {m.to} <strong dir="auto">{to.name}</strong> · {kindLabel(t, to)}{' '}
          <button type="button" className="link-button" onClick={onBack}>
            {m.change}
          </button>
        </p>
        <label className="field">
          <span>{m.language}</span>
          <select className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {MESSAGE_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {t.hub.partners.languages[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{m.textLabel}</span>
          <small>{m.textHint}</small>
          <textarea className="input" rows={6} dir="auto" autoComplete="off" maxLength={MESSAGE_LIMITS.text} value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <p className="hint">{m.remaining(MESSAGE_LIMITS.text - draft.length)}</p>
        <Signals text={draft} />
        <label className="check consent">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span className="check-box" aria-hidden="true" />
          <span>{m.consent}</span>
        </label>
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? m.sending : m.send}
          </button>
          <button type="button" className="link-button" onClick={onBack}>
            {m.back}
          </button>
        </div>
        {error && (
          <p className="form-message" role="status">
            {error}
          </p>
        )}
      </div>
    </form>
  )
}

function OpenForm({ onOpen, onBack, notice }) {
  const { t } = useI18n()
  const m = t.hub.messages
  const [value, setValue] = useState('')
  return (
    <form
      className="split"
      onSubmit={(e) => {
        e.preventDefault()
        onOpen(value)
      }}
      noValidate
    >
      <h2 className="section-label">{m.openTitle}</h2>
      <div className="hub-form">
        <label className="field">
          <span>{m.codeLabel}</span>
          <input className="input" dir="ltr" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={value.replace(/[^A-Za-z0-9]/g, '').length !== 16}>
            {m.open}
          </button>
          <button type="button" className="link-button" onClick={onBack}>
            {m.back}
          </button>
        </div>
        <Notice notice={notice} />
      </div>
    </form>
  )
}

function Thread({ conversation: c, busy, onReply, onRefresh, onLeave, onRemove, notice }) {
  const { t, lang } = useI18n()
  const m = t.hub.messages
  const [draft, setDraft] = useState('')
  const when = (iso) => new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  const day = (ymd) => new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'long' }).format(new Date(`${ymd}T12:00:00`))
  const canWrite = c.status === 'open' && c.to !== null

  const submit = async (event) => {
    event.preventDefault()
    if (draft.trim() && (await onReply(draft))) setDraft('')
  }

  return (
    <section className="split" aria-labelledby="msg-thread">
      <h2 className="section-label" id="msg-thread">
        {m.threadTitle}
      </h2>
      <div className="hub-form">
        {c.to && (
          <p>
            {m.to} <strong dir="auto">{c.to.name}</strong> · {kindLabel(t, c.to)}
          </p>
        )}
        <p className="hint">
          {m.ref(c.ref)} · {m.expires(day(c.expiresOn))}
        </p>
        {!c.to && <p className="caution">{m.unavailable}</p>}
        {c.status === 'closed' && <p className="caution">{m.closedThread}</p>}
        <div className="chat-log human-log" role="log" aria-label={m.threadTitle} tabIndex={0}>
          {c.messages.map((msg, i) => (
            <div key={i} className={`bubble ${msg.from === 'her' ? 'bubble-me' : 'bubble-bot'}`}>
              <span className="speaker-label" dir="auto">{msg.from === 'her' ? m.her : (c.to?.name ?? m.recipientLabel)}</span>
              {msg.text.split('\n').map((line, j) => (
                <p key={j} dir="auto">{line}</p>
              ))}
              <p className="bubble-time">
                <time dateTime={msg.at}>{when(msg.at)}</time>
              </p>
            </div>
          ))}
        </div>
        {c.messages.at(-1).from === 'her' && <p className="hint">{m.noReply}</p>}
        {canWrite && (
          <form className="chat-form" onSubmit={submit}>
            <label className="visually-hidden" htmlFor="msg-reply">
              {m.reply}
            </label>
            <textarea
              id="msg-reply"
              className="input"
              rows={3}
              dir="auto"
              autoComplete="off"
              maxLength={MESSAGE_LIMITS.text}
              placeholder={m.reply}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="button button-primary" disabled={busy || !draft.trim()}>
              {m.send}
            </button>
          </form>
        )}
        {canWrite && <Signals text={draft} />}
        <div className="actions">
          <button type="button" className="button" onClick={() => onRefresh()} disabled={busy}>
            {m.refresh}
          </button>
          <button type="button" className="button" onClick={onLeave}>
            {m.leave}
          </button>
          <ConfirmButton label={m.remove} confirmLabel={m.removeConfirm} onConfirm={onRemove} />
        </div>
        <Notice notice={notice} />
      </div>
    </section>
  )
}

export default function Messages() {
  const { t } = useI18n()
  const m = t.hub.messages
  const [open, setOpen] = useState(null)
  const [view, setView] = useState('intro')
  const [notice, setNotice] = useState(null)
  const [recipients, setRecipients] = useState(null)
  const [to, setTo] = useState(null)
  const [code, setCode] = useState('')
  const [conversation, setConversation] = useState(null)
  const [busy, setBusy] = useState(false)
  const seen = useRef(0)

  useEffect(() => {
    let alive = true
    api.messagesStatus().then(
      (s) => alive && setOpen(s.open === true),
      () => alive && setOpen(false),
    )
    return () => {
      alive = false
    }
  }, [])

  const errorText = useCallback((err) => (navigator.onLine === false ? m.errors.offline : (m.errors[err?.code] ?? t.hub.common.error)), [m, t])

  /** Back to the start, forgetting the code and the conversation. */
  const forget = useCallback((text = '') => {
    setCode('')
    setConversation(null)
    setTo(null)
    seen.current = 0
    setView('intro')
    setNotice(text ? { ok: true, text } : null)
  }, [])

  /** Shows the conversation; answers that arrived since the last look are announced. */
  const show = useCallback(
    (c, first = false) => {
      const fresh = first ? c.unread : c.messages.slice(seen.current).filter((x) => x.from === 'pro').length
      seen.current = c.messages.length
      setConversation(c)
      if (fresh > 0) setNotice({ ok: true, text: m.newReplies(fresh) })
    },
    [m],
  )

  // In case the phone is left open on a private screen.
  useEffect(() => {
    if (!PRIVATE_VIEWS.includes(view)) return
    const close = () => forget(m.idle)
    let timer = setTimeout(close, IDLE_MS)
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(close, IDLE_MS)
    }
    const events = ['pointerdown', 'keydown', 'scroll']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [view, forget, m.idle])

  const refresh = useCallback(
    async (quiet = false) => {
      try {
        if (!quiet) setNotice(null)
        show((await api.openConversation(code)).conversation)
      } catch (err) {
        if (err.status === 404) forget(m.errors.not_found)
        else if (!quiet) setNotice({ ok: false, text: errorText(err) })
      }
    },
    [code, show, forget, errorText, m],
  )

  // While the conversation is on screen, look for an answer every minute.
  useEffect(() => {
    if (view !== 'thread') return
    const timer = setInterval(() => document.visibilityState === 'visible' && refresh(true), REFRESH_MS)
    return () => clearInterval(timer)
  }, [view, refresh])

  const choose = async () => {
    setNotice(null)
    setView('choose')
    setRecipients(null)
    try {
      setRecipients((await api.messageRecipients()).recipients)
    } catch (err) {
      setRecipients([])
      setNotice({ ok: false, text: errorText(err) })
    }
  }

  const openWith = async (value) => {
    setNotice(null)
    try {
      const { conversation: c } = await api.openConversation(value)
      setCode(value)
      show(c, true)
      setView('thread')
    } catch (err) {
      setNotice({ ok: false, text: errorText(err) })
    }
  }

  const reply = async (text) => {
    setBusy(true)
    setNotice(null)
    try {
      show((await api.sendMessage(code, text)).conversation)
      return true
    } catch (err) {
      if (err.status === 404) forget(m.errors.not_found)
      else setNotice({ ok: false, text: errorText(err) })
      return false
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    try {
      await api.deleteConversation(code)
      forget(m.removed)
    } catch (err) {
      if (err.status === 404) forget(m.removed)
      else setNotice({ ok: false, text: errorText(err) })
    }
  }

  return (
    <div className="page">
      <PageHead route="ecrire" eyebrow={m.eyebrow} title={m.title} lede={m.lede} />

      {open === null && <p className="hint">{t.hub.common.loading}</p>}

      {open === false && (
        <section className="caution">
          <p>{m.closed}</p>
          <div className="actions">
            <a className="button" href={href('urgences')}>
              {t.nav.emergency}
            </a>
            <a className="button" href={href('parler')}>
              {t.nav.chat}
            </a>
            <a className="button" href={href('aide')}>
              {t.nav.help}
            </a>
          </div>
        </section>
      )}

      {open && view === 'intro' && (
        <div className="vault-layout">
          <section>
            <div className="actions">
              <button type="button" className="button button-primary" onClick={choose}>
                {m.start}
              </button>
              <button
                type="button"
                className="button"
                onClick={() => {
                  setNotice(null)
                  setView('open')
                }}
              >
                {m.haveCode}
              </button>
            </div>
            <Notice notice={notice} />
          </section>
          <aside className="caution">
            <h2 className="section-label">{m.beforeTitle}</h2>
            <ul className="dash-list">
              {m.before.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {open && view === 'choose' && (
        <Recipients
          recipients={recipients}
          notice={notice}
          onBack={() => forget()}
          onWrite={(r) => {
            setTo(r)
            setNotice(null)
            setView('write')
          }}
        />
      )}

      {open && view === 'write' && to && (
        <WriteForm
          to={to}
          errorText={errorText}
          onBack={() => setView('choose')}
          onSent={({ code: newCode, conversation: c }) => {
            setCode(newCode)
            show(c, true)
            setView('code')
          }}
        />
      )}

      {open && view === 'code' && (
        <section className="split" aria-labelledby="msg-code">
          <h2 className="section-label" id="msg-code">
            {m.codeTitle}
          </h2>
          <div className="prose-stack">
            <p>{m.codeText}</p>
            <p className="hub-code" dir="ltr">
              {code}
            </p>
            <ul className="dash-list dash-list-small">
              {m.codeTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <div className="actions">
              <button type="button" className="button button-primary" onClick={() => setView('thread')}>
                {m.codeDone}
              </button>
            </div>
          </div>
        </section>
      )}

      {open && view === 'open' && <OpenForm notice={notice} onOpen={openWith} onBack={() => forget()} />}

      {open && view === 'thread' && conversation && (
        <Thread conversation={conversation} busy={busy} notice={notice} onReply={reply} onRefresh={refresh} onLeave={() => forget(m.leaveNotice)} onRemove={remove} />
      )}
    </div>
  )
}
