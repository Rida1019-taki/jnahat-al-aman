import { useEffect, useRef, useState } from 'react'
import { href } from '../../lib/router.js'
import { pickStrings, useSimple } from '../context.jsx'
import { Icon, ScreenTitle, Tile } from '../ui.jsx'
import './Aman.css'

const SHOW_MS = 9000
// Matches the CSS opacity transition, so the text changes while invisible.
const FADE_MS = 900
const SPEAKING_MAX_MS = 25000

// Kind, blame-free sentences. Never "you are safe": it may not be true for her.
const S = {
  dar: {
    title: 'بلاصة ديالك',
    intro: 'هادي بلاصة هادية ليك. ترتاحي هنا شوية. سمعي، تنفّسي، وخودي وقتك.',
    words: [
      'ما شي غلطك.',
      'نتي ماشي بوحدك.',
      'اللي كتحسي بيه طبيعي.',
      'عندك الحق تكوني بخير.',
      'خطوة صغيرة كافية اليوم.',
      'الجرح كيبرا، ونتي أقوى مما كتظني.',
      'عندك جناحات.',
      'خودي وقتك، ما كاين حتى زربة.',
    ],
    listen: 'سمعي',
    prev: 'اللي قبل',
    next: 'اللي من بعد',
    breathe: 'تنفّسي',
    talk: 'كتبي لينا',
    talkSay: 'كتبي لينا، كاين شي حد يجاوبك.',
    call: 'عيطي',
    callSay: 'عيطي على 8350، كاين شي حد يسمعك.',
  },
  ar: {
    title: 'مكانك الهادئ',
    intro: 'هذا مكان هادئ لكِ. استريحي هنا قليلًا. استمعي، تنفّسي، وخذي وقتك.',
    words: [
      'ليس ذنبك.',
      'لستِ وحدك.',
      'ما تشعرين به طبيعي.',
      'من حقك أن تكوني بخير.',
      'خطوة صغيرة تكفي اليوم.',
      'الجرح يُشفى، وأنتِ أقوى مما تظنين.',
      'لديكِ أجنحة.',
      'خذي وقتك، لا داعي للعجلة.',
    ],
    listen: 'استمعي',
    prev: 'السابق',
    next: 'التالي',
    breathe: 'تنفّسي',
    talk: 'راسلينا',
    talkSay: 'راسلينا، هناك من يجيبك.',
    call: 'اتصلي',
    callSay: 'اتصلي بالرقم 8350، هناك من يستمع إليك.',
  },
  fr: {
    title: 'Ton endroit calme',
    intro: 'Voici un endroit calme pour toi. Repose-toi un moment. Écoute, respire, prends ton temps.',
    words: [
      "Ce n'est pas ta faute.",
      "Tu n'es pas seule.",
      'Ce que tu ressens est normal.',
      "Tu as le droit d'aller bien.",
      "Un petit pas suffit aujourd'hui.",
      'La blessure guérit, et tu es plus forte que tu crois.',
      'Tu as des ailes.',
      'Prends ton temps, rien ne presse.',
    ],
    listen: 'Écouter',
    prev: 'Précédent',
    next: 'Suivant',
    breathe: 'Respirer',
    talk: 'Écrire',
    talkSay: "Écris-nous, quelqu'un te répond.",
    call: 'Appeler',
    callSay: "Appelle le 8350, quelqu'un t'écoute.",
  },
  // Sentences fall back to Darija; only short labels here.
  zgh: {
    title: 'ⴰⴷⵖⴰⵔ ⵏⵏⵎ',
    breathe: 'ⵙⵓⵏⴼⵓ',
  },
}

const reducedQuery = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null)

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => reducedQuery()?.matches ?? false)
  useEffect(() => {
    const mq = reducedQuery()
    if (!mq) return
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

export default function Aman() {
  const { lang, say, sayNow, voice, voiceAvailable } = useSimple()
  const s = pickStrings(S, lang)
  const words = s.words
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [fading, setFading] = useState(false)
  // While a sentence is being read, the next one waits for the end of the reading.
  const [speaking, setSpeaking] = useState(false)
  // Bumped when she taps on the screen: the current sentence stays a full cycle longer.
  const [hold, setHold] = useState(0)
  const said = useRef(-1)

  // The intro is said with the first sentence (now, or when she switches the voice on); later sentences as they appear.
  useEffect(() => {
    if (!voice) {
      setSpeaking(false)
      return
    }
    const text = said.current === -1 ? [s.intro, words[index]] : words[index]
    said.current = index
    if (say(text, () => setSpeaking(false))) setSpeaking(true)
    // Only when a new sentence appears or the voice is switched on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, voice])

  useEffect(() => {
    if (reduced) return
    let fadeTimer
    // If the end of the reading is never reported (another speaker button took over), move on anyway.
    const id = setTimeout(
      () => {
        setFading(true)
        fadeTimer = setTimeout(() => {
          setSpeaking(false)
          setIndex((i) => (i + 1) % words.length)
          setFading(false)
        }, FADE_MS)
      },
      speaking ? SPEAKING_MAX_MS : SHOW_MS,
    )
    return () => {
      clearTimeout(id)
      clearTimeout(fadeTimer)
      setFading(false)
    }
  }, [reduced, words.length, index, speaking, hold])

  const step = (delta) => setIndex((i) => (i + delta + words.length) % words.length)

  return (
    <div className="s-aman-screen" onPointerDown={() => setHold((h) => h + 1)}>
      <ScreenTitle icon="heart" tone="lavender" title={s.title} speakText={s.intro} speakLabel={s.listen} />

      <section className="s-aman">
        <div className="s-aman-card">
          <p className={`s-aman-words${fading ? ' is-out' : ''}`} aria-live={reduced ? 'polite' : 'off'}>
            {words[index]}
          </p>

          <div className="s-aman-controls">
            {reduced && (
              <button type="button" className="s-aman-step s-aman-prev" aria-label={s.prev} onClick={() => step(-1)}>
                <Icon name="back" />
              </button>
            )}
            {voiceAvailable && (
              <button type="button" className="s-aman-listen" aria-label={s.listen} onClick={() => sayNow(words[index])} data-no-read>
                <Icon name="speaker" />
              </button>
            )}
            {reduced && (
              <button type="button" className="s-aman-step s-aman-next" aria-label={s.next} onClick={() => step(1)}>
                <Icon name="back" />
              </button>
            )}
          </div>
        </div>

        <div className="s-grid s-aman-tiles">
          <Tile icon="breath" label={s.breathe} tone="lavender" href={href('tnffes')} speakLabel={s.listen} />
          <Tile icon="chat" label={s.talk} tone="teal" href={href('parler')} speakText={s.talkSay} speakLabel={s.listen} />
          <Tile icon="phone" label={s.call} sub="8350" tone="green" href="tel:8350" speakText={s.callSay} speakLabel={s.listen} />
        </div>
      </section>
    </div>
  )
}
