import { useCallback, useEffect, useState } from 'react'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { dateLocale } from '../../lib/locale.js'
import { MESSAGE_LIMITS } from '../../lib/messaging.js'

// Same as the server and the partner portal: a session that can read women's messages ends after 15 idle minutes.
const IDLE_MS = 15 * 60 * 1000

/** Women's messages to a verified expert (server/messages.js). Texts are shown as plain text only. */
export default function ProInbox({ token, onLogout }) {
  const { t, lang } = useI18n()
  const h = t.hub
  const x = h.pro.inbox
  const [state, setState] = useState({ status: 'loading' })
  const [current, setCurrent] = useState(null)
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  const when = (iso) => new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  const day = (ymd) => new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'long' }).format(new Date(`${ymd}T12:00:00`))
  const errorText = (err) => (err.status === 429 ? h.common.rate : (x.errors[err.code] ?? h.common.error))
  const details = (c) => [x.expires(day(c.expiresOn)), c.language && x.language(h.partners.languages[c.language])].filter(Boolean).join(' · ')

  const load = useCallback(async () => {
    try {
      setState({ status: 'ready', ...(await api.proInbox(token)) })
    } catch (err) {
      if (err.status === 401) onLogout()
      else setState({ status: err.code === 'messages_closed' ? 'closed' : 'error' })
    }
  }, [token, onLogout])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  // Nothing stays on screen if the computer is left open.
  useEffect(() => {
    let timer = setTimeout(onLogout, IDLE_MS)
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(onLogout, IDLE_MS)
    }
    const events = ['pointerdown', 'keydown', 'scroll']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [onLogout])

  const toggle = async (enabled) => {
    setMessage(null)
    try {
      await api.proMessaging(token, enabled)
      await load()
    } catch (err) {
      if (err.status === 401) return onLogout()
      setMessage({ ok: false, text: errorText(err) })
    }
  }

  const openOne = async (id) => {
    setMessage(null)
    try {
      setCurrent((await api.proConversation(token, id)).conversation)
    } catch (err) {
      if (err.status === 401) return onLogout()
      setCurrent(null)
      setMessage({ ok: false, text: errorText(err) })
      load()
    }
  }

  const act = async (body) => {
    setBusy(true)
    setMessage(null)
    try {
      setCurrent((await api.proAct(token, current.id, body)).conversation)
      if (body.action === 'reply') setDraft('')
    } catch (err) {
      if (err.status === 401) return onLogout()
      setMessage({ ok: false, text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const back = () => {
    setCurrent(null)
    setDraft('')
    setMessage(null)
    load()
  }

  return (
    <section className="split" aria-labelledby="pro-inbox">
      <h2 className="section-label" id="pro-inbox">
        {x.title}
      </h2>
      <div className="hub-form">
        <p className="hint">{x.lede}</p>
        <ul className="dash-list dash-list-small">
          {x.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>

        {state.status === 'loading' && <p className="hint">{h.common.loading}</p>}
        {state.status === 'closed' && <p className="caution">{x.errors.messages_closed}</p>}
        {state.status === 'error' && <p className="hint">{h.common.loadError}</p>}

        {state.status === 'ready' && !current && (
          <>
            <label className="switch">
              <input type="checkbox" checked={state.enabled} onChange={(e) => toggle(e.target.checked)} />
              <span className="switch-track" aria-hidden="true" />
              <span>
                {x.receive}
                <small>{x.receiveHint}</small>
              </span>
            </label>
            {state.conversations.length === 0 ? (
              <p className="hint">{x.empty}</p>
            ) : (
              <ul className="hub-mine">
                {state.conversations.map((c) => (
                  <li key={c.id}>
                    <strong dir="ltr">{c.ref}</strong> <span className="badge">{x.statuses[c.status]}</span>{' '}
                    {c.urgent && <span className="badge badge-review">{x.urgent}</span>} {c.minor && <span className="badge badge-review">{x.minor}</span>}{' '}
                    {c.status === 'open' && c.lastFrom === 'her' && <span className="badge badge-verified">{x.awaiting}</span>}
                    <p className="hint">
                      {x.lastAt(when(c.lastAt))}
                      {c.unread > 0 && ` · ${x.unread(c.unread)}`} · {details(c)}
                    </p>
                    <button type="button" className="link-button" onClick={() => openOne(c.id)}>
                      {x.open}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {current && (
          <>
            <div className="actions">
              <button type="button" className="link-button" onClick={back}>
                {x.back}
              </button>
              <button type="button" className="link-button" onClick={() => openOne(current.id)} disabled={busy}>
                {x.refresh}
              </button>
            </div>
            <p>
              <strong dir="ltr">{current.ref}</strong> <span className="badge">{x.statuses[current.status]}</span>
            </p>
            <p className="hint">{details(current)}</p>
            {current.urgent && <p className="caution caution-strong">{x.urgentNote}</p>}
            {current.minor && <p className="caution caution-strong">{x.minorNote}</p>}
            {current.status === 'closed' && <p className="caution">{x.closedNote}</p>}
            <div className="chat-log human-log" role="log" aria-label={current.ref} tabIndex={0}>
              {current.messages.map((msg, i) => (
                <div key={i} className={`bubble ${msg.from === 'pro' ? 'bubble-me' : 'bubble-bot'}`} dir="auto">
                  <span className="speaker-label">{msg.from === 'pro' ? x.you : x.her}</span>
                  {msg.text.split('\n').map((line, j) => (
                    <p key={j} dir="auto">{line}</p>
                  ))}
                  <p className="bubble-time">
                    <time dateTime={msg.at}>{when(msg.at)}</time>
                  </p>
                </div>
              ))}
            </div>
            {current.status === 'open' && (
              <>
                <form
                  className="chat-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (draft.trim()) act({ action: 'reply', text: draft })
                  }}
                >
                  <label className="visually-hidden" htmlFor="pro-reply">
                    {x.reply}
                  </label>
                  <textarea
                    id="pro-reply"
                    className="input"
                    rows={4}
                    dir="auto"
                    maxLength={MESSAGE_LIMITS.text}
                    placeholder={x.reply}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button type="submit" className="button button-primary" disabled={busy || !draft.trim()}>
                    {x.send}
                  </button>
                </form>
                <p className="hint">{x.remaining(MESSAGE_LIMITS.text - draft.length)}</p>
              </>
            )}
            <div className="actions">
              <button type="button" className="button" onClick={() => act({ action: current.status === 'open' ? 'close' : 'reopen' })} disabled={busy}>
                {current.status === 'open' ? x.close : x.reopen}
              </button>
            </div>
          </>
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
