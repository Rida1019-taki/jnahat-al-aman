import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import ar from './locales/ar.js'
import en from './locales/en.js'
import fr from './locales/fr.js'
import formal from './locales/fusha.js'
import hubAr from './locales/hub.ar.js'
import hubEn from './locales/hub.en.js'
import hubFr from './locales/hub.fr.js'
import { withHub } from './locales/merge.js'
import { contentLanguage } from './lib/locale.js'

const dictionaries = { fr: withHub(fr, hubFr), ar: withHub(ar, hubAr), fusha: formal, en: withHub(en, hubEn) }
const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [reading, setReading] = useState(() => {
    const saved = localStorage.getItem('jl.lang')
    return saved && Object.hasOwn(dictionaries, saved) ? saved : 'fr'
  })

  const lang = contentLanguage(reading)
  useEffect(() => {
    if (reading !== 'fr') localStorage.setItem('jl.lang', reading)
    else localStorage.removeItem('jl.lang')
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang, reading])

  const value = useMemo(() => ({ lang, reading, setReading, t: dictionaries[reading] }), [lang, reading])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export const useI18n = () => useContext(I18nContext)
