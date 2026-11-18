import { useEffect, useRef, useState } from 'react'
import { hotlines } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'
import { createVault, destroyVault, hasVault, isSupported, openVault, saveVault } from '../lib/vault.js'

const STORE = 'jl.planvault'
const PASS_MIN = 8
const MAX_ITEMS = 5
const MAX_TEXT = 300
const IDLE_MS = 5 * 60 * 1000
const BY_HEART = ['police', 'gendarmerie', 'mobile', 'kolna']

const emptyPlan = () => ({ people: [], codeWord: '', places: [], emergency: { first: '', go: '', leave: '', take: '', children: '' }, notes: '' })

/** Keeps only the expected fields, so an old or damaged saved plan cannot break the page. */
function normalize(raw) {
  const base = emptyPlan()
  if (!raw || typeof raw !== 'object') return base
  const str = (v) => (typeof v === 'string' ? v.slice(0, MAX_TEXT) : '')
  return {
    people: (Array.isArray(raw.people) ? raw.people : []).slice(0, MAX_ITEMS).map((p) => ({ alias: str(p?.alias), how: str(p?.how), knows: Boolean(p?.knows) })),
    codeWord: str(raw.codeWord),
    places: (Array.isArray(raw.places) ? raw.places : []).slice(0, MAX_ITEMS).map((p) => ({ name: str(p?.name), note: str(p?.note) })),
    emergency: Object.fromEntries(Object.keys(base.emergency).map((k) => [k, str(raw.emergency?.[k])])),
    notes: str(raw.notes),
  }
}

function ArmedButton({ label, confirmLabel, onConfirm, className = 'link-button' }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return undefined
    const timer = setTimeout(() => setArmed(false), 5000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button type="button" className={`${className}${armed ? ' is-armed-button' : ''}`} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirmLabel : label}
    </button>
  )
}

function PassForm({ mode, onSubmit, onCancel }) {
  const { t } = useI18n()
  const p = t.plan.personal
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (mode === 'create') {
      if (pass.length < PASS_MIN) return setError(p.tooShort(PASS_MIN))
      if (pass !== confirm) return setError(p.mismatch)
    }
    setBusy(true)
    setError('')
    try {
      await onSubmit(pass)
    } catch {
      setError(mode === 'create' ? p.saveError : p.wrong)
      setBusy(false)
    }
  }

  return (
    <form className="vault-form" onSubmit={submit} noValidate>
      <h3 className="plan-sub">{mode === 'create' ? p.createTitle : p.unlockTitle}</h3>
      <p className="hint">{mode === 'create' ? p.createBody : p.unlockBody}</p>
      <label className="field">
        <span>{p.pass}</span>
        <input className="input" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} />
      </label>
      {mode === 'create' && (
        <label className="field">
          <span>{p.passConfirm}</span>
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
          {busy ? p.working : mode === 'create' ? p.save : p.unlock}
        </button>
        {onCancel && (
          <button type="button" className="link-button" onClick={onCancel}>
            {p.cancel}
          </button>
        )}
      </div>
    </form>
  )
}

function TextField({ label, value, onChange, hint, multiline = false }) {
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <label className="field">
      <span>{label}</span>
      <Tag className="input" dir="auto" rows={multiline ? 2 : undefined} maxLength={MAX_TEXT} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

/**
 * The user's own safety plan. Lives in memory by default; saved on this device only
 * if she chooses, and then only encrypted with her passphrase (same scheme as the journal).
 */
export default function PersonalPlan() {
  const { t } = useI18n()
  const p = t.plan.personal
  const [plan, setPlan] = useState(emptyPlan)
  const [mode, setMode] = useState(() => (hasVault(STORE) ? 'locked' : 'memory'))
  const [form, setForm] = useState(null)
  const [status, setStatus] = useState('')
  const vault = useRef(null)
  const supported = isSupported()

  const lock = () => {
    vault.current = null
    setPlan(emptyPlan())
    setMode('locked')
    setStatus(p.locked)
  }

  // Encrypted copy follows every change, a moment after typing stops.
  useEffect(() => {
    if (mode !== 'unlocked' || !vault.current) return undefined
    const timer = setTimeout(() => {
      saveVault(vault.current, plan)
        .then(() => setStatus(p.saved))
        .catch(() => setStatus(p.saveError))
    }, 600)
    return () => clearTimeout(timer)
  }, [plan, mode, p.saved, p.saveError])

  // Like the journal: the saved plan locks itself after a few idle minutes.
  useEffect(() => {
    if (mode !== 'unlocked') return undefined
    const timer = setTimeout(() => {
      vault.current = null
      setPlan(emptyPlan())
      setMode('locked')
      setStatus(p.locked)
    }, IDLE_MS)
    return () => clearTimeout(timer)
  }, [plan, mode, p.locked])

  const update = (fn) => setPlan((prev) => fn(structuredClone(prev)))
  const setField = (path) => (value) =>
    update((next) => {
      const keys = path.split('.')
      let target = next
      keys.slice(0, -1).forEach((k) => (target = target[k]))
      target[keys.at(-1)] = value
      return next
    })

  const create = async (pass) => {
    vault.current = await createVault(pass, STORE, plan)
    setMode('unlocked')
    setForm(null)
    setStatus(p.saved)
  }

  const unlock = async (pass) => {
    const { vault: v, entries } = await openVault(pass, STORE)
    vault.current = v
    setPlan(normalize(entries))
    setMode('unlocked')
    setForm(null)
    setStatus('')
  }

  const forget = () => {
    destroyVault(STORE)
    vault.current = null
    setMode('memory')
    setStatus(p.deleted)
  }

  const clearAll = () => {
    setPlan(emptyPlan())
    setStatus(p.cleared)
  }

  const byHeart = hotlines.filter((h) => BY_HEART.includes(h.id))

  return (
    <section className="personal-plan" aria-labelledby="personal-plan-title">
      <div className="personal-plan-head">
        <h2 className="section-label" id="personal-plan-title">
          {p.title}
        </h2>
        <p className="prose">{p.lede}</p>
      </div>

      <div className="personal-plan-storage caution">
        <p>
          <strong>{mode === 'unlocked' ? p.modeSaved : mode === 'locked' ? p.modeLocked : p.modeMemory}</strong>
        </p>
        <p className="hint">{mode === 'memory' ? p.memoryNote : p.encryptNote}</p>
        {mode === 'locked' && !form && (
          <div className="actions">
            <button type="button" className="button button-primary" onClick={() => setForm('unlock')}>
              {p.open}
            </button>
            <ArmedButton label={p.forget} confirmLabel={p.confirmForget} onConfirm={forget} />
          </div>
        )}
        {mode === 'memory' && !form && supported && (
          <div className="actions">
            <button type="button" className="button" onClick={() => setForm('create')}>
              {p.saveCta}
            </button>
          </div>
        )}
        {mode === 'memory' && !supported && <p className="hint">{p.unsupported}</p>}
        {mode === 'unlocked' && (
          <div className="actions">
            <button type="button" className="button" onClick={lock}>
              {p.lock}
            </button>
            <ArmedButton label={p.forget} confirmLabel={p.confirmForget} onConfirm={forget} />
          </div>
        )}
        {form && <PassForm mode={form} onSubmit={form === 'create' ? create : unlock} onCancel={() => setForm(null)} />}
        <p className="hint" role="status">
          {status}
        </p>
        <p className="hint">
          {p.traces} <a href={href('traces')}>{p.tracesLink}</a>
        </p>
      </div>

      {mode !== 'locked' && (
        <div className="personal-plan-body">
          <nav className="plan-steps" aria-label={p.title}>
            <ol>
              {[
                ['people', p.peopleTitle, plan.people.some((x) => x.alias || x.how) || Boolean(plan.codeWord)],
                ['places', p.placesTitle, plan.places.some((x) => x.name)],
                ['emergency', p.emergencyTitle, Object.values(plan.emergency).some(Boolean)],
                ['notes', p.notesTitle, Boolean(plan.notes)],
              ].map(([id, label, started], i) => (
                <li key={id}>
                  <a href={`#plan-${id}`} onClick={(e) => (e.preventDefault(), document.getElementById(`plan-${id}`)?.scrollIntoView({ block: 'start' }))}>
                    <span className={`plan-step-n${started ? ' is-started' : ''}`} dir="ltr" aria-hidden="true">
                      {started ? '✓' : i + 1}
                    </span>
                    <span>{label}</span>
                    {started && <span className="visually-hidden">{p.stepStarted}</span>}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <fieldset className="plan-group" id="plan-people">
            <legend>{p.peopleTitle}</legend>
            <p className="hint">{p.peopleHint}</p>
            {plan.people.map((person, i) => (
              <div key={i} className="plan-item">
                <TextField label={p.alias} value={person.alias} onChange={setField(`people.${i}.alias`)} hint={p.aliasHint} />
                <TextField label={p.how} value={person.how} onChange={setField(`people.${i}.how`)} />
                <label className="check">
                  <input type="checkbox" checked={person.knows} onChange={(e) => setField(`people.${i}.knows`)(e.target.checked)} />
                  <span className="check-box" aria-hidden="true" />
                  <span>{p.knows}</span>
                </label>
                <button type="button" className="link-button" onClick={() => update((next) => (next.people.splice(i, 1), next))}>
                  {p.remove}
                </button>
              </div>
            ))}
            {plan.people.length < MAX_ITEMS && (
              <button type="button" className="button" onClick={() => update((next) => (next.people.push({ alias: '', how: '', knows: false }), next))}>
                {p.addPerson}
              </button>
            )}
            <TextField label={p.codeWord} value={plan.codeWord} onChange={setField('codeWord')} hint={p.codeWordHint} />
            <a className="link-button" href={href('contacts')}>
              {p.toContacts} <span className="arrow" aria-hidden="true">→</span>
            </a>
          </fieldset>

          <fieldset className="plan-group" id="plan-places">
            <legend>{p.placesTitle}</legend>
            <p className="hint">{p.placesHint}</p>
            {plan.places.map((place, i) => (
              <div key={i} className="plan-item">
                <TextField label={p.place} value={place.name} onChange={setField(`places.${i}.name`)} />
                <TextField label={p.placeNote} value={place.note} onChange={setField(`places.${i}.note`)} />
                <button type="button" className="link-button" onClick={() => update((next) => (next.places.splice(i, 1), next))}>
                  {p.remove}
                </button>
              </div>
            ))}
            {plan.places.length < MAX_ITEMS && (
              <button type="button" className="button" onClick={() => update((next) => (next.places.push({ name: '', note: '' }), next))}>
                {p.addPlace}
              </button>
            )}
            <a className="link-button" href={href('aide')}>
              {p.toHelp} <span className="arrow" aria-hidden="true">→</span>
            </a>
          </fieldset>

          <fieldset className="plan-group plan-group-wide" id="plan-emergency">
            <legend>{p.emergencyTitle}</legend>
            <p className="hint">{p.emergencyHint}</p>
            <div className="plan-byheart">
              <p className="plan-sub">{p.byHeart}</p>
              <ul className="plan-numbers">
                {byHeart.map((h) => (
                  <li key={h.id}>
                    <a href={`tel:${h.number}`} dir="ltr">
                      {h.number}
                    </a>{' '}
                    <span>{t.hotlines[h.id].name}</span>
                  </li>
                ))}
              </ul>
            </div>
            {Object.keys(plan.emergency).map((key) => (
              <TextField key={key} label={p.emergency[key]} value={plan.emergency[key]} onChange={setField(`emergency.${key}`)} multiline />
            ))}
          </fieldset>

          <fieldset className="plan-group plan-group-wide" id="plan-notes">
            <legend>{p.notesTitle}</legend>
            <TextField label={p.notes} value={plan.notes} onChange={setField('notes')} multiline />
          </fieldset>

          <div className="actions">
            <ArmedButton label={p.clear} confirmLabel={p.confirmClear} onConfirm={clearAll} />
          </div>
        </div>
      )}
    </section>
  )
}
