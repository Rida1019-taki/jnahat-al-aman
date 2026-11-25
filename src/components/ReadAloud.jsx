import { useEffect, useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { speechLang } from '../lib/locale.js'
import { inApp, post, setSpeechEndHandler } from '../lib/native.js'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined

function cancel() {
  if (inApp()) {
    setSpeechEndHandler(undefined)
    post({ type: 'stop' })
  } else synth?.cancel()
}

function pickVoice(lang) {
  const voices = synth.getVoices()
  return voices.find((v) => v.lang === `${lang}-MA`) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null
}

/** Visible text of <main>, split into short chunks: some engines stop after ~15 s per utterance. */
function readableChunks() {
  const main = document.querySelector('main')
  if (!main) return []
  const blocks = main.querySelectorAll('h1, h2, h3, p, li, dt, dd, legend, summary, blockquote')
  const seen = new Set()
  const chunks = []
  blocks.forEach((el) => {
    if (el.closest('[data-no-read], .no-print, [aria-hidden="true"]') || el.offsetParent === null) return
    // Skip containers whose text is already read through a child block.
    if ([...seen].some((parent) => parent.contains(el))) return
    seen.add(el)
    const text = el.innerText.replace(/\s+/g, ' ').trim()
    if (!text) return
    for (const sentence of text.match(/[^.!?؟…]+[.!?؟…]*/g) ?? [text]) {
      const s = sentence.trim()
      if (s) chunks.push(s)
    }
  })
  return chunks
}

/**
 * Reads the current page aloud with the device's own voices (no network).
 * About a third of Moroccan women cannot read (HCP, RGPH 2024).
 */
export default function ReadAloud() {
  const { t, lang } = useI18n()
  const [state, setState] = useState('idle')
  const [noVoice, setNoVoice] = useState(false)

  useEffect(() => () => cancel(), [])

  // The Android app's WebView has no speech engine: the app speaks for it (lib/native.js).
  if (!inApp() && (!synth || typeof window.SpeechSynthesisUtterance === 'undefined')) return null

  const stop = () => {
    cancel()
    setState('idle')
  }

  const start = () => {
    cancel()
    const chunks = readableChunks()
    if (chunks.length === 0) return
    if (inApp()) {
      setSpeechEndHandler(() => setState('idle'))
      chunks.forEach((text, i) => post({ type: 'speak', text, lang: speechLang[lang], queue: i > 0 }))
      setState('speaking')
      return
    }
    const voice = pickVoice(lang)
    setNoVoice(!voice)
    chunks.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = voice?.lang ?? speechLang[lang]
      if (voice) u.voice = voice
      u.rate = 0.95
      if (i === chunks.length - 1) u.onend = () => setState('idle')
      u.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') setState('idle')
      }
      synth.speak(u)
    })
    setState('speaking')
  }

  return (
    <div className="read-aloud no-print" data-no-read>
      <button type="button" className="tool read-aloud-button" aria-pressed={state === 'speaking'} onClick={state === 'speaking' ? stop : start}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          {state === 'speaking' ? (
            <rect x="4" y="4" width="8" height="8" fill="currentColor" />
          ) : (
            <path d="M2 6h3l4-3v10L5 10H2zM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" fill="none" stroke="currentColor" strokeWidth="1.3" />
          )}
        </svg>
        {state === 'speaking' ? t.readAloud.stop : t.readAloud.start}
      </button>
      {noVoice && <span className="hint">{t.readAloud.noVoice}</span>}
    </div>
  )
}
