// Privacy-preserving impact indicators, shared by the browser and the server.
// Only these event names exist. Nothing else is ever sent: no page address, no identifier,
// no time of day. The server keeps one counter per day and per event.

export const IMPACT_EVENTS = ['awareness', 'directory', 'call', 'referral', 'feedback_useful', 'feedback_hard', 'feedback_a11y']

/** Pages counted as "awareness information" when visited (category only, never the page). */
export const AWARENESS_ROUTES = ['comprendre', 'danger', 'droits', 'numerique', 'formations', 'sante', 'apres', 'mineures', 'proche']

const CONSENT_KEY = 'jl.impact'

export function hasConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) === '1'
  } catch {
    return false
  }
}

export function setConsent(on) {
  try {
    if (on) localStorage.setItem(CONSENT_KEY, '1')
    else localStorage.removeItem(CONSENT_KEY)
  } catch {
    // Storage blocked: nothing is counted then.
  }
}

/**
 * Counts one event, only if she opted in (feedback is sent when she taps it: that tap is the consent).
 * Fire-and-forget: a failure is silent and never retried or queued.
 */
export function track(event, { explicit = false } = {}) {
  if (!IMPACT_EVENTS.includes(event) || (!explicit && !hasConsent())) return
  try {
    fetch('/api/impact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event }), keepalive: true }).catch(() => {})
  } catch {
    // Offline or blocked: not counted.
  }
}
