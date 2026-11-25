import { post } from './native.js'

// A neutral page hosted by this site, so leaving never depends on a third party.
export const EXIT_URL = '/neutre.html'

export function quickExit() {
  try {
    window.speechSynthesis?.cancel()
    sessionStorage.clear()
  } catch {
    // Storage can be blocked; leaving matters more.
  }
  // Inside the Android app, the app wipes the WebView and closes itself.
  post({ type: 'exit' })
  window.location.replace(EXIT_URL)
}
