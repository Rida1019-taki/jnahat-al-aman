import { useEffect, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { isPhone, smsHref, whatsappHref } from '../lib/phone.js'
import { href } from '../lib/router.js'
import { useLocalState } from '../lib/useLocalState.js'

const STORAGE_KEY = 'jl.contacts'
const LEGACY_KEY = 'jl.sos'
const TEMPLATES = ['call', 'come', 'police', 'custom']
const newId = () => crypto.randomUUID?.() ?? String(Date.now() + Math.random())

const empty = () => ({ contacts: [], template: 'call', custom: '', codeWord: '' })

/** Two-step button so nothing is deleted by a stray tap. */
function Confirm({ label, confirm, onConfirm }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button type="button" className={`link-button${armed ? ' is-armed' : ''}`} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirm : label}
    </button>
  )
}

function ContactForm({ initial, onSave, onCancel }) {
  const { t } = useI18n()
  const c = t.contacts
  const [alias, setAlias] = useState(initial?.alias ?? '')
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [error, setError] = useState('')

  const submit = (event) => {
    event.preventDefault()
    if (!alias.trim()) return setError(c.needAlias)
    if (!isPhone(phone)) return setError(c.needPhone)
    onSave({ alias: alias.trim().slice(0, 40), phone: phone.trim().slice(0, 25) })
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      <div className="field-row">
        <label className="field">
          <span>{c.alias}</span>
          <small>{c.aliasHint}</small>
          <input className="input" type="text" autoComplete="off" maxLength={40} value={alias} onChange={(e) => setAlias(e.target.value)} />
        </label>
        <label className="field">
          <span>{c.phone}</span>
          <small>{c.phoneHint}</small>
          <input className="input" type="tel" inputMode="tel" autoComplete="off" dir="ltr" maxLength={25} placeholder="06 00 00 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
      </div>
      {error && (
        <p className="form-message" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="button button-primary">
          {initial ? c.saveEdit : c.add}
        </button>
        {onCancel && (
          <button type="button" className="link-button" onClick={onCancel}>
            {c.cancel}
          </button>
        )}
      </div>
    </form>
  )
}

export default function Contacts() {
  const { t } = useI18n()
  const c = t.contacts
  const [data, setData, remember, setRemember] = useLocalState(STORAGE_KEY, empty)
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [target, setTarget] = useState(null)
  const [place, setPlace] = useState({ status: 'off', link: '' })
  const [copied, setCopied] = useState(false)

  // One-time import of the single SOS contact saved by earlier versions.
  useEffect(() => {
    try {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY))
      if (legacy?.phone) {
        setData((d) => ({ ...d, codeWord: d.codeWord || legacy.codeWord || '', contacts: [...d.contacts, { id: newId(), alias: c.legacyAlias, phone: legacy.phone }] }))
        setRemember(true)
      }
      localStorage.removeItem(LEGACY_KEY)
    } catch {
      // Nothing to import.
    }
  }, [setData, setRemember, c.legacyAlias])

  const contacts = data.contacts
  const selected = contacts.find((x) => x.id === target) ?? contacts[0] ?? null
  const update = (patch) => setData((d) => ({ ...d, ...patch }))

  const addContact = (contact) => {
    const id = newId()
    update({ contacts: [...contacts, { id, ...contact }] })
    setTarget(id)
    setAdding(false)
  }

  const locate = () => {
    if (!navigator.geolocation) return setPlace({ status: 'denied', link: '' })
    setPlace({ status: 'locating', link: '' })
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setPlace({ status: 'ready', link: `https://maps.google.com/?q=${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}` }),
      () => setPlace({ status: 'denied', link: '' }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  }

  const base = data.template === 'custom' ? data.custom.trim() : c.templates[data.template]
  const code = data.codeWord.trim()
  const message = [code && !/[.!?؟…]$/.test(code) ? `${code}.` : code, base, place.status === 'ready' ? `${c.placePrefix} ${place.link}` : '']
    .filter(Boolean)
    .join(' ')
  const ready = Boolean(selected && message)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="page">
      <PageHead route="contacts" eyebrow={c.eyebrow} title={c.title} lede={c.lede} />

      <section className="split">
        <div>
          <h2 className="section-label">{c.listTitle}</h2>
          <p className="hint">{c.listHint}</p>
        </div>
        <div className="prose-stack prose-full">
          {contacts.length === 0 && !adding && <p className="empty">{c.empty}</p>}
          {contacts.length > 0 && (
            <ul className="contact-list">
              {contacts.map((x) =>
                editing === x.id ? (
                  <li key={x.id}>
                    <ContactForm
                      initial={x}
                      onSave={(patch) => {
                        update({ contacts: contacts.map((y) => (y.id === x.id ? { ...y, ...patch } : y)) })
                        setEditing(null)
                      }}
                      onCancel={() => setEditing(null)}
                    />
                  </li>
                ) : (
                  <li key={x.id} className="contact">
                    <span className="contact-alias">{x.alias}</span>
                    <a className="contact-phone" href={`tel:${x.phone}`} dir="ltr">
                      {x.phone}
                    </a>
                    <span className="contact-actions">
                      <button type="button" className="link-button" onClick={() => setEditing(x.id)}>
                        {c.edit}
                      </button>
                      <Confirm
                        label={c.remove}
                        confirm={c.removeConfirm}
                        onConfirm={() => update({ contacts: contacts.filter((y) => y.id !== x.id) })}
                      />
                    </span>
                  </li>
                ),
              )}
            </ul>
          )}
          {adding ? (
            <ContactForm onSave={addContact} onCancel={() => setAdding(false)} />
          ) : (
            contacts.length < 5 && (
              <button type="button" className="button" onClick={() => setAdding(true)}>
                {c.addOpen}
              </button>
            )
          )}
          <label className="switch">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span className="switch-track" aria-hidden="true" />
            <span>
              {c.remember}
              <small>{remember ? c.rememberOn : c.rememberOff}</small>
            </span>
          </label>
        </div>
      </section>

      <section className="split">
        <div>
          <h2 className="section-label">{c.messageTitle}</h2>
          <p className="hint">{c.messageHint}</p>
        </div>
        <div className="sos">
          <div className="sos-form">
            <fieldset className="field">
              <legend>{c.templateLabel}</legend>
              <div className="chips">
                {TEMPLATES.map((id) => (
                  <label key={id} className="chip chip-check">
                    <input type="radio" name="sos-template" checked={data.template === id} onChange={() => update({ template: id })} />
                    <span>{c.templateNames[id]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {data.template === 'custom' && (
              <label className="field">
                <span>{c.customLabel}</span>
                <textarea className="input" rows={3} maxLength={300} value={data.custom} onChange={(e) => update({ custom: e.target.value })} />
              </label>
            )}
            <label className="field">
              <span>{c.codeWord}</span>
              <small>{c.codeWordHint}</small>
              <input className="input" type="text" autoComplete="off" maxLength={60} value={data.codeWord} onChange={(e) => update({ codeWord: e.target.value })} />
            </label>

            {contacts.length > 1 && (
              <fieldset className="field">
                <legend>{c.sendTo}</legend>
                <div className="chips">
                  {contacts.map((x) => (
                    <label key={x.id} className="chip chip-check">
                      <input type="radio" name="sos-target" checked={selected?.id === x.id} onChange={() => setTarget(x.id)} />
                      <span>{x.alias}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="field">
              <span>{c.placeTitle}</span>
              {place.status === 'off' && (
                <button type="button" className="button" onClick={() => setPlace({ status: 'confirm', link: '' })}>
                  {c.placeAdd}
                </button>
              )}
              {place.status === 'confirm' && (
                <div className="caution caution-strong" role="alertdialog" aria-labelledby="place-confirm">
                  <p id="place-confirm">{c.placeConfirm}</p>
                  <div className="actions">
                    <button type="button" className="button button-primary" onClick={locate}>
                      {c.placeYes}
                    </button>
                    <button type="button" className="link-button" onClick={() => setPlace({ status: 'off', link: '' })}>
                      {c.cancel}
                    </button>
                  </div>
                </div>
              )}
              {(place.status === 'locating' || place.status === 'denied' || place.status === 'ready') && (
                <p className="hint" role="status">
                  {{ locating: c.placeLocating, denied: c.placeDenied, ready: c.placeReady }[place.status]}{' '}
                  {place.status !== 'locating' && (
                    <button type="button" className="link-button" onClick={() => setPlace({ status: 'off', link: '' })}>
                      {c.placeRemove}
                    </button>
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="sos-preview">
            <p className="section-label">{c.preview}</p>
            {message ? (
              <p className="sos-bubble" dir="auto">
                {message}
              </p>
            ) : (
              <p className="hint">{c.needMessage}</p>
            )}
            {selected && (
              <p className="hint">
                {c.to} <strong>{selected.alias}</strong>
              </p>
            )}
            <div className="actions">
              <a className={`button button-primary${ready ? '' : ' is-disabled'}`} href={ready ? smsHref(selected.phone, message) : undefined} aria-disabled={!ready}>
                {c.sendSms}
              </a>
              <a
                className={`button${ready ? '' : ' is-disabled'}`}
                href={ready ? whatsappHref(selected.phone, message) : undefined}
                aria-disabled={!ready}
                target="_blank"
                rel="noopener noreferrer"
              >
                {c.sendWhatsapp}
              </a>
              <button type="button" className="link-button" onClick={copy} disabled={!message}>
                {copied ? c.copied : c.copy}
              </button>
            </div>
            {!selected && <p className="hint">{c.needContact}</p>}
          </div>
        </div>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{c.limitsTitle}</h2>
        <div className="prose-stack">
          <ul className="dash-list">
            {c.limits.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <a className="link-button" href={href('alerter')}>
            {c.toAlert} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </div>
  )
}
