import { useCallback, useEffect, useState } from 'react'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { CONTRIBUTION_TYPES, EXPERT_CATEGORIES, LIMITS, RESOURCE_KINDS, STORY_CATEGORIES, youtubeWatchUrl } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import ProInbox from './ProInbox.jsx'

const TOKEN_KEY = 'jl.pro'
const EMPTY_C = { type: 'solution', kind: '', video: '', title: '', summary: '', body: '', steps: '', audience: '', precautions: '', needs: '', urgent: '', whenProfessional: '', references: '', categories: [], storyRefs: '' }

/** Form state (plain text) → API payload. */
const toPayload = (f) => ({
  ...f,
  kind: f.type === 'resource' ? f.kind : undefined,
  video: f.type === 'video' ? f.video.trim() : undefined,
  steps: f.steps
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((text) => ({ title: '', text })),
  references: f.references
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, url] = line.includes('|') ? line.split('|').map((x) => x.trim()) : ['', line]
      return { title, url }
    }),
  storyRefs: f.storyRefs
    .split(/[\s,]+/)
    .map((r) => r.trim().replace(/^.*histoire\//, ''))
    .filter(Boolean),
})

const toForm = (c) => ({
  ...EMPTY_C,
  ...c,
  kind: c.kind ?? '',
  video: c.video ? youtubeWatchUrl(c.video) : '',
  steps: c.steps.map((s) => (s.title ? `${s.title} : ${s.text}` : s.text)).join('\n'),
  references: c.references.map((r) => `${r.title} | ${r.url}`).join('\n'),
  storyRefs: c.storyRefs.join(', '),
})

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {hint && <small>{hint}</small>}
      {children}
    </label>
  )
}

function ProfileFields({ value, onChange }) {
  const { t } = useI18n()
  const p = t.hub.pro
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value })
  return (
    <>
      <Field label={p.displayName}>
        <input className="input" maxLength={80} value={value.displayName} onChange={set('displayName')} />
      </Field>
      <Field label={p.category}>
        <select className="input" value={value.category} onChange={set('category')}>
          <option value="">—</option>
          {EXPERT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t.hub.expertCategories[c]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={p.qualifications}>
        <textarea className="input" rows={2} maxLength={LIMITS.qualifications} value={value.qualifications} onChange={set('qualifications')} />
      </Field>
      <Field label={p.bio}>
        <textarea className="input" rows={3} maxLength={LIMITS.bio} value={value.bio} onChange={set('bio')} />
      </Field>
      <Field label={p.areas}>
        <input className="input" value={value.areas} onChange={set('areas')} />
      </Field>
    </>
  )
}

const profilePayload = (v) => ({ ...v, areas: String(v.areas).split(',').map((a) => a.trim()).filter(Boolean) })

function Auth({ onToken }) {
  const { t } = useI18n()
  const p = t.hub.pro
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', password: '', displayName: '', category: '', qualifications: '', bio: '', areas: '', verification: '' })
  const [message, setMessage] = useState(null)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setMessage(null)
    try {
      if (mode === 'register') {
        await api.register({ ...profilePayload(form) })
        setMessage({ ok: true, text: p.registered })
        setMode('login')
        setForm((f) => ({ ...f, password: '' }))
      } else {
        const { token, role } = await api.login({ username: form.username, password: form.password })
        if (role !== 'expert') {
          await api.logout(token).catch(() => {})
          return setMessage({ ok: false, text: p.errors.invalid_credentials })
        }
        onToken(token)
      }
    } catch (err) {
      setMessage({ ok: false, text: err.status === 429 ? t.hub.common.rate : (p.errors[err.code] ?? t.hub.common.error) })
    }
  }

  return (
    <form className="split" onSubmit={submit} noValidate>
      <h2 className="section-label">{mode === 'login' ? p.login : p.register}</h2>
      <div className="hub-form">
        <Field label={p.username} hint={mode === 'register' ? p.usernameHint : undefined}>
          <input className="input" autoComplete="username" dir="ltr" value={form.username} onChange={set('username')} />
        </Field>
        <Field label={p.password} hint={mode === 'register' ? p.passwordHint : undefined}>
          <input className="input" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} dir="ltr" value={form.password} onChange={set('password')} />
        </Field>
        {mode === 'register' && (
          <>
            <ProfileFields value={form} onChange={setForm} />
            <Field label={p.verification} hint={p.verificationHint}>
              <textarea className="input" rows={3} maxLength={LIMITS.verification} value={form.verification} onChange={set('verification')} />
            </Field>
          </>
        )}
        <div className="actions">
          <button type="submit" className="button button-primary">
            {mode === 'login' ? p.login : p.register}
          </button>
          <button type="button" className="link-button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? p.register : p.login}
          </button>
        </div>
        {message && (
          <p className={`form-message${message.ok ? ' is-ok' : ''}`} role="status">
            {message.text}
          </p>
        )}
      </div>
    </form>
  )
}

function ContributionForm({ token, editing, onDone }) {
  const { t } = useI18n()
  const h = t.hub
  const p = h.pro
  const [f, setF] = useState(() => (editing ? toForm(editing) : EMPTY_C))
  const [error, setError] = useState('')
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })
  const area = (key, label, rows = 3) => (
    <Field label={label}>
      <textarea className="input" rows={rows} value={f[key]} onChange={set(key)} />
    </Field>
  )

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      if (editing) await api.proUpdate(token, editing.ref, toPayload(f))
      else await api.proCreate(token, toPayload(f))
      onDone(p.submitted)
    } catch (err) {
      setError(err.status === 429 ? h.common.rate : (p.errors[err.code] ?? h.common.error))
    }
  }

  return (
    <form className="hub-form hub-panel" onSubmit={submit} noValidate>
      <h3 className="risk-subtitle">{editing ? p.editing : p.create}</h3>
      <p className="hint">{p.reviewNote}</p>
      <div className="field-row">
        <Field label={p.type}>
          <select className="input" value={f.type} onChange={set('type')}>
            {CONTRIBUTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {h.types[type]}
              </option>
            ))}
          </select>
        </Field>
        {f.type === 'resource' && (
          <Field label={p.kind}>
            <select className="input" value={f.kind} onChange={set('kind')}>
              <option value="">—</option>
              {RESOURCE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {h.resourceKinds[k]}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {f.type === 'video' && (
        <Field label={p.fVideo} hint={p.fVideoHint}>
          <input className="input" type="url" dir="ltr" placeholder="https://www.youtube.com/watch?v=…" value={f.video} onChange={set('video')} />
        </Field>
      )}
      <Field label={p.fTitle}>
        <input className="input" maxLength={LIMITS.cTitle} value={f.title} onChange={set('title')} />
      </Field>
      {area('summary', p.fSummary, 2)}
      {area('body', p.fBody, 6)}
      {area('steps', p.fSteps, 4)}
      {area('urgent', p.fUrgent, 2)}
      {area('audience', p.fAudience, 2)}
      {area('needs', p.fNeeds, 2)}
      {area('precautions', p.fPrecautions, 2)}
      {area('whenProfessional', p.fWhen, 2)}
      <Field label={p.fReferences}>
        <textarea className="input" rows={3} dir="ltr" value={f.references} onChange={set('references')} />
      </Field>
      <fieldset className="field">
        <legend>{p.fCategories}</legend>
        <div className="chips">
          {STORY_CATEGORIES.map((c) => (
            <label key={c} className="chip chip-check">
              <input
                type="checkbox"
                checked={f.categories.includes(c)}
                onChange={(e) => setF({ ...f, categories: e.target.checked ? [...f.categories, c] : f.categories.filter((x) => x !== c) })}
              />
              {h.categories[c]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={p.fStoryRefs}>
        <input className="input" dir="ltr" value={f.storyRefs} onChange={set('storyRefs')} />
      </Field>
      <div className="actions">
        <button type="submit" className="button button-primary">
          {p.submit}
        </button>
        <button type="button" className="link-button" onClick={() => onDone('')}>
          {h.common.cancel}
        </button>
      </div>
      {error && (
        <p className="form-message" role="status">
          {error}
        </p>
      )}
    </form>
  )
}

function Dashboard({ token, onLogout }) {
  const { t } = useI18n()
  const h = t.hub
  const p = h.pro
  const [me, setMe] = useState(null)
  const [mine, setMine] = useState([])
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState(null)

  const load = useCallback(async () => {
    try {
      const [{ account }, { contributions }] = await Promise.all([api.proMe(token), api.proContributions(token)])
      setMe(account)
      setMine(contributions)
      const src = account.draft ?? account.profile
      setProfile({ ...src, areas: src.areas.join(', ') })
    } catch (err) {
      if (err.status === 401 || err.status === 403) onLogout()
      else setMessage({ ok: false, text: h.common.loadError })
    }
  }, [token, onLogout, h])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const saveProfile = async (event) => {
    event.preventDefault()
    try {
      await api.proProfile(token, profilePayload(profile))
      setMessage({ ok: true, text: p.profileSaved })
      load()
    } catch (err) {
      setMessage({ ok: false, text: p.errors[err.code] ?? h.common.error })
    }
  }

  const withdraw = async (ref) => {
    await api.proWithdraw(token, ref).catch(() => {})
    load()
  }

  if (!me) return <p className="hint">{h.common.loading}</p>
  const active = me.status === 'active'

  return (
    <>
      <div className="actions hub-pro-head">
        <span className={`badge ${active ? 'badge-verified' : 'badge-secondary'}`}>{active ? p.statusActive : p.statusPending}</span>
        <button type="button" className="link-button" onClick={onLogout}>
          {p.logout}
        </button>
      </div>
      {!active && <p className="caution">{p.statusPending}</p>}
      {message && (
        <p className={`form-message${message.ok ? ' is-ok' : ''}`} role="status">
          {message.text}
        </p>
      )}

      {active && <ProInbox token={token} onLogout={onLogout} />}

      <section className="split">
        <h2 className="section-label">{p.mine}</h2>
        <div className="hub-form">
          {mine.length === 0 && <p className="hint">{p.mineEmpty}</p>}
          <ul className="hub-mine">
            {mine.map((c) => (
              <li key={c.ref}>
                <strong>{c.title}</strong> <span className="badge">{h.statuses[c.status]}</span>
                {c.message && <p className="hint">{c.message}</p>}
                {c.status === 'approved' && <a href={href(`solution/${c.ref}`)}>{h.stories.read}</a>}
                {active && c.status !== 'withdrawn' && (
                  <span className="actions">
                    <button type="button" className="link-button" onClick={() => setEditing(c)}>
                      {p.edit}
                    </button>
                    <button type="button" className="link-button" onClick={() => withdraw(c.ref)}>
                      {p.withdraw}
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {active && editing === null && (
            <button type="button" className="button button-primary" onClick={() => setEditing(false)}>
              {p.create}
            </button>
          )}
          {active && editing !== null && (
            <ContributionForm
              key={editing ? editing.ref : 'new'}
              token={token}
              editing={editing || null}
              onDone={(text) => {
                setEditing(null)
                if (text) setMessage({ ok: true, text })
                load()
              }}
            />
          )}
        </div>
      </section>

      <form className="split" onSubmit={saveProfile}>
        <h2 className="section-label">{p.profile}</h2>
        <div className="hub-form">
          {me.draft && <p className="hint">{p.profileDraft}</p>}
          <ProfileFields value={profile} onChange={setProfile} />
          <button type="submit" className="button">
            {h.common.save}
          </button>
        </div>
      </form>
    </>
  )
}

export default function Pro() {
  const { t } = useI18n()
  const p = t.hub.pro
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '')

  const onToken = (value) => {
    sessionStorage.setItem(TOKEN_KEY, value)
    setToken(value)
  }
  const onLogout = useCallback(() => {
    const old = sessionStorage.getItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
    setToken('')
    if (old) api.logout(old).catch(() => {})
  }, [])

  return (
    <div className="page desk-page">
      <header className="page-head">
        <h1 className="page-title">{p.title}</h1>
        <p className="lede">{p.lede}</p>
      </header>
      {token ? <Dashboard token={token} onLogout={onLogout} /> : <Auth onToken={onToken} />}
    </div>
  )
}
