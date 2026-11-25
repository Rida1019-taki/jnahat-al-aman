import { inApp, post, setSpeechEndHandler } from '../lib/native.js'

/** Simple-mode languages. Tamazight has no speech engine on phones: it is shown, not spoken. */
export const SIMPLE_LANGS = ['dar', 'ar', 'fr', 'zgh']
export const VOICE_LANG = { dar: 'ar-MA', ar: 'ar-MA', fr: 'fr-FR', zgh: null }
/** Language used for the full-site pages opened from simple mode. */
export const SITE_LANG = { dar: 'ar', ar: 'ar', fr: 'fr', zgh: 'ar' }

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined

export const canSpeak = (lang) => Boolean(VOICE_LANG[lang]) && (inApp() || (Boolean(synth) && typeof window.SpeechSynthesisUtterance !== 'undefined'))

function pickVoice(bcp) {
  const voices = synth.getVoices()
  const base = bcp.slice(0, 2)
  return voices.find((v) => v.lang === bcp) ?? voices.find((v) => v.lang.toLowerCase().startsWith(base)) ?? null
}

/** Short pieces: some engines stop after ~15 s per utterance. */
const split = (text) => (text.match(/[^.!?؟…\n]+[.!?؟…]*/g) ?? [text]).map((s) => s.trim()).filter(Boolean)

export function stop() {
  setSpeechEndHandler(undefined)
  if (inApp()) post({ type: 'stop' })
  else synth?.cancel()
}

/**
 * Speaks one text or a list of texts, replacing anything being said.
 * Returns false when no voice exists for this language. onEnd runs after the last piece.
 */
export function speak(texts, lang, onEnd) {
  const bcp = VOICE_LANG[lang]
  if (!canSpeak(lang)) return false
  const chunks = [texts].flat().filter(Boolean).flatMap(split)
  stop()
  if (chunks.length === 0) return true
  if (inApp()) {
    setSpeechEndHandler(onEnd)
    chunks.forEach((text, i) => post({ type: 'speak', text, lang: bcp, queue: i > 0 }))
    return true
  }
  const voice = pickVoice(bcp)
  chunks.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = voice?.lang ?? bcp
    if (voice) u.voice = voice
    u.rate = 0.9
    if (i === chunks.length - 1 && onEnd) u.onend = onEnd
    synth.speak(u)
  })
  return true
}
