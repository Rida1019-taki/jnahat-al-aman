import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n.jsx'
import { dateLocale } from '../../lib/locale.js'

/** Loads data again whenever a dependency changes: { status: loading | ready | error, data, error }. */
export function useLoad(load, deps) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  useEffect(() => {
    let alive = true
    load()
      .then((data) => alive && setState({ status: 'ready', data, error: null }))
      .catch((error) => alive && setState({ status: 'error', data: null, error }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}

export function useDate() {
  const { lang } = useI18n()
  return (iso) => (iso ? new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'long' }).format(new Date(iso)) : '')
}
