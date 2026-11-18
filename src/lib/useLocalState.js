import { useEffect, useState } from 'react'

function read(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

/**
 * State that lives in memory by default and is written to this device only after the
 * user opts in ("remember"). Turning "remember" off deletes the stored copy at once.
 */
export function useLocalState(key, initial) {
  const [remember, setRemember] = useState(() => read(key) !== undefined)
  const [value, setValue] = useState(() => read(key) ?? (typeof initial === 'function' ? initial() : initial))

  useEffect(() => {
    try {
      if (remember) localStorage.setItem(key, JSON.stringify(value))
      else localStorage.removeItem(key)
    } catch {
      // Storage full or blocked: the data still works in memory for this visit.
    }
  }, [key, remember, value])

  return [value, setValue, remember, setRemember]
}
