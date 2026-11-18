// Retrieval for the optional AI mode: for each question, picks the verified passages, their
// sources, the organisations of the city she mentions and the verified experts who fit.
// The model only sees this context, and the same items are shown to her as real links,
// so the answer never depends on the model inventing a name, number or reference.
import { sourceById } from '../../data/credits.js'
import { organizations } from '../../data/resources.js'
import { detectCity, matchIntents } from './engine.js'

// Which verified sources back each topic of the knowledge base (ids from data/credits.js).
export const INTENT_SOURCES = {
  violence: ['hcp2019', 'law-mra'],
  psychological: ['hcp2019'],
  economic: ['law-mra'],
  sexual: ['who-2013', 'who-2014', 'who-ec'],
  harassment: ['law-mra'],
  cyber: ['eblagh', 'law-mra'],
  spyware: ['stalkerware'],
  law: ['law-lahfaia', 'law-mra'],
  complaint: ['law-mra', 'law-lahfaia'],
  certificate: ['sante-units'],
  protection: ['law-mra', 'hrw2018'],
  expelled: ['law-mra'],
  forcedMarriage: ['law-mra'],
  minor: ['unicef-protection', 'onde'],
  children: ['unicef-protection'],
  emergency: ['sante-ges'],
  numbers: ['sante-ges', 'press-8350', 'press-2511'],
  shelter: ['nomore', 'efi2025'],
  city: ['nomore', 'efi2025'],
  plan: ['myplan'],
  danger: ['campbell2003', 'glass2008'],
  evidence: ['law-mra'],
  privacy: ['cndp'],
}

// Which kind of verified professional can help with each topic.
export const INTENT_EXPERTS = {
  law: ['lawyer'],
  complaint: ['lawyer'],
  protection: ['lawyer'],
  expelled: ['lawyer', 'association'],
  divorce: ['lawyer'],
  forcedMarriage: ['lawyer', 'association'],
  harassment: ['lawyer'],
  economic: ['lawyer', 'social', 'association'],
  psychological: ['psychologist'],
  anxiety: ['psychologist'],
  notFault: ['psychologist'],
  selfharm: ['psychologist'],
  sexual: ['doctor', 'psychologist'],
  certificate: ['doctor'],
  cyber: ['cyber'],
  spyware: ['cyber'],
  privacy: ['cyber'],
  shelter: ['social', 'association'],
  children: ['social', 'association'],
}

const MAX_INTENTS = 3
const MAX_EXPERTS = 3
const MAX_ORGS = 6

/**
 * @param {string} text  her latest message (already redacted)
 * @param {{ experts?: Array<{ref, displayName, category}> }} options  verified, active experts only
 */
export function retrieve(text, { experts = [] } = {}) {
  const intents = matchIntents(text)
    .slice(0, MAX_INTENTS)
    .map((m) => m.intent)
  const ids = intents.map((i) => i.id)
  const city = detectCity(text)

  const sources = [...new Set(ids.flatMap((id) => INTENT_SOURCES[id] ?? []))]
    .map(sourceById)
    .filter(Boolean)
    .map((s) => ({ id: s.id, title: s.title, url: s.url, status: s.status }))

  const wanted = new Set(ids.flatMap((id) => INTENT_EXPERTS[id] ?? []))
  const matchedExperts = experts.filter((e) => wanted.has(e.category)).slice(0, MAX_EXPERTS)

  const orgs = (city ? organizations.filter((o) => o.city === city || !o.city) : organizations.filter((o) => !o.city))
    .slice(0, MAX_ORGS)
    .map((o) => ({ id: o.id, name: o.name, city: o.city, phone: o.phone ?? null, url: o.url ?? null, status: o.status }))

  return {
    intents: intents.map((i) => ({ id: i.id, title: i.title.en, answer: i.answer.en })),
    links: [...new Set(intents.flatMap((i) => i.links ?? []))].slice(0, 4),
    sources,
    experts: matchedExperts,
    orgs,
    city,
  }
}

/** The retrieved context, as a second system message for the model. */
export function contextMessage(found) {
  const parts = ['RETRIEVED FOR THIS QUESTION (use only this for facts; if it does not answer, say so and refer to 8350).']
  if (found.intents.length) parts.push(found.intents.map((i) => `## ${i.title}\n${i.answer}`).join('\n\n'))
  else parts.push('No matching verified passage. Do not answer legal or medical specifics; refer to 8350 or an association.')
  if (found.sources.length) parts.push(`SOURCES (the app shows them to her as links):\n${found.sources.map((s) => `- ${s.title} [${s.status}]`).join('\n')}`)
  if (found.orgs.length)
    parts.push(
      `ORGANISATIONS (shown to her with their verification status; mention them only by name):\n${found.orgs
        .map((o) => `- ${o.name.fr}${o.city ? ` (${o.city})` : ' (national)'}${o.status === 'review' ? ' [contact details to confirm]' : ''}`)
        .join('\n')}`,
    )
  if (found.experts.length)
    parts.push(
      `VERIFIED PROFESSIONALS ON JNAHAT (she can read their published answers; never invent others, never promise a consultation):\n${found.experts
        .map((e) => `- ${e.displayName} (${e.category})`)
        .join('\n')}`,
    )
  return parts.join('\n\n')
}
