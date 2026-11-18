// Decision tree for the "Where do I start?" journey (#/commencer).
// A node asks a question; an option leads to another node or to a path of pages.
// Labels live in the locales under t.journey (nodes, options, why).

export const JOURNEY = {
  root: { options: ['danger', 'understand', 'rights', 'help'] },
  rights: { options: ['complaint', 'online', 'family', 'general'] },
  help: { options: ['me', 'friend', 'minor', 'health'] },
}

export const PATHS = {
  danger: ['urgences', 'contacts', 'alerter', 'plan', 'danger'],
  understand: ['comprendre', 'danger', 'parler', 'respirer'],
  complaint: ['droits', 'sante', 'journal', 'aide'],
  online: ['numerique', 'droits', 'contacts'],
  family: ['droits', 'parler', 'aide', 'plan'],
  general: ['droits', 'parler', 'demarches'],
  me: ['aide', 'parler', 'demarches', 'urgences'],
  friend: ['proche', 'urgences', 'aide'],
  minor: ['mineures', 'urgences'],
  health: ['sante', 'apres', 'aide'],
}

/** Where an option leads: another question, or a final path. */
export const next = (option) => (JOURNEY[option] ? { node: option } : { path: option })
