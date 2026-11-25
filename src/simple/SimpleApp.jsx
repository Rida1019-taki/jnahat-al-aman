import { useCallback, useEffect, useMemo, useState } from 'react'
import { I18nScope } from '../i18n.jsx'
import { quickExit } from '../lib/exit.js'
import { onNativeBack } from '../lib/native.js'
import { href, navigate } from '../lib/router.js'
import { SimpleContext, pickStrings } from './context.jsx'
import Scene from './scene/Scene.jsx'
import { sceneFor } from './scene/scenes.js'
import Aman from './screens/Aman.jsx'
import Breathe from './screens/Breathe.jsx'
import Danger from './screens/Danger.jsx'
import Help from './screens/Help.jsx'
import Home from './screens/Home.jsx'
import { Icon } from './ui.jsx'
import { SIMPLE_LANGS, SITE_LANG, canSpeak, speak, stop } from './voice.js'
import './simple.css'

/** Routes drawn by simple mode itself. Any other route shows the full-site page inside this shell. */
const SIMPLE_SCREENS = { '': Home, khatar: Danger, qrib: Help, tnffes: Breathe, aman: Aman }

const LANG_NAMES = { dar: 'الدارجة', ar: 'العربية', fr: 'Français', zgh: 'ⵜⴰⵎⴰⵣⵉⵖⵜ' }

const S = {
  dar: { home: 'الدار', voiceOn: 'الصوت خدام', voiceOff: 'الصوت مطفي', language: 'اللغة', exit: 'خرجي دغيا', noVoice: 'ما كاينش الصوت بهاد اللغة' },
  ar: { home: 'الرئيسية', voiceOn: 'الصوت مفعّل', voiceOff: 'الصوت متوقف', language: 'اللغة', exit: 'خروج سريع', noVoice: 'لا يتوفر صوت بهذه اللغة' },
  fr: { home: 'Accueil', voiceOn: 'Voix activée', voiceOff: 'Voix coupée', language: 'Langue', exit: 'Sortir vite', noVoice: 'Pas de voix dans cette langue' },
  zgh: { home: 'ⵜⴰⵙⵏⵓⴱⴳⵉⵜ', language: 'ⵜⵓⵜⵍⴰⵢⵜ', exit: 'ⴼⴼⵖ ⵖⵉⵍⵉⴳ', noVoice: 'ⵓⵔ ⵜⵍⵍⵉ ⵜⵎⵙⵍⵉⵜ' },
}

const readLang = () => {
  const saved = localStorage.getItem('jl.slang')
  return SIMPLE_LANGS.includes(saved) ? saved : 'dar'
}

export default function SimpleApp({ route, fullPage, onFull }) {
  const [lang, setLangState] = useState(readLang)
  const [voice, setVoiceState] = useState(() => localStorage.getItem('jl.voice') === '1')
  const [langsOpen, setLangsOpen] = useState(false)
  const s = pickStrings(S, lang)
  const Screen = Object.hasOwn(SIMPLE_SCREENS, route) ? SIMPLE_SCREENS[route] : null
  const voiceAvailable = canSpeak(lang)

  // Full-site pages opened from here (chat, numbers…) follow the chosen language, without saving it.

  // A screen may change its own background while open (e.g. the danger result moves from night to dawn).
  const [sceneOverride, setSceneOverride] = useState({ route, name: null })
  const sceneName = (sceneOverride.route === route && sceneOverride.name) || (Screen ? route : 'page')
  const setScene = useCallback((name) => setSceneOverride({ route, name }), [route])

  // Silence when leaving a screen.
  useEffect(() => () => stop(), [route])

  useEffect(
    () =>
      onNativeBack(() => {
        if (route === '') return false
        navigate('')
        return true
      }),
    [route],
  )

  const setLang = useCallback((next) => {
    setLangState(next)
    setLangsOpen(false)
    if (next === 'dar') localStorage.removeItem('jl.slang')
    else localStorage.setItem('jl.slang', next)
  }, [])

  const setVoice = useCallback((on) => {
    setVoiceState(on)
    if (on) localStorage.setItem('jl.voice', '1')
    else {
      localStorage.removeItem('jl.voice')
      stop()
    }
  }, [])

  const context = useMemo(
    () => ({
      lang,
      setLang,
      voice,
      setVoice,
      voiceAvailable,
      openFull: onFull,
      setScene,
      // Automatic speech: only when the voice is switched on.
      say: (texts, onEnd) => (voice ? speak(texts, lang, onEnd) : false),
      // Explicit speech (a speaker button was pressed): always.
      sayNow: (texts, onEnd) => speak(texts, lang, onEnd),
    }),
    [lang, setLang, voice, setVoice, voiceAvailable, onFull, setScene],
  )

  return (
    <SimpleContext.Provider value={context}>
      <div className="s-app s-has-scene" data-sky={sceneFor(sceneName).time} lang={lang === 'dar' ? 'ar-MA' : lang} dir={lang === 'fr' || lang === 'zgh' ? 'ltr' : 'rtl'}>
        <Scene name={sceneName} />
        <header className="s-bar">
          {route !== '' && (
            <a className="s-bar-button" href={href('')} aria-label={s.home}>
              <Icon name="home" />
            </a>
          )}
          {voiceAvailable && (
            <button type="button" className="s-bar-button" aria-pressed={voice} aria-label={voice ? s.voiceOn : s.voiceOff} onClick={() => setVoice(!voice)}>
              <Icon name={voice ? 'speaker' : 'speakerOff'} />
            </button>
          )}
          <button type="button" className="s-bar-button" aria-expanded={langsOpen} aria-controls="s-langs" onClick={() => setLangsOpen((o) => !o)}>
            <Icon name="globe" />
            <span>{LANG_NAMES[lang]}</span>
          </button>
          <span className="s-bar-spacer" />
          <button type="button" className="s-exit" onClick={quickExit}>
            <Icon name="exit" />
            {s.exit}
          </button>
        </header>

        <main id="main" tabIndex={-1} className="s-body" key={`${route}-${lang}`}>
          {langsOpen && (
            <div className="s-langs" id="s-langs" role="group" aria-label={s.language}>
              {SIMPLE_LANGS.map((code) => (
                <button key={code} type="button" lang={code === 'dar' ? 'ar-MA' : code} aria-pressed={lang === code} onClick={() => setLang(code)}>
                  {LANG_NAMES[code]}
                </button>
              ))}
            </div>
          )}
          {!voiceAvailable && lang === 'zgh' && <p className="s-note">{s.noVoice}</p>}
          {Screen ? (
            <Screen />
          ) : (
            <div className="s-page" lang={SITE_LANG[lang]} dir={SITE_LANG[lang] === 'ar' ? 'rtl' : 'ltr'}>
              <I18nScope lang={SITE_LANG[lang]}>{fullPage}</I18nScope>
            </div>
          )}
        </main>
      </div>
    </SimpleContext.Provider>
  )
}
