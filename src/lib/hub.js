// Shared by the browser and the server (Stories & Solutions).

export const STORY_CATEGORIES = ['psychological', 'physical', 'sexual', 'economic', 'harassment', 'cyber', 'control', 'other']
export const STORY_KINDS = ['found', 'seeking', 'helping']
export const STORY_CODE_LENGTH = 12
export const STORY_RECOVERY_WORD_COUNT = 9
export const STORY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Return the full lookup key, never a prefix. Older receipts have 16 symbols. */
export function normalizeStoryCode(value) {
  if (typeof value !== 'string') return null
  const code = value.replace(/[\s\u2010\u2011-]/g, '')
    .replace(/[٠-٩۰-۹]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10))
    .toUpperCase()
  if (/^[A-Z0-9]{16}$/.test(code)) return code
  return code.length === STORY_CODE_LENGTH && [...code].every((c) => STORY_CODE_ALPHABET.includes(c)) ? code : null
}

export const EXPERT_CATEGORIES = ['psychologist', 'doctor', 'lawyer', 'social', 'association', 'cyber', 'other']
export const CONTRIBUTION_TYPES = ['solution', 'plan', 'resource', 'video']
export const RESOURCE_KINDS = ['article', 'checklist', 'guide', 'rights', 'digital', 'health']
export const REPORT_REASONS = ['identifying', 'unsafe', 'incorrect', 'other']

// Every box must be ticked by a human before anything is published.
export const STORY_CHECKS = ['consent', 'identity', 'metadata']
export const CONTRIBUTION_CHECKS = ['general', 'references', 'safety']

const YOUTUBE_ID = /^[\w-]{11}$/

/**
 * Video trainings are YouTube videos published by verified experts. Only the 11-character
 * video id is kept, so no arbitrary URL ever ends up in a frame.
 */
export function youtubeId(input) {
  const value = String(input ?? '').trim()
  if (YOUTUBE_ID.test(value)) return value
  let url
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  const host = url.hostname.replace(/^(www|m)\./, '')
  let id = null
  if (host === 'youtu.be') id = url.pathname.slice(1)
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
    id = url.pathname === '/watch' ? url.searchParams.get('v') : (url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1] ?? null)
  return id && YOUTUBE_ID.test(id) ? id : null
}

export const youtubeWatchUrl = (id) => `https://www.youtube.com/watch?v=${id}`
// The privacy-enhanced domain: no YouTube cookies are set until she presses play inside the player.
export const youtubeEmbedUrl = (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`

export const LIMITS = {
  title: 120,
  text: 3000,
  field: 1000,
  solution: 1500,
  minTotal: 40,
  cTitle: 140,
  cSummary: 400,
  cBody: 8000,
  cField: 1500,
  steps: 15,
  stepText: 800,
  references: 10,
  bio: 800,
  qualifications: 600,
  areas: 8,
  verification: 600,
  password: 12,
}
