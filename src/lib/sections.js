// Single source of truth for page order: the nav, the full-site menu and the
// "01, 02…" numbers in page headers all derive from it.

export const groups = [
  { id: 'start', routes: ['commencer', 'parler', 'urgences'] },
  { id: 'understand', routes: ['formes', 'comprendre', 'danger', 'droits'] },
  { id: 'protect', routes: ['plan', 'contacts', 'alerter', 'journal', 'numerique', 'formations', 'demarches', 'traces'] },
  { id: 'help', routes: ['aide', 'ecrire', 'sante', 'apres', 'mineures', 'proche'] },
  { id: 'stories', routes: ['histoires', 'partager', 'solutions'] },
  { id: 'care', routes: ['respirer'] },
]

/** Shown as tabs; everything else is one tap away in the "full site" menu. */
export const primary = ['', 'commencer', 'parler', 'urgences', 'danger', 'aide', 'histoires']

const order = ['', ...groups.flatMap((g) => g.routes)]

export const sectionIndex = (route) => String(order.indexOf(route === 'temoignages' ? 'histoires' : route)).padStart(2, '0')

/** Locale key for each route (t.nav[key]). */
export const navKey = {
  '': 'home',
  commencer: 'start',
  urgences: 'emergency',
  contacts: 'contacts',
  demarches: 'steps',
  sante: 'health',
  mineures: 'minors',
  comprendre: 'understand',
  formes: 'violenceTypes',
  danger: 'danger',
  droits: 'rights',
  plan: 'plan',
  alerter: 'alert',
  journal: 'journal',
  numerique: 'digital',
  formations: 'trainings',
  traces: 'traces',
  aide: 'help',
  ecrire: 'messages',
  parler: 'chat',
  apres: 'after',
  proche: 'ally',
  respirer: 'breathe',
  histoires: 'stories',
  partager: 'share',
  solutions: 'solutions',
  // Former address of the testimonies page, kept so old links still work.
  temoignages: 'stories',
}
