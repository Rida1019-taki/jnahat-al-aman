// Bridge to the Android app (jnahat_mobile, Flutter). Inside the app, a JavaScript channel named
// `JnahatNative` exists; in a normal browser it does not and every helper falls back to web APIs.
//
// Web → app (JSON strings posted on the channel):
//   { type: 'speak', text, lang, queue }   lang: BCP-47 ('ar-MA', 'fr-FR'); queue: add after current speech
//   { type: 'stop' }                       stop speaking
//   { type: 'locate' }                     ask for the device position (app handles the permission)
//   { type: 'exit' }                       quick exit: wipe the WebView and close the app
// App → web (calls on window.jnahatNative):
//   onSpeechEnd()                          the last queued utterance finished
//   onLocation({ lat, lng }) / onLocationError(reason)
// window.jnahatBack() is called by the app on the Android Back button; it returns true when handled.

const channel = () => (typeof window !== 'undefined' ? window.JnahatNative : undefined)

export const inApp = () => Boolean(channel())

const hooks = (typeof window !== 'undefined' && (window.jnahatNative ??= {})) || {}

export function post(message) {
  const c = channel()
  if (!c) return false
  c.postMessage(JSON.stringify(message))
  return true
}

/** Calls back once with { lat, lng } or null. Uses the app's location when inside the app. */
export function locate(callback) {
  let done = false
  const finish = (value) => {
    if (done) return
    done = true
    callback(value)
  }
  if (inApp()) {
    hooks.onLocation = (p) => finish(p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? { lat: p.lat, lng: p.lng } : null)
    hooks.onLocationError = () => finish(null)
    setTimeout(() => finish(null), 20000)
    post({ type: 'locate' })
    return
  }
  if (!navigator.geolocation) return finish(null)
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => finish({ lat: coords.latitude, lng: coords.longitude }),
    () => finish(null),
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
  )
}

export const setSpeechEndHandler = (fn) => {
  hooks.onSpeechEnd = fn
}

/** Registers the Android Back handler; returns an unregister function. */
export function onNativeBack(handler) {
  window.jnahatBack = handler
  return () => {
    if (window.jnahatBack === handler) delete window.jnahatBack
  }
}
