import { useEffect, useState } from 'react'
import { href } from '../../lib/router.js'
import { pickStrings, useAutoSay, useSimple } from '../context.jsx'
import { CallButton, Icon, ScreenTitle, Tile } from '../ui.jsx'
import { stop } from '../voice.js'
import './Breathe.css'

// Same rhythm as the full page: a longer exhale slows the heart down.
const PATTERN = [
  ['in', 4],
  ['hold', 4],
  ['out', 6],
]
const CYCLE = PATTERN.reduce((sum, [, secs]) => sum + secs, 0)
const CYCLES_DONE = 3

function phaseAt(elapsed) {
  let pos = elapsed % CYCLE
  for (const [name, secs] of PATTERN) {
    if (pos < secs) return { name, secs, left: secs - pos, first: pos === 0 }
    pos -= secs
  }
  return { name: 'in', secs: PATTERN[0][1], left: PATTERN[0][1], first: true }
}

const S = {
  dar: {
    title: 'تنفّسي معايا',
    intro: 'تبعي الدورة. ملي كتكبر، شدّي النفس. ملي كتوقف، حبسي. ملي كتصغار، خرجي النفس بشوية.',
    in: 'شدّي النفس',
    hold: 'حبسي',
    out: 'خرجي النفس',
    idle: 'ضغطي باش تبداي',
    start: 'بداي',
    stop: 'وقفي',
    well: 'برافو عليك. خدمتي مزيان.',
    home: 'رجعي للدار',
    talk: 'هضري مع شي حد',
    listen: 'سمعي',
  },
  ar: {
    title: 'تنفّسي معي',
    intro: 'اتبعي الدائرة. عندما تكبر، خذي نفسًا. عندما تتوقف، احبسي. عندما تصغر، أخرجي النفس ببطء.',
    in: 'خذي نفسًا',
    hold: 'احبسي',
    out: 'أخرجي النفس',
    idle: 'اضغطي للبدء',
    start: 'ابدئي',
    stop: 'توقّفي',
    well: 'أحسنتِ. لقد قمتِ بعمل جيد.',
    home: 'العودة للرئيسية',
    talk: 'تحدّثي مع شخص',
    listen: 'استمعي',
  },
  fr: {
    title: 'Respire avec moi',
    intro: "Suis le cercle. Quand il grandit, inspire. Quand il s'arrête, bloque. Quand il rapetisse, souffle doucement.",
    in: 'Inspire',
    hold: 'Bloque',
    out: 'Souffle',
    idle: 'Appuie pour commencer',
    start: 'Commencer',
    stop: 'Arrêter',
    well: 'Bravo. Tu as bien fait.',
    home: "Retour à l'accueil",
    talk: "Parler à quelqu'un",
    listen: 'Écouter',
  },
  zgh: {
    title: 'ⵙⵓⵏⴼⵓ',
    start: 'ⵙⵏⵜⵉ',
    stop: 'ⵙⴱⴷⴷ',
    home: 'ⵜⴰⵙⵏⵓⴱⴳⵉⵜ',
  },
}

export default function Breathe() {
  const { lang, say } = useSimple()
  const s = pickStrings(S, lang)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  useAutoSay(s.intro)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => () => stop(), [])

  const phase = running ? phaseAt(elapsed) : null
  const cycles = Math.floor(elapsed / CYCLE)
  // elapsed is kept after stopping, so the "well done" part stays visible.
  const done = cycles >= CYCLES_DONE

  const phaseName = phase?.first ? phase.name : null
  const finishing = phaseName === 'in' && cycles === CYCLES_DONE
  useEffect(() => {
    if (!running || !phaseName) return
    say(finishing ? [s.well, s[phaseName]] : s[phaseName])
    // Only at the start of each phase (elapsed changes every second).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, elapsed])

  const toggle = () => {
    if (running) {
      stop()
      setRunning(false)
    } else {
      setElapsed(0)
      setRunning(true)
    }
  }

  return (
    <>
      <ScreenTitle icon="breath" tone="lavender" title={s.title} speakText={s.intro} speakLabel={s.listen} />

      <section className="s-breathe">
        <div className="s-breathe-circle" data-phase={phase?.name ?? 'idle'} style={{ '--phase-secs': `${phase?.secs ?? 1}s` }} aria-hidden="true">
          <span className="s-breathe-ring" />
          <span className="s-breathe-disc" />
          <span className="s-breathe-count" dir="ltr">
            {phase ? phase.left : ''}
          </span>
        </div>
        <p className="s-breathe-word" aria-live="polite">
          {phase ? s[phase.name] : s.idle}
        </p>

        <button type="button" className={`s-breathe-toggle${running ? ' is-running' : ''}`} onClick={toggle} aria-pressed={running}>
          <Icon name={running ? 'stop' : 'play'} />
          <span>{running ? s.stop : s.start}</span>
        </button>
      </section>

      {done && (
        <section className="s-breathe-done">
          <p className="s-breathe-well">
            <Icon name="heart" />
            <span>{s.well}</span>
          </p>
          <div className="s-grid">
            <Tile icon="home" label={s.home} tone="teal" href={href('')} speakLabel={s.listen} />
          </div>
          <CallButton number="8350" label={s.talk} tone="green" />
        </section>
      )}
    </>
  )
}
