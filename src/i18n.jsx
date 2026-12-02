import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { contentLanguage } from './lib/locale.js'
import { dictionaries } from './locales/public.js'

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
