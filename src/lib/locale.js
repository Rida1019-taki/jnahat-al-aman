export const LANGS = ['fr', 'ar', 'en']

/** Data objects ({ fr, ar, en? }) fall back to French when a translation is missing. */
export const pick = (value, lang) => value[lang] ?? value.fr

export const dateLocale = { fr: 'fr-MA', ar: 'ar-MA', en: 'en-GB' }

export const speechLang = { fr: 'fr-FR', ar: 'ar-MA', en: 'en-GB' }
