import { createContext, useContext, useEffect, useRef } from 'react'

export const SimpleContext = createContext(null)

/** { lang, setLang, voice, setVoice, say(texts, onEnd), sayNow(texts, onEnd), voiceAvailable } */
export const useSimple = () => useContext(SimpleContext)

/**
 * Screen strings are written as { dar: {...}, ar: {...}, fr: {...}, zgh: {...} }.
 * Missing keys fall back to Darija, so a partial translation never shows an empty button.
 */
export function pickStrings(dict, lang) {
  return { ...dict.dar, ...(dict[lang] ?? {}) }
}

/** Says the texts once when the screen opens (only if the voice is switched on). */
export function useAutoSay(texts) {
  const { say, lang, voice } = useSimple()
  const key = [texts].flat().join('|')
  const said = useRef('')
  useEffect(() => {
    const id = `${lang}:${voice}:${key}`
    if (!voice || said.current === id) return
    said.current = id
    say(texts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, lang, voice])
}
