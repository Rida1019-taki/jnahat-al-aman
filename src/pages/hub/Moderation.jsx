import { useCallback, useEffect, useState } from 'react'
import { useI18n } from '../../i18n.jsx'
import { api } from '../../lib/api.js'
import { CONTRIBUTION_CHECKS, STORY_CATEGORIES, STORY_CHECKS, STORY_KINDS, youtubeWatchUrl } from '../../lib/hub.js'
import { href } from '../../lib/router.js'
import { Paragraphs } from './shared.jsx'

const TOKEN_KEY = 'jl.mod'
const STATUS_FILTERS = {
  stories: ['pending', 'changes', 'approved', 'hidden'],
  contributions: ['pending', 'changes', 'approved', 'hidden', 'rejected', 'withdrawn'],
  experts: ['pending', 'active', 'suspended', 'draft'],
  reports: ['open', 'closed'],
}

function Checks({ keys, labels, value, onChange }) {
  const { t } = useI18n()
  return (
    <fieldset className="field">
      <legend>{t.hub.mod.checksTitle}</legend>
      {keys.map((key) => (
        <label key={key} className="check">
          <input type="checkbox" checked={Boolean(value[key])} onChange={(e) => onChange(key, e.target.checked)} />
          <span className="check-box" aria-hidden="true" />
          <span>{labels[key]}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Free text + button, used for "request changes" and internal notes. */
function TextAction({ label, placeholder, onSubmit }) {
  const [value, setValue] = useState('')
  return (
    <div className="hub-inline">
      <input className="input" aria-label={label} placeholder={placeholder ?? label} value={value} onChange={(e) => setValue(e.target.value)} />
      <button type="button" className="button" disabled={!value.trim()} onClick={() => onSubmit(value).then((ok) => ok && setValue(''))}>
        {label}
      </button>
    </div>
  )
}

function Notes({ notes }) {
  const { t } = useI18n()
  if (!notes?.length) return null
  return (
    <div className="hub-notes">
      <strong>{t.hub.mod.notes}</strong>
      <ul className="dash-list dash-list-small">
        {notes.map((n, i) => (
          <li key={i}>
            {n.at} · {n.by} — {n.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

function StoryItem({ s, act }) {
  const { t } = useI18n()
  const h = t.hub
  const m = h.mod
  const [fields, setFields] = useState({ kind: s.kind, category: s.category, title: s.title, text: s.text, tried: s.tried, seeking: s.seeking, solution: s.solution })
  const [checks, setChecks] = useState({})
  const set = (key) => (e) => {
    const { value } = e.target
    setFields((f) => ({ ...f, [key]: value }))
  }
  const editable = ['pending', 'changes'].includes(s.status)

  return (
    <li className="story mod-story hub-form">
      <p className="hub-meta">
        <span className="badge">{h.statuses[s.status]}</span>
        <span className="hint">
          {s.alias} · {s.createdAt}
        </span>
      </p>
      {s.message && <p className="hint">{s.message}</p>}
      {editable ? (
        <>
          <div className="field-row">
            <label className="field">
              <span>{h.common.filterKind}</span>
              <select className="input" value={fields.kind} onChange={set('kind')}>
                {STORY_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {h.kinds[k].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{h.common.filterCategory}</span>
              <select className="input" value={fields.category} onChange={set('category')}>
                {STORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {h.categories[c]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="field">
            <span>{h.share.fields.title}</span>
            <input className="input" value={fields.title} onChange={set('title')} />
          </label>
          {['text', 'tried', 'seeking', 'solution'].map((key) => (
            <label key={key} className="field">
              <span>{h.share.fields[key]}</span>
              <textarea className="input" rows={key === 'text' ? 6 : 2} value={fields[key]} onChange={set(key)} />
            </label>
          ))}
          <Checks keys={STORY_CHECKS} labels={m.storyChecks} value={checks} onChange={(key, on) => setChecks((c) => ({ ...c, [key]: on }))} />
          <div className="actions">
            <button type="button" className="button button-primary" disabled={!STORY_CHECKS.every((k) => checks[k])} onClick={() => act(s.id, { action: 'approve', checks, fields })}>
              {m.approve}
            </button>
            <button type="button" className="button" onClick={() => act(s.id, { action: 'reject' })}>
              {m.reject}
            </button>
          </div>
          <TextAction label={m.changes} placeholder={m.changesPlaceholder} onSubmit={(message) => act(s.id, { action: 'changes', message })} />
        </>
      ) : (
        <>
          {s.title && (
            <h3 className="hub-card-title" dir="auto">
              {s.title}
            </h3>
          )}
          <Paragraphs text={s.text} />
          <div className="actions">
            {s.status === 'approved' && (
              <>
                <a href={href(`histoire/${s.ref}`)}>{h.stories.read}</a>
                <button type="button" className="button" onClick={() => act(s.id, { action: 'hide' })}>
                  {m.hide}
                </button>
              </>
            )}
            {s.status === 'hidden' && (
              <button type="button" className="button" onClick={() => act(s.id, { action: 'unhide' })}>
                {m.unhide}
              </button>
            )}
            <button type="button" className="button" onClick={() => act(s.id, { action: 'remove' })}>
              {m.remove}
            </button>
          </div>
        </>
      )}
      <Notes notes={s.notes} />
      <TextAction label={m.note} onSubmit={(note) => act(s.id, { action: 'note', note }, true)} />
    </li>
  )
}

function ContributionItem({ c, act }) {
  const { t } = useI18n()
  const h = t.hub
  const m = h.mod
  const [checks, setChecks] = useState({})
  const [refs, setRefs] = useState(c.storyRefs.join(', '))

  return (
    <li className="story mod-story hub-form">
      <p className="hub-meta">
        <span className="badge">{h.statuses[c.status]}</span>
        <span className="badge">{h.types[c.type]}</span>
        {c.author && (
          <span className="hint">
            {c.author.displayName} · {c.author.org ? h.orgTypes[c.author.org] : h.expertCategories[c.author.category]} · {h.statuses[c.author.status]}
          </span>
        )}
      </p>
      <h3 className="hub-card-title" dir="auto">
        {c.title}
      </h3>
      {c.summary && <p dir="auto">{c.summary}</p>}
      {c.video && (
        <p>
          {h.types.video} —{' '}
          <a href={youtubeWatchUrl(c.video)} target="_blank" rel="noopener noreferrer" dir="ltr">
            {youtubeWatchUrl(c.video)}
          </a>
        </p>
      )}
      {c.urgent && (
        <p className="caution" dir="auto">
          {c.urgent}
        </p>
      )}
      <Paragraphs text={c.body} />
      {c.steps.length > 0 && (
        <ol className="steps">
          {c.steps.map((s, i) => (
            <li key={i}>
              <p>
                {s.title} {s.text}
              </p>
            </li>
          ))}
        </ol>
      )}
      <ul className="dash-list dash-list-small">
        {c.references.map((r) => (
          <li key={r.url}>
            {r.title} — <span dir="ltr">{r.url}</span>
          </li>
        ))}
      </ul>
      {c.categories.length > 0 && <p className="hint">{c.categories.map((k) => h.categories[k]).join(' · ')}</p>}
      {['pending', 'changes'].includes(c.status) && (
        <>
          <label className="field">
            <span>{m.linkStories}</span>
            <input className="input" dir="ltr" value={refs} onChange={(e) => setRefs(e.target.value)} />
          </label>
          <Checks keys={CONTRIBUTION_CHECKS} labels={m.contributionChecks} value={checks} onChange={(key, on) => setChecks((c) => ({ ...c, [key]: on }))} />
          <div className="actions">
            <button
              type="button"
              className="button button-primary"
              disabled={!CONTRIBUTION_CHECKS.every((k) => checks[k])}
              onClick={() => act(c.id, { action: 'approve', checks, storyRefs: refs.split(/[\s,]+/).filter(Boolean) })}
            >
              {m.approve}
            </button>
            <button type="button" className="button" onClick={() => act(c.id, { action: 'reject' })}>
              {m.reject}
            </button>
          </div>
          <TextAction label={m.changes} placeholder={m.changesPlaceholder} onSubmit={(message) => act(c.id, { action: 'changes', message })} />
        </>
      )}
      {c.status === 'approved' && (
        <div className="actions">
          <a href={href(`solution/${c.ref}`)}>{h.stories.read}</a>
          <button type="button" className="button" onClick={() => act(c.id, { action: 'hide' })}>
            {m.hide}
          </button>
        </div>
      )}
      <Notes notes={c.notes} />
      <TextAction label={m.note} onSubmit={(note) => act(c.id, { action: 'note', note }, true)} />
    </li>
  )
}

function ExpertItem({ e, act }) {
  const { t } = useI18n()
  const h = t.hub
  const m = h.mod
  const button = (action, label, primary) => (
    <button type="button" className={`button${primary ? ' button-primary' : ''}`} onClick={() => act(e.id, { action })}>
      {label}
    </button>
  )
  return (
    <li className="story mod-story hub-form">
      <p className="hub-meta">
        <span className="badge">{h.statuses[e.status] ?? e.status}</span>
        <span className="hint" dir="ltr">
          {e.username} · {e.createdAt}
        </span>
      </p>
      <h3 className="hub-card-title">{e.profile.displayName}</h3>
      <p className="hub-byline">{h.expertCategories[e.profile.category]}</p>
      {e.profile.qualifications && <p>{e.profile.qualifications}</p>}
      {e.profile.bio && <p className="hint">{e.profile.bio}</p>}
      {e.verification && (
        <div className="caution">
          <strong>{m.verification}</strong>
          <p>{e.verification}</p>
        </div>
      )}
      {e.draft && (
        <div className="caution">
          <strong>{m.draft}</strong>
          <p>
            {e.draft.displayName} · {h.expertCategories[e.draft.category]}
          </p>
          <p>{e.draft.qualifications}</p>
          <p className="hint">{e.draft.bio}</p>
          <div className="actions">
            {button('approveProfile', m.approveProfile, true)}
            {button('rejectProfile', m.rejectProfile)}
          </div>
        </div>
      )}
      <div className="actions">
        {e.status === 'pending' && (
          <>
            {button('verify', m.verify, true)}
            {button('reject', m.rejectExpert)}
          </>
        )}
        {e.status === 'active' && button('suspend', m.suspend)}
        {e.status === 'suspended' && button('reinstate', m.reinstate)}
      </div>
    </li>
  )
}

function ReportItem({ r, act }) {
  const { t } = useI18n()
  const h = t.hub
  const target = r.type === 'story' ? `histoire/${r.ref}` : `solution/${r.ref}`
  return (
    <li className="story mod-story hub-form">
      <p className="hub-meta">
        <span className="badge">{h.statuses[r.status]}</span>
        <span className="hint">{r.createdAt}</span>
      </p>
      <p>
        <strong>{h.reasons[r.reason]}</strong>
      </p>
      <p>
        <strong>{h.mod.target}</strong> — {r.targetTitle || r.ref} ({h.statuses[r.targetStatus] ?? r.targetStatus}){' '}
        {r.targetStatus === 'approved' && <a href={href(target)}>{h.stories.read}</a>}
      </p>
      {r.status === 'open' && (
        <button type="button" className="button" onClick={() => act(r.id, { action: 'close' })}>
          {h.mod.closeReport}
        </button>
      )}
    </li>
  )
}

function Accounts({ token, fail }) {
  const { t } = useI18n()
  const h = t.hub
  const [list, setList] = useState([])
  const [form, setForm] = useState({ username: '', password: '' })
  const [msg, setMsg] = useState('')

  const load = useCallback(() => api.adminList(token, 'accounts').then((d) => setList(d.accounts), fail), [token, fail])
  useEffect(() => {
    load()
  }, [load])

  const create = async (event) => {
    event.preventDefault()
    try {
      await api.adminCreateModerator(token, form)
      setForm({ username: '', password: '' })
      setMsg(h.mod.created)
      load()
    } catch (err) {
      setMsg(h.pro.errors[err.code] ?? h.common.error)
    }
  }

  return (
    <div className="hub-form">
      <ul className="mod-list">
        {list.map((a) => (
          <li key={a.id} className="story mod-story">
            <span dir="ltr">{a.username}</span> <span className="badge">{h.statuses[a.status] ?? a.status}</span>{' '}
            <button type="button" className="link-button" onClick={() => api.adminAct(token, 'accounts', a.id, { action: a.status === 'active' ? 'suspend' : 'reinstate' }).then(load, fail)}>
              {a.status === 'active' ? h.mod.suspend : h.mod.reinstate}
            </button>
          </li>
        ))}
      </ul>
      <form className="hub-form hub-panel" onSubmit={create}>
        <h3 className="risk-subtitle">{h.mod.newModerator}</h3>
        <label className="field">
          <span>{h.pro.username}</span>
          <input className="input" dir="ltr" autoComplete="off" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </label>
        <label className="field">
          <span>{h.pro.password}</span>
          <small>{h.pro.passwordHint}</small>
          <input className="input" type="password" dir="ltr" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button type="submit" className="button">
          {h.mod.newModerator}
        </button>
        {msg && (
          <p className="form-message" role="status">
            {msg}
          </p>
        )}
      </form>
    </div>
  )
}

function Audit({ token, fail }) {
  const { t } = useI18n()
  const a = t.hub.mod.audit
  const [events, setEvents] = useState([])
  useEffect(() => {
    api.audit(token).then((d) => setEvents(d.events), fail)
  }, [token, fail])
  return (
    <div className="table-wrap" role="region" aria-label={t.hub.mod.title} tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">{a.at}</th>
            <th scope="col">{a.actor}</th>
            <th scope="col">{a.action}</th>
            <th scope="col">{a.target}</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e, i) => (
            <tr key={i}>
              <td dir="ltr">{e.at.replace('T', ' ')}</td>
              <td>
                {e.role} <span className="hint">{e.actor.slice(0, 8)}</span>
              </td>
              <td>{e.action}</td>
              <td>
                {e.type} <span className="hint">{String(e.target).slice(0, 8)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Queue({ token, kind, fail, setError }) {
  const { t } = useI18n()
  const h = t.hub
  const [status, setStatus] = useState(STATUS_FILTERS[kind][0])
  const [items, setItems] = useState(null)

  const load = useCallback(() => api.adminList(token, kind, status).then((d) => setItems(d[kind]), fail), [token, kind, status, fail])
  useEffect(() => {
    load()
  }, [load])

  /** Returns true on success so inline forms can clear themselves. */
  const act = async (id, body) => {
    try {
      await api.adminAct(token, kind, id, body)
      setError('')
      await load()
      return true
    } catch (err) {
      if (err.status === 401) fail(err)
      else setError(h.mod.errors[err.code] ?? h.common.error)
      return false
    }
  }

  const Item = { stories: StoryItem, contributions: ContributionItem, experts: ExpertItem, reports: ReportItem }[kind]
  return (
    <>
      <div className="chips" role="group" aria-label={h.mod.status}>
        {STATUS_FILTERS[kind].map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => setStatus(s)}>
            {s === 'draft' ? h.mod.draft : h.statuses[s]}
          </button>
        ))}
      </div>
      {items?.length === 0 && <p className="empty">{h.mod.empty}</p>}
      <ul className="mod-list">
        {items?.map((item) => (
          <Item key={`${item.id}-${item.status}`} {...{ s: item, c: item, e: item, r: item }} act={act} />
        ))}
      </ul>
    </>
  )
}

function Login({ onLogin }) {
  const { t } = useI18n()
  const m = t.hub.mod
  const [useKey, setUseKey] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', adminKey: '' })
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    try {
      const res = await api.login(useKey ? { adminKey: form.adminKey } : { username: form.username, password: form.password })
      if (res.role === 'expert') {
        await api.logout(res.token).catch(() => {})
        return setError(m.errors.forbidden)
      }
      onLogin(res.token, res.role)
    } catch (err) {
      setError(err.status === 429 ? t.hub.common.rate : (m.errors[err.code] ?? t.hub.common.error))
    }
  }

  return (
    <form className="hub-form hub-login" onSubmit={submit}>
      {useKey ? (
        <label className="field">
          <span>{m.adminKey}</span>
          <input className="input" type="password" autoComplete="off" dir="ltr" value={form.adminKey} onChange={(e) => setForm({ ...form, adminKey: e.target.value })} />
        </label>
      ) : (
        <>
          <label className="field">
            <span>{t.hub.pro.username}</span>
            <input className="input" autoComplete="username" dir="ltr" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </label>
          <label className="field">
            <span>{t.hub.pro.password}</span>
            <input className="input" type="password" autoComplete="current-password" dir="ltr" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
        </>
      )}
      <div className="actions">
        <button type="submit" className="button button-primary">
          {m.login}
        </button>
        <button type="button" className="link-button" onClick={() => setUseKey(!useKey)}>
          {useKey ? m.useAccount : m.useKey}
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

export default function Moderation() {
  const { t } = useI18n()
  const m = t.hub.mod
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(TOKEN_KEY)) || null
    } catch {
      return null
    }
  })
  const [tab, setTab] = useState('stories')
  const [error, setError] = useState('')

  const logout = useCallback(() => {
    if (session?.token) api.logout(session.token).catch(() => {})
    sessionStorage.removeItem(TOKEN_KEY)
    setSession(null)
  }, [session])

  const fail = useCallback(
    (err) => {
      if (err.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY)
        setSession(null)
      }
      setError(m.errors[err.code] ?? t.hub.common.error)
    },
    [m, t],
  )

  const login = (token, role) => {
    const next = { token, role }
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify(next))
    setSession(next)
    setError('')
  }

  const tabs = ['stories', 'contributions', 'experts', 'reports', ...(session?.role === 'admin' ? ['accounts', 'audit'] : [])]

  return (
    <div className="page desk-page">
      <header className="page-head">
        <h1 className="page-title">{m.title}</h1>
        <p className="lede">{m.lede}</p>
      </header>
      {error && (
        <p className="form-message" role="alert">
          {error}
        </p>
      )}
      {!session ? (
        <Login onLogin={login} />
      ) : (
        <>
          <div className="actions hub-pro-head">
            <div className="chips" role="group" aria-label={m.title}>
              {tabs.map((key) => (
                <button key={key} type="button" className="chip" aria-pressed={tab === key} onClick={() => setTab(key)}>
                  {m.tabs[key]}
                </button>
              ))}
            </div>
            <button type="button" className="link-button" onClick={logout}>
              {m.logout}
            </button>
          </div>
          {tab === 'accounts' ? (
            <Accounts token={session.token} fail={fail} />
          ) : tab === 'audit' ? (
            <Audit token={session.token} fail={fail} />
          ) : (
            <Queue key={tab} token={session.token} kind={tab} fail={fail} setError={setError} />
          )}
        </>
      )}
    </div>
  )
}
