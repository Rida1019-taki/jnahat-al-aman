const FLAG = 'jl.offline'
export const offlineSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && globalThis.isSecureContext

export const offlineEnabled = () => {
  try {
    return localStorage.getItem(FLAG) === '1'
  } catch {
    return false
  }
}

/** Registers the worker; its install step caches the whole app (see src/sw.js). */
export async function enableOffline() {
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  localStorage.setItem(FLAG, '1')
  return reg
}

export async function disableOffline() {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations()
    regs.forEach((r) => r.active?.postMessage({ type: 'disable' }))
    await Promise.all(regs.map((r) => r.unregister()))
  }
  if ('caches' in globalThis) {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k.startsWith('jl-')).map((k) => caches.delete(k)))
  }
  try {
    localStorage.removeItem(FLAG)
  } catch {
    // Nothing stored if storage is blocked.
  }
}

/**
 * Calls onUpdate(apply) when a new version has been downloaded and is waiting.
 * Nothing changes until the user calls apply().
 */
export function watchForUpdate(onUpdate) {
  if (!offlineEnabled() || !offlineSupported()) return () => {}
  let stopped = false
  const offer = (reg) => {
    if (stopped || !reg.waiting || !navigator.serviceWorker.controller) return
    onUpdate(() => {
      navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
      reg.waiting.postMessage({ type: 'skipWaiting' })
    })
  }
  navigator.serviceWorker.getRegistration().then((reg) => {
    if (!reg || stopped) return
    offer(reg)
    reg.addEventListener('updatefound', () => {
      reg.installing?.addEventListener('statechange', () => offer(reg))
    })
    reg.update().catch(() => {})
  })
  return () => {
    stopped = true
  }
}

/** Every localStorage key this app may write. Used by the deletion page. */
export const LOCAL_KEYS = ['jl.lang', 'jl.discreet', 'jl.night', 'jl.plan', 'jl.planvault', 'jl.vault', 'jl.contacts', 'jl.steps', 'jl.sos', 'jl.offline', 'jl.impact', 'jl.mode', 'jl.slang', 'jl.voice']

/**
 * Deletes the data this application stored on this device: journal, plan, contacts,
 * checklist, settings and the offline copy. It cannot touch the browser history.
 */
export async function wipeLocalData() {
  await disableOffline().catch(() => {})
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('jl.'))
      .forEach((k) => localStorage.removeItem(k))
    sessionStorage.clear()
  } catch {
    // Storage may be blocked; nothing to wipe then.
  }
}
