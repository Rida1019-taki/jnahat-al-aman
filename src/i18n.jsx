import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import ar from './locales/ar.js'
import en from './locales/en.js'
import fr from './locales/fr.js'
import hubAr from './locales/hub.ar.js'
import hubEn from './locales/hub.en.js'
import hubFr from './locales/hub.fr.js'
import { withHub } from './locales/merge.js'

const dictionaries = { fr: withHub(fr, hubFr), ar: withHub(ar, hubAr), en: withHub(en, hubEn) }
const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('jl.lang')
    return saved && Object.hasOwn(dictionaries, saved) ? saved : 'fr'
  })

  useEffect(() => {
    if (lang !== 'fr') localStorage.setItem('jl.lang', lang)
    else localStorage.removeItem('jl.lang')
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const value = useMemo(() => ({ lang, setLang, t: dictionaries[lang] }), [lang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

/** Shows children in another language without changing or saving the site language (used by simple mode). */
export function I18nScope({ lang, children }) {
  const parent = useContext(I18nContext)
  const value = useMemo(() => ({ ...parent, lang, t: dictionaries[lang] }), [parent, lang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export const useI18n = () => useContext(I18nContext)
