import { useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'
import { useLocalState } from '../lib/useLocalState.js'

// Suggested steps and the page that helps with each one.
const STEPS = [
  { id: 'rights', route: 'droits' },
  { id: 'center', route: 'aide' },
  { id: 'trusted', route: 'contacts' },
  { id: 'plan', route: 'plan' },
  { id: 'medical', route: 'sante' },
  { id: 'legal', route: 'aide' },
  { id: 'digital', route: 'numerique' },
]

const empty = () => ({ done: [], hidden: [], custom: [] })
const newId = () => crypto.randomUUID?.() ?? String(Date.now() + Math.random())

export default function Steps() {
  const { t } = useI18n()
  const s = t.steps
  const [data, setData, remember, setRemember] = useLocalState('jl.steps', empty)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(null)
  const [editText, setEditText] = useState('')
  const [armed, setArmed] = useState(false)

  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  const visible = STEPS.filter((st) => !data.hidden.includes(st.id))
  const total = visible.length + data.custom.length
  const doneCount = visible.filter((st) => data.done.includes(st.id)).length + data.custom.filter((x) => x.done).length

  const addCustom = (event) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setData((d) => ({ ...d, custom: [...d.custom, { id: newId(), text: text.slice(0, 160), done: false }] }))
    setDraft('')
  }

  const reset = () => {
    if (!armed) {
      setArmed(true)
      setTimeout(() => setArmed(false), 4000)
      return
    }
    setData(empty())
    setArmed(false)
  }

  return (
    <div className="page">
      <PageHead route="demarches" eyebrow={s.eyebrow} title={s.title} lede={s.lede} />

      <div className="plan-bar">
        <p className="plan-count">
          <span className="plan-count-number" dir="ltr">
            {doneCount}
            <span>/{total}</span>
          </span>
          {s.done}
        </p>
        <label className="switch">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span>
            {s.remember}
            <small>{s.rememberHint}</small>
          </span>
        </label>
        <button type="button" className={`link-button${armed ? ' is-armed' : ''}`} onClick={reset}>
          {armed ? s.resetConfirm : s.reset}
        </button>
      </div>

      <ul className="steps-list">
        {visible.map((st) => (
          <li key={st.id} className="step-item">
            <label className="check">
              <input type="checkbox" checked={data.done.includes(st.id)} onChange={() => setData((d) => ({ ...d, done: toggle(d.done, st.id) }))} />
              <span className="check-box" aria-hidden="true" />
              <span>
                {s.items[st.id].title}
                <small className="check-hint">{s.items[st.id].body}</small>
              </span>
            </label>
            <span className="step-actions">
              <a className="link-button" href={href(st.route)}>
                {s.open} <span className="arrow" aria-hidden="true">→</span>
              </a>
              <button type="button" className="link-button" onClick={() => setData((d) => ({ ...d, hidden: [...d.hidden, st.id] }))}>
                {s.hide}
              </button>
            </span>
          </li>
        ))}
        {data.custom.map((x) => (
          <li key={x.id} className="step-item">
            {editing === x.id ? (
              <form
                className="step-edit"
                onSubmit={(e) => {
                  e.preventDefault()
                  const text = editText.trim()
                  if (text) setData((d) => ({ ...d, custom: d.custom.map((y) => (y.id === x.id ? { ...y, text: text.slice(0, 160) } : y)) }))
                  setEditing(null)
                }}
              >
                <label className="visually-hidden" htmlFor={`edit-${x.id}`}>
                  {s.editLabel}
                </label>
                <input id={`edit-${x.id}`} className="input" value={editText} maxLength={160} onChange={(e) => setEditText(e.target.value)} />
                <button type="submit" className="button">
                  {s.save}
                </button>
              </form>
            ) : (
              <>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={x.done}
                    onChange={() => setData((d) => ({ ...d, custom: d.custom.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) }))}
                  />
                  <span className="check-box" aria-hidden="true" />
                  <span>{x.text}</span>
                </label>
                <span className="step-actions">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      setEditing(x.id)
                      setEditText(x.text)
                    }}
                  >
                    {s.edit}
                  </button>
                  <button type="button" className="link-button" onClick={() => setData((d) => ({ ...d, custom: d.custom.filter((y) => y.id !== x.id) }))}>
                    {s.remove}
                  </button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>

      <form className="step-add" onSubmit={addCustom}>
        <label className="field">
          <span>{s.addLabel}</span>
          <small>{s.addHint}</small>
          <input className="input" type="text" maxLength={160} value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <button type="submit" className="button" disabled={!draft.trim()}>
          {s.add}
        </button>
      </form>

      {data.hidden.length > 0 && (
        <p className="hint">
          {s.hiddenCount(data.hidden.length)}{' '}
          <button type="button" className="link-button" onClick={() => setData((d) => ({ ...d, hidden: [] }))}>
            {s.showHidden}
          </button>
        </p>
      )}

      <aside className="fineprint">
        <p>{s.note}</p>
      </aside>
    </div>
  )
}
