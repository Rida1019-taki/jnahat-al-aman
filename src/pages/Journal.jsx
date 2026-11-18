import { useEffect, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { dateLocale } from '../lib/locale.js'
import { createVault, destroyVault, hasVault, isSupported, openVault, saveVault } from '../lib/vault.js'

const KINDS = ['phys', 'psy', 'sex', 'eco', 'digital']
const DETAILS = ['place', 'witnesses', 'care', 'evidence']
const PASS_MIN = 6
const IDLE_MS = 5 * 60 * 1000

function today() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const blankEntry = () => ({ date: today(), time: '', kinds: [], what: '', place: '', witnesses: '', care: '', evidence: '' })

/** Two-click confirmation, so nothing is destroyed by a stray tap. */
function ConfirmButton({ label, confirmLabel, onConfirm, className = 'link-button' }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button type="button" className={`${className}${armed ? ' is-armed' : ''}`} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirmLabel : label}
    </button>
  )
}

function PassForm({ mode, onDone, onForget }) {
  const { t } = useI18n()
  const j = t.journal
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (mode === 'create') {
      if (pass.length < PASS_MIN) return setError(j.tooShort(PASS_MIN))
      if (pass !== confirm) return setError(j.mismatch)
    }
    setBusy(true)
    setError('')
    try {
      if (mode === 'create') onDone(await createVault(pass), [])
      else {
        const { vault, entries } = await openVault(pass)
        onDone(vault, entries)
      }
    } catch {
      setError(j.wrong)
      setBusy(false)
    }
  }

  return (
    <form className="vault-form" onSubmit={submit} noValidate>
      <h2 className="section-label">{mode === 'create' ? j.createTitle : j.unlockTitle}</h2>
      {mode === 'create' && <p className="prose">{j.createBody}</p>}
      <label className="field">
        <span>{j.pass}</span>
        <input className="input" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
      </label>
      {mode === 'create' && (
        <label className="field">
          <span>{j.passConfirm}</span>
          <input className="input" type="password" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
      )}
      {error && (
        <p className="form-message" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={busy || !pass}>
          {busy ? j.working : mode === 'create' ? j.create : j.unlock}
        </button>
        {mode === 'unlock' && <ConfirmButton label={j.forgot} confirmLabel={j.confirmDestroy} onConfirm={onForget} />}
      </div>
    </form>
  )
}

function EntryForm({ onSave }) {
  const { t } = useI18n()
  const j = t.journal
  const [draft, setDraft] = useState(blankEntry)
  const [status, setStatus] = useState('idle')
  const set = (key) => (e) => {
    setDraft((d) => ({ ...d, [key]: e.target.value }))
    setStatus('idle')
  }
  const toggleKind = (kind) => setDraft((d) => ({ ...d, kinds: d.kinds.includes(kind) ? d.kinds.filter((k) => k !== kind) : [...d.kinds, kind] }))

  const submit = async (event) => {
    event.preventDefault()
    if (!draft.what.trim()) return setStatus('empty')
    setStatus('saving')
    try {
      await onSave({ ...draft, what: draft.what.trim() })
      setDraft(blankEntry())
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="entry-form no-print" onSubmit={submit} noValidate>
      <h2 className="section-label">{j.newTitle}</h2>
      <div className="field-row">
        <label className="field">
          <span>{j.fields.date}</span>
          <input className="input" type="date" required max={today()} value={draft.date} onChange={set('date')} />
        </label>
        <label className="field">
          <span>{j.fields.time}</span>
          <input className="input" type="time" value={draft.time} onChange={set('time')} />
        </label>
      </div>
      <fieldset className="field">
        <legend>{j.fields.kinds}</legend>
        <div className="chips">
          {KINDS.map((kind) => (
            <label key={kind} className="chip chip-check">
              <input type="checkbox" checked={draft.kinds.includes(kind)} onChange={() => toggleKind(kind)} />
              <span>{j.kinds[kind]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>{j.fields.what}</span>
        <small>{j.fields.whatHint}</small>
        <textarea className="input" rows={5} maxLength={4000} value={draft.what} onChange={set('what')} />
      </label>
      <details className="more">
        <summary>{j.more}</summary>
        {DETAILS.map((key) => (
          <label key={key} className="field">
            <span>{j.fields[key]}</span>
            <input className="input" type="text" maxLength={500} value={draft[key]} onChange={set(key)} />
          </label>
        ))}
      </details>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={status === 'saving'}>
          {status === 'saving' ? j.working : j.save}
        </button>
        {status !== 'idle' && status !== 'saving' && (
          <p className={`hint${status === 'saved' ? ' is-ok' : ''}`} role="status">
            {{ saved: j.saved, empty: j.emptyWhat, error: j.saveError }[status]}
          </p>
        )}
      </div>
    </form>
  )
}

function EntryBody({ entry }) {
  const { t } = useI18n()
  const j = t.journal
  return (
    <>
      {entry.kinds.length > 0 && (
        <p className="entry-kinds">
          {entry.kinds.map((k) => (
            <span key={k} className="tag">
              {j.kinds[k]}
            </span>
          ))}
        </p>
      )}
      <p className="entry-what">{entry.what}</p>
      {DETAILS.some((k) => entry[k]) && (
        <dl className="entry-details">
          {DETAILS.filter((k) => entry[k]).map((k) => (
            <div key={k}>
              <dt>{j.fields[k]}</dt>
              <dd>{entry[k]}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

export default function Journal() {
  const { t, lang } = useI18n()
  const j = t.journal
  const [mode, setMode] = useState(() => (!isSupported() ? 'unsupported' : hasVault() ? 'unlock' : 'create'))
  const [vault, setVault] = useState(null)
  const [entries, setEntries] = useState([])

  const lock = () => {
    setVault(null)
    setEntries([])
    setMode('unlock')
  }

  // Lock automatically after a few idle minutes, in case the phone is left open.
  useEffect(() => {
    if (mode !== 'open') return
    let timer = setTimeout(lock, IDLE_MS)
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(lock, IDLE_MS)
    }
    const events = ['pointerdown', 'keydown', 'scroll']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [mode])

  const opened = (v, list) => {
    setVault(v)
    setEntries(list)
    setMode('open')
  }

  const persist = async (next) => {
    await saveVault(vault, next)
    setEntries(next)
  }

  const destroy = () => {
    destroyVault()
    setVault(null)
    setEntries([])
    setMode('create')
  }

  const formatDate = (iso) => new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'long' }).format(new Date(`${iso}T00:00`))
  const stamp = (e) => `${e.date}T${e.time || '00:00'}`
  const newestFirst = [...entries].sort((a, b) => stamp(b).localeCompare(stamp(a)))
  const chronological = [...newestFirst].reverse()

  return (
    <div className="page">
      <PageHead route="journal" eyebrow={j.eyebrow} title={j.title} lede={j.lede} photo="door" />

      {mode === 'unsupported' && <p className="form-message">{j.unsupported}</p>}

      {(mode === 'create' || mode === 'unlock') && (
        <div className="vault-layout">
          <PassForm key={mode} mode={mode} onDone={opened} onForget={destroy} />
          <aside className="caution">
            <h2 className="section-label">{j.warningsTitle}</h2>
            <ul className="dash-list">
              {j.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {mode === 'open' && (
        <>
          <div className="plan-bar no-print">
            <p className="plan-count">
              <span className="plan-count-number" dir="ltr">
                {entries.length}
              </span>
              {j.count(entries.length)}
            </p>
            <button type="button" className="button" onClick={lock}>
              {j.lock}
            </button>
            <button type="button" className="button" onClick={() => window.print()} disabled={entries.length === 0}>
              {j.print}
            </button>
            <ConfirmButton label={j.destroy} confirmLabel={j.confirmDestroy} onConfirm={destroy} />
          </div>
          <p className="hint no-print">{j.autoLock}</p>

          <div className="journal-layout no-print">
            <EntryForm onSave={(entry) => persist([...entries, { id: crypto.randomUUID(), ...entry }])} />

            <section className="entries" aria-label={j.listTitle}>
              <h2 className="section-label">{j.listTitle}</h2>
              {entries.length === 0 && <p className="empty">{j.empty}</p>}
              <ol>
                {newestFirst.map((entry) => (
                  <li key={entry.id} className="entry">
                    <header className="entry-head">
                      <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                      {entry.time && <span dir="ltr">{entry.time}</span>}
                      <ConfirmButton label={j.remove} confirmLabel={j.removeConfirm} onConfirm={() => persist(entries.filter((e) => e.id !== entry.id))} />
                    </header>
                    <EntryBody entry={entry} />
                  </li>
                ))}
              </ol>
              <aside className="tips">
                <h3>{j.tipsTitle}</h3>
                <ul className="dash-list dash-list-small">
                  {j.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </aside>
            </section>
          </div>

          <section className="print-only">
            <h1>{j.printTitle}</h1>
            <p>{j.printNote}</p>
            <ol>
              {chronological.map((entry) => (
                <li key={entry.id} className="entry">
                  <h2>
                    {formatDate(entry.date)} {entry.time && <span dir="ltr">{entry.time}</span>}
                  </h2>
                  <EntryBody entry={entry} />
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  )
}
