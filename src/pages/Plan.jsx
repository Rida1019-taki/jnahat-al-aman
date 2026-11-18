import { useEffect, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import PersonalPlan from '../components/PersonalPlan.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

const STORAGE_KEY = 'jl.plan'

function readSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw === null ? null : new Set(JSON.parse(raw))
  } catch {
    return null
  }
}

export default function Plan() {
  const { t } = useI18n()
  const p = t.plan
  const [remember, setRemember] = useState(() => readSaved() !== null)
  const [checked, setChecked] = useState(() => readSaved() ?? new Set())

  useEffect(() => {
    if (remember) localStorage.setItem(STORAGE_KEY, JSON.stringify([...checked]))
    else localStorage.removeItem(STORAGE_KEY)
  }, [remember, checked])

  const toggle = (key) =>
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const total = p.groups.reduce((sum, g) => sum + g.items.length, 0)

  return (
    <div className="page">
      <PageHead route="plan" eyebrow={p.eyebrow} title={p.title} lede={p.lede} illustration="map" />

      <PersonalPlan />

      <h2 className="section-label plan-checklist-title">{p.checklistTitle}</h2>
      <div className="plan-bar">
        <p className="plan-count">
          <span className="plan-count-number" dir="ltr">
            {checked.size}
            <span>/{total}</span>
          </span>
          {p.ready}
        </p>
        <label className="switch">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span>
            {p.remember}
            <small>{p.rememberHint}</small>
          </span>
        </label>
        <button type="button" className="link-button" onClick={() => setChecked(new Set())} disabled={checked.size === 0}>
          {p.clear}
        </button>
      </div>

      <div className="plan-grid">
        {p.groups.map((group) => {
          const groupDone = group.items.filter((_, i) => checked.has(`${group.id}-${i}`)).length
          return (
            <fieldset key={group.id} className="plan-group">
              <legend>
                {group.title}
                <span className="plan-group-count" dir="ltr">
                  {p.progress(groupDone, group.items.length)}
                </span>
              </legend>
              {group.items.map((item, i) => {
                const key = `${group.id}-${i}`
                return (
                  <label key={key} className="check">
                    <input type="checkbox" checked={checked.has(key)} onChange={() => toggle(key)} />
                    <span className="check-box" aria-hidden="true" />
                    <span>{item}</span>
                  </label>
                )
              })}
              {group.id === 'phone' && (
                <p className="caution plan-warning" role="note">
                  {p.phoneWarning}{' '}
                  <a href={href('numerique')}>{p.toDigital}</a>
                </p>
              )}
            </fieldset>
          )
        })}
      </div>

      <section className="split">
        <h2 className="section-label">{p.docsTitle}</h2>
        <div className="prose-stack">
          <ul className="dash-list">
            {p.docsGuide.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="hint">{p.docsNote}</p>
        </div>
      </section>
    </div>
  )
}
