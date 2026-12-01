export const LANGS = ['fr', 'ar', 'en']

// Keep the established "ar" preference and API content code for Moroccan Arabic.
// The formal Arabic interface is a reading preference, not a new message language.
export const readingLanguages = { fr: 'Français', ar: 'الدارجة', fusha: 'العربية الفصحى', en: 'English' }
export const contentLanguage = (reading) => reading === 'fusha' ? 'ar' : reading

/** Data objects ({ fr, ar, en? }) fall back to French when a translation is missing. */
export const pick = (value, lang) => value[lang] ?? value.fr

export const dateLocale = { fr: 'fr-MA', ar: 'ar-MA', en: 'en-GB' }

export const speechLang = { fr: 'fr-FR', ar: 'ar-MA', en: 'en-GB' }
