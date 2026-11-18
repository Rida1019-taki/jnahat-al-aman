import { useEffect, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'
import { disableOffline, enableOffline, offlineEnabled, offlineSupported, wipeLocalData } from '../lib/device.js'

function storedKeys() {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith('jl.'))
  } catch {
    return []
  }
}

export default function Traces() {
  const { t } = useI18n()
  const tr = t.traces
  const [offline, setOffline] = useState(offlineEnabled)
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)
  const [keys, setKeys] = useState(storedKeys)
  const [browser, setBrowser] = useState('chrome')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 5000)
    return () => clearTimeout(timer)
  }, [armed])

  const toggleOffline = async () => {
    setBusy(true)
    setError('')
    try {
      if (offline) await disableOffline()
      else await enableOffline()
      setOffline(!offline)
    } catch {
      setOffline(offlineEnabled())
      setError(tr.offlineError)
    }
    setKeys(storedKeys())
    setBusy(false)
  }

  const wipe = async () => {
    if (!armed) return setArmed(true)
    setBusy(true)
    await wipeLocalData()
    // Reload from a clean state: language, theme and every saved setting go back to defaults.
    window.location.replace('/#/')
    window.location.reload()
  }

  const labels = keys.map((k) => tr.keys[k] ?? k)

  return (
    <div className="page">
      <PageHead route="traces" eyebrow={tr.eyebrow} title={tr.title} lede={tr.lede} />

      <section className="split">
        <div>
          <h2 className="section-label">{tr.deviceTitle}</h2>
          <p className="hint">{tr.deviceHint}</p>
        </div>
        <div className="prose-stack">
          <p className="prose" role="status">
            {labels.length === 0 ? tr.nothing : tr.stored(labels)}
          </p>
          <button type="button" className={`button button-primary${armed ? ' is-armed-button' : ''}`} onClick={wipe} disabled={busy}>
            {armed ? tr.wipeConfirm : tr.wipe}
          </button>
          <p className="hint">{tr.wipeHint}</p>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{tr.limitsTitle}</h2>
        <div className="do-dont">
          <div>
            <h3 className="do-dont-title">{tr.canTitle}</h3>
            <ul className="do-list">
              {tr.can.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="do-dont-title">{tr.cannotTitle}</h3>
            <ul className="dont-list">
              {tr.cannot.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="split">
        <h2 className="section-label">{tr.exitTitle}</h2>
        <ul className="dash-list">
          {tr.exit.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{tr.historyTitle}</h2>
        <div className="prose-stack">
          <div className="chips" role="group" aria-label={tr.historyTitle}>
            {Object.keys(tr.browsers).map((id) => (
              <button key={id} type="button" className="chip" aria-pressed={browser === id} onClick={() => setBrowser(id)}>
                {tr.browsers[id].name}
              </button>
            ))}
          </div>
          <ol className="steps">
            {tr.browsers[browser].steps.map((step) => (
              <li key={step}>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <ul className="dash-list dash-list-small">
            {tr.historyTips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="split" id="hors-connexion">
        <div>
          <h2 className="section-label">{tr.offlineTitle}</h2>
          <p className="hint">{tr.offlineHint}</p>
        </div>
        <div className="prose-stack">
          <p className="prose">{tr.offlineBody}</p>
          {offlineSupported() ? (
            <label className="switch">
              <input type="checkbox" checked={offline} disabled={busy} onChange={toggleOffline} />
              <span className="switch-track" aria-hidden="true" />
              <span>
                {tr.offlineToggle}
                <small>{offline ? tr.offlineOn : tr.offlineOff}</small>
              </span>
            </label>
          ) : (
            <p className="hint">{tr.offlineUnsupported}</p>
          )}
          {error && (
            <p className="form-message" role="alert">
              {error}
            </p>
          )}
          <div className="do-dont">
            <div>
              <h3 className="do-dont-title">{tr.offlineWorksTitle}</h3>
              <ul className="do-list">
                {tr.offlineWorks.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="do-dont-title">{tr.offlineNeedsTitle}</h3>
              <ul className="dont-list">
                {tr.offlineNeeds.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="hint">{tr.offlineUpdates}</p>
        </div>
      </section>
    </div>
  )
}
