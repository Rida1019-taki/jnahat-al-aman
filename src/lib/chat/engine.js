import { organizations } from '../../data/resources.js'
import { pick } from '../locale.js'
import { CITY_ALIASES, CITY_INTRO, CITY_NAMES, CITY_OUTRO, FALLBACK, INTENTS, MENU } from './knowledge.js'

const ARABIC = /[\u0600-\u06FF]/

/** Lowercase, strip accents and Arabic diacritics, unify letter variants, keep 3/7/9. */
export function normalize(text) {
  return ` ${String(text)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `
}

// Arabic keywords match inside words, because Darija glues prefixes (و، ف، ك، ب) to them.
// Latin keywords must match whole words, so "hi" does not match "this".
const contains = (haystack, needle) => (ARABIC.test(needle) ? haystack.includes(needle.trim()) : haystack.includes(needle))

const compiled = INTENTS.map((intent) => ({ ...intent, keys: intent.kw.map(normalize) }))
const cityKeys = Object.entries(CITY_ALIASES).map(([id, aliases]) => [id, aliases.map(normalize)])

const WORDS = {
  ar: ['salam', 'slm', 'ana', 'rani', 'wach', 'bghit', 'kifach', 'kifash', 'chno', 'achno', 'dyal', 'dyali', 'mn', 'had', 'hadi', 'hadchi', 'daba', 'bzaf', 'walakin', 'ila', 'ghadi', 'chi', 'fin', 'nta', 'nti', 'm3a', '3la', '3afak', 'kan', 'kay', 'ma', 'f', 'ach', 'mzyan', 'safi', 'rajli', 'mrati', 'labas', 'khassni', 'bach', 'wla'],
  en: ['i', 'my', 'me', 'the', 'is', 'he', 'she', 'what', 'how', 'help', 'husband', 'you', 'am', 'are', 'to', 'and', 'can', 'do', 'it', 'with', 'not', 'please', 'where', 'who', 'need', 'want', 'him', 'his'],
  fr: ['je', 'j', 'me', 'm', 'te', 't', 'ne', 'se', 'va', 'mon', 'ma', 'mes', 'il', 'elle', 'est', 'le', 'la', 'les', 'de', 'des', 'que', 'comment', 'aide', 'mari', 'tu', 'pas', 'et', 'un', 'une', 'suis', 'moi', 'avec', 'pour', 'ou', 'qui', 'quoi', 'veux', 'besoin', 'lui', 'au'],
}

/** "ar" (Darija, in either script), "fr" or "en"; falls back to the interface language. */
export function detectLang(text, fallback = 'fr') {
  if (ARABIC.test(text)) return 'ar'
  const tokens = normalize(text).trim().split(' ').filter(Boolean)
  if (tokens.length === 0) return fallback
  const score = { ar: 0, en: 0, fr: 0 }
  for (const token of tokens) {
    for (const lang of Object.keys(WORDS)) if (WORDS[lang].includes(token)) score[lang] += 1
    // Latin-letter Darija writes ع ح ق as 3 7 9 inside words ("3la", "n9tel", "7chouma").
    if (/[a-z][379]|[379][a-z]/.test(token)) score.ar += 2
  }
  const top = Math.max(...Object.values(score))
  if (top === 0) return fallback
  // On a tie, the interface language is the best guess.
  if (score[fallback] === top) return fallback
  return Object.keys(score).find((lang) => score[lang] === top)
}

export function matchIntents(text) {
  const norm = normalize(text)
  return compiled
    .map((intent) => {
      const hits = intent.keys.filter((k) => contains(norm, k))
      if (hits.length === 0) return null
      const longest = Math.max(...hits.map((h) => h.trim().length))
      return { intent, score: longest + hits.length * 3 + intent.priority / 5 }
    })
    .filter(Boolean)
    .sort((a, b) => Number(Boolean(b.intent.urgent)) - Number(Boolean(a.intent.urgent)) || b.score - a.score)
}

export function detectCity(text) {
  const norm = normalize(text)
  return cityKeys.find(([, keys]) => keys.some((k) => contains(norm, k)))?.[0] ?? null
}

function fromIntent(intent, lang, extraQuick = []) {
  return {
    intent: intent.id,
    lang,
    text: intent.answer[lang],
    urgent: Boolean(intent.urgent),
    calls: intent.calls ?? [],
    links: intent.links ?? [],
    quick: [...new Set([...extraQuick, ...(intent.quick ?? [])])].filter((id) => id !== intent.id).slice(0, 5),
    orgs: [],
  }
}

function cityAnswer(city, lang) {
  const name = CITY_NAMES[city][lang]
  const orgs = organizations.filter((o) => o.city === city).map((o) => ({ id: o.id, name: pick(o.name, lang), phone: o.phone, url: o.url }))
  return {
    intent: `city:${city}`,
    lang,
    text: `${CITY_INTRO[lang](name)}`,
    outro: CITY_OUTRO[lang],
    urgent: false,
    calls: ['8350'],
    links: ['aide'],
    quick: ['complaint', 'shelter', 'certificate'],
    orgs,
  }
}

export const intentById = (id) => INTENTS.find((i) => i.id === id)

/** Answer a topic chosen from the quick-reply chips. */
export function answerIntent(id, lang) {
  const intent = intentById(id)
  return intent ? fromIntent(intent, lang) : fallback(lang)
}

function fallback(lang) {
  return { intent: 'fallback', lang, text: FALLBACK[lang], urgent: false, calls: [], links: [], quick: MENU, orgs: [] }
}

/** Fully local: nothing leaves the device. */
export function respond(text, uiLang = 'fr') {
  const lang = detectLang(text, uiLang)
  const matches = matchIntents(text)
  const city = detectCity(text)
  const top = matches[0]?.intent

  // Danger always wins; anything else she mentioned is offered next.
  if (top?.urgent) {
    const others = matches.slice(1).map((m) => m.intent.id)
    return fromIntent(top, lang, others)
  }
  if (city) return cityAnswer(city, lang)
  if (top) return fromIntent(top, lang, matches.slice(1, 3).map((m) => m.intent.id))
  return fallback(lang)
}
