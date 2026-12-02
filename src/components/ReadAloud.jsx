import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { speechLang } from '../lib/locale.js'
import { inApp, post, setSpeechEndHandler } from '../lib/native.js'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
// Some browsers populate the voice list asynchronously after the first request.
synth?.getVoices()
let stopCurrent

function pickVoice(lang) {
  const voices = synth.getVoices().filter((v) => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang)
  return voices.find((v) => v.lang === `${lang}-MA`) ?? voices.find((v) => v.lang === speechLang[lang]) ?? voices[0]
}

const readable = 'h1, h2, h3, p, li, dt, dd, legend, summary, blockquote, figcaption, [data-read-actions] :is(a[href], button)'
const skip = '[data-no-read], .no-print, [aria-hidden="true"], [hidden], .visually-hidden, input, textarea, select, script, style'

/** Group visible words by their nearest reading block so nested labels are spoken once, in order. */
function readableChunks(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const blocks = []
  let previous
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim()
    const el = node.parentElement
    if (!text || el.closest(skip) || el.closest('details:not([open]) > :not(summary)')) continue
    const block = el.closest(readable)
    if (!block || !root.contains(block) || !el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') continue
    if (block !== previous) blocks.push([])
    blocks.at(-1).push(text)
    previous = block
  }
  return blocks.flatMap((words) => words.join(' ').replace(/\s+/g, ' ').replace(/([.!?؟…])\s+/g, '$1\n').split('\n'))
}

export default function ReadAloud({ sectionTitle }) {
  const { t, lang, reading } = useI18n()
  const [state, setState] = useState('idle')
  const ownStop = useRef(null)
  useEffect(() => () => ownStop.current?.(), [reading])

  // The Android app's WebView has no speech engine: the app speaks for it (lib/native.js).
  if (!inApp() && (!synth || typeof window.SpeechSynthesisUtterance === 'undefined')) return null

  const start = (event) => {
    stopCurrent?.()
    const root = event.currentTarget.closest(sectionTitle ? 'section, aside, details' : 'main')
    const chunks = root ? readableChunks(root) : []
    if (!chunks.length) return setState('failed')
    const native = inApp()
    const voice = native ? null : pickVoice(lang)
    if (!native && !voice) return setState('noVoice')

    // Both engines have one queue. Only its owner may stop it or report its completion.
    const finish = (nextState) => {
      if (stopCurrent !== stop) return
      stopCurrent = null
      ownStop.current = null
      if (native) setSpeechEndHandler(undefined)
      root.removeEventListener('toggle', onToggle)
      window.removeEventListener('pagehide', stop)
      setState(nextState)
    }
    function stop() {
      if (stopCurrent !== stop) return
      finish('idle')
      if (native) post({ type: 'stop' })
      else synth.cancel()
    }
    function onToggle() {
      if (!root.open) stop()
    }
    stopCurrent = stop
    ownStop.current = stop
    if (root.tagName === 'DETAILS') root.addEventListener('toggle', onToggle)
    window.addEventListener('pagehide', stop)
    setState('speaking')
    if (native) {
      setSpeechEndHandler(() => finish('idle'))
      chunks.forEach((text, i) => post({ type: 'speak', text, lang: speechLang[lang], queue: i > 0 }))
      return
    }
    chunks.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = voice.lang
      u.voice = voice
      u.rate = 0.95
      if (i === chunks.length - 1) u.onend = () => finish('idle')
      u.onerror = (e) => {
        if (stopCurrent !== stop) return
        finish(e.error === 'interrupted' || e.error === 'canceled' ? 'idle' : 'failed')
        synth.cancel()
      }
      synth.speak(u)
    })
  }

  const speaking = state === 'speaking'
  return (
    <div className={`read-aloud no-print${sectionTitle ? ' read-section' : ''}`} data-no-read>
      <button type="button" className="tool read-aloud-button" aria-pressed={speaking} onClick={speaking ? () => ownStop.current?.() : start}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          {speaking ? (
            <rect x="4" y="4" width="8" height="8" fill="currentColor" />
          ) : (
            <path d="M2 6h3l4-3v10L5 10H2zM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" fill="none" stroke="currentColor" strokeWidth="1.3" />
          )}
        </svg>
        {speaking ? t.readAloud.stop : sectionTitle ? t.readAloud.section : t.readAloud.start}
        {sectionTitle && <span className="visually-hidden">: {sectionTitle}</span>}
      </button>
      {(state === 'noVoice' || state === 'failed') && <span className="hint" role="status">{t.readAloud[state]}</span>}
    </div>
  )
}
