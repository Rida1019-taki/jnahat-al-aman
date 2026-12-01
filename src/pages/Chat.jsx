import { useEffect, useRef, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { answerIntent, intentById, respond } from '../lib/chat/engine.js'
import { pick } from '../lib/locale.js'
import { redact } from '../lib/redact.js'
import { href } from '../lib/router.js'
import { navKey } from '../lib/sections.js'

const KNOWN_LINES = ['8350', '2511', '177', '141', '112', '19', '15']
let nextId = 1

/** Numbers the AI mentions become call buttons, but only verified national lines. */
const linesIn = (text) => KNOWN_LINES.filter((n) => new RegExp(`(^|[^\\d])${n}([^\\d]|$)`).test(text))

function BotMessage({ msg, onQuick }) {
  const { t, lang: uiLang } = useI18n()
  const c = t.chat
  const lang = msg.res?.lang ?? msg.lang
  // AI answers carry the verified items retrieved on the server (organisations, experts, sources).
  const refs = msg.refs
  const r = msg.res ?? (refs ? { lang, orgs: refs.orgs.filter((o) => o.city).map((o) => ({ ...o, name: pick(o.name, lang) })), links: refs.links } : null)
  const calls = msg.res ? msg.res.calls : linesIn(msg.text)

  return (
    <div className={`bubble bubble-bot${r?.urgent ? ' is-urgent' : ''}`} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <span className="speaker-label" data-source={msg.source} lang={uiLang} dir={uiLang === 'ar' ? 'rtl' : 'ltr'}>
        {msg.source === 'ai' ? c.aiLabel : msg.source === 'notice' ? c.noticeLabel : c.botLabel}
      </span>
      {msg.text.split('\n').map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {r?.orgs?.length > 0 && (
        <ul className="bubble-orgs">
          {r.orgs.map((o) => (
            <li key={o.id}>
              <strong>{o.name}</strong>
              {o.phone && (
                <a href={`tel:${o.phone}`} dir="ltr">
                  {o.phone}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {r?.outro && <p className="bubble-note">{r.outro}</p>}
      {calls.length > 0 && (
        <div className="bubble-calls">
          {calls.map((n) => (
            <a key={n} className="call-chip" href={`tel:${n}`} aria-label={`${c.call} ${n}`}>
              <span aria-hidden="true">☎</span> <span dir="ltr">{n}</span>
            </a>
          ))}
        </div>
      )}
      {r?.links?.length > 0 && (
        <div className="bubble-links">
          {r.links.map((route) => (
            <a key={route} href={href(route)}>
              {t.nav[navKey[route]]} <span className="arrow" aria-hidden="true">→</span>
            </a>
          ))}
        </div>
      )}
      {refs?.experts?.length > 0 && (
        <div className="bubble-refs">
          <p className="bubble-note">{c.aiExperts}</p>
          <ul>
            {refs.experts.map((e) => (
              <li key={e.ref}>
                <a href={href(`expert/${e.ref}`)}>{e.displayName}</a> · {t.hub.expertCategories[e.category]}
                {e.demo && <span className="badge badge-secondary">{t.hub.common.demo}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {refs?.sources?.length > 0 && (
        <div className="bubble-refs">
          <p className="bubble-note">{c.aiSources}</p>
          <ul>
            {refs.sources.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {msg.source === 'ai' && <p className="bubble-note">{c.aiTag}</p>}
      {r?.quick?.length > 0 && (
        <div className="chips bubble-quick">
          {r.quick.map((id) => {
            const intent = intentById(id)
            return intent ? (
              <button key={id} type="button" className="chip" onClick={() => onQuick(id, lang)}>
                {intent.title[lang]}
              </button>
            ) : null
          })}
        </div>
      )}
    </div>
  )
}

export default function Chat() {
  const { t, lang } = useI18n()
  const c = t.chat
  const [messages, setMessages] = useState(() => [{ id: nextId++, from: 'bot', ...asMessage(answerIntent('greeting', lang)) }])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [aiAvailable, setAiAvailable] = useState(false)
  const [mode, setMode] = useState('local')
  const [confirmAi, setConfirmAi] = useState(false)
  const logRef = useRef(null)

  useEffect(() => {
    let alive = true
    fetch('/api/chat/status')
      .then((r) => (r.ok ? r.json() : { ai: false }))
      .then((d) => alive && setAiAvailable(Boolean(d.ai)))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, busy])

  const add = (...items) => setMessages((list) => [...list, ...items.map((m) => ({ id: nextId++, ...m }))])

  async function askAi(history) {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history
          .filter((m) => m.source !== 'notice')
          // Numbers, e-mails, links and coordinates never leave the device.
          .map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: redact(m.text) }))
          .slice(-12),
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status })
    return data
  }

  const send = async (text) => {
    const clean = text.trim()
    if (!clean || busy) return
    setDraft('')
    const mine = { from: 'me', text: clean }
    const local = respond(clean, lang)

    if (mode !== 'ai') {
      add(mine, { from: 'bot', ...asMessage(local) })
      return
    }

    // Danger is answered instantly and locally, before waiting for the AI.
    add(mine, ...(local.urgent ? [{ from: 'bot', ...asMessage(local) }] : []))
    setBusy(true)
    try {
      const { reply, refs } = await askAi([...messages, mine])
      add({ from: 'bot', text: reply, lang: local.lang, source: 'ai', refs })
    } catch (err) {
      add({ from: 'bot', text: err.status === 429 ? c.aiRate : c.aiError, lang, source: 'notice' })
      if (!local.urgent) add({ from: 'bot', ...asMessage(local) })
    } finally {
      setBusy(false)
    }
  }

  const quick = (id, replyLang) => {
    const intent = intentById(id)
    if (!intent || busy) return
    add({ from: 'me', text: intent.title[replyLang] }, { from: 'bot', ...asMessage(answerIntent(id, replyLang)) })
  }

  const reset = () => setMessages([{ id: nextId++, from: 'bot', ...asMessage(answerIntent('greeting', lang)) }])

  return (
    <div className="page">
      <PageHead eyebrow={c.eyebrow} title={c.title} lede={c.lede} />

      <div className="chat-layout">
        <section className="chat" aria-label={c.title}>
          <div className="chat-bar">
            <div className="chat-mode" role="group" aria-label={c.modeLabel}>
              <button type="button" aria-pressed={mode === 'local'} onClick={() => setMode('local')}>
                {c.modeLocal}
              </button>
              {aiAvailable && (
                <button type="button" aria-pressed={mode === 'ai'} onClick={() => (mode === 'ai' ? null : setConfirmAi(true))}>
                  {c.modeAi}
                </button>
              )}
            </div>
            <button type="button" className="link-button" onClick={reset}>
              {c.clear}
            </button>
          </div>
          <p className="hint chat-mode-hint">
            {mode === 'ai' ? c.modeAiHint : c.modeLocalHint}{' '}
            {mode === 'ai' && (
              <button type="button" className="link-button" onClick={() => setMode('local')}>
                {c.backToPrivate}
              </button>
            )}
          </p>

          {confirmAi && (
            <div className="caution caution-strong chat-confirm" role="alertdialog" aria-labelledby="ai-warn-title">
              <h2 className="section-label" id="ai-warn-title">
                {c.aiWarnTitle}
              </h2>
              <ul className="dash-list dash-list-small">
                {c.aiWarn.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="actions">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => {
                    setMode('ai')
                    setConfirmAi(false)
                  }}
                >
                  {c.aiEnable}
                </button>
                <button type="button" className="link-button" onClick={() => setConfirmAi(false)}>
                  {c.aiCancel}
                </button>
              </div>
            </div>
          )}

          <div className="chat-log" ref={logRef} role="log" aria-label={c.modeLabel} aria-live="polite" aria-busy={busy} tabIndex={0}>
            {messages.map((m) =>
              m.from === 'me' ? (
                <div key={m.id} className="bubble bubble-me" dir="auto">
                  <span className="speaker-label">{c.meLabel}</span>
                  <p dir="auto">{m.text}</p>
                </div>
              ) : (
                <BotMessage key={m.id} msg={m} onQuick={quick} />
              ),
            )}
            {busy && (
              <div className="bubble bubble-bot bubble-typing" aria-label={c.typing}>
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault()
              send(draft)
            }}
          >
            <label className="visually-hidden" htmlFor="chat-input">
              {c.placeholder}
            </label>
            <textarea
              id="chat-input"
              className="input"
              rows={2}
              maxLength={1000}
              dir="auto"
              autoComplete="off"
              placeholder={c.placeholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send(draft)
                }
              }}
            />
            <button type="submit" className="button button-primary" disabled={busy || !draft.trim()}>
              {c.send}
            </button>
          </form>
        </section>

        <aside className="chat-side">
          <a className="button" href={href('ecrire')}>{t.hub.messages.title}</a>
          <h2 className="section-label">{c.examplesTitle}</h2>
          <ul className="chat-examples">
            {c.examples.map((ex) => (
              <li key={ex}>
                <button type="button" className="link-button" dir="auto" onClick={() => send(ex)}>
                  {ex}
                </button>
              </li>
            ))}
          </ul>
          <ul className="dash-list dash-list-small">
            {c.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}

function asMessage(res) {
  return { text: res.text, lang: res.lang, res, source: 'local' }
}
