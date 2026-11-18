import { useEffect, useState } from 'react'
import PageHead from '../components/PageHead.jsx'
import { useI18n } from '../i18n.jsx'

// A longer exhale than inhale slows the heart rate down.
const PATTERN = [
  ['in', 4],
  ['hold', 4],
  ['out', 6],
]
const CYCLE = PATTERN.reduce((sum, [, s]) => sum + s, 0)

function phaseAt(elapsed) {
  let pos = elapsed % CYCLE
  for (const [name, secs] of PATTERN) {
    if (pos < secs) return { name, secs, left: secs - pos }
    pos -= secs
  }
  return { name: 'in', secs: PATTERN[0][1], left: PATTERN[0][1] }
}

export default function Breathe() {
  const { t } = useI18n()
  const b = t.breathe
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(id)
  }, [running])

  const phase = running ? phaseAt(elapsed) : null
  const cycles = Math.floor(elapsed / CYCLE)

  const toggle = () => {
    setElapsed(0)
    setRunning((r) => !r)
  }

  return (
    <div className="page">
      <PageHead route="respirer" eyebrow={b.eyebrow} title={b.title} lede={b.lede} photo="atlas" />

      <section className="breath-stage">
        <div className="breath" data-phase={phase?.name ?? 'idle'} style={{ '--phase-secs': `${phase?.secs ?? 1}s` }}>
          <span className="breath-ring" aria-hidden="true" />
          <span className="breath-disc" aria-hidden="true" />
          <span className="breath-count" dir="ltr" aria-hidden="true">
            {phase ? phase.left : ''}
          </span>
        </div>
        <p className="breath-label" aria-live="polite">
          {phase ? b.phases[phase.name] : b.phases.idle}
        </p>
        <p className="hint" dir="auto">
          {running && cycles > 0 ? b.cycles(cycles) : b.pattern}
        </p>
        <button type="button" className="button button-primary" onClick={toggle}>
          {running ? b.stop : b.start}
        </button>
      </section>

      <section className="split">
        <div>
          <h2 className="section-label">{b.groundTitle}</h2>
          <p className="hint">{b.groundLede}</p>
        </div>
        <ol className="ground">
          {b.ground.map(([n, text]) => (
            <li key={n}>
              <span className="ground-n" dir="ltr">
                {n}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="split split-tinted">
        <h2 className="section-label">{b.normalTitle}</h2>
        <ul className="dash-list">
          {b.normal.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
