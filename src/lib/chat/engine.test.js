import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sourceById } from '../../data/credits.js'
import { EXPERT_CATEGORIES } from '../hub.js'
import { detectCity, detectLang, normalize, respond } from './engine.js'
import { INTENTS } from './knowledge.js'
import { INTENT_EXPERTS, INTENT_SOURCES } from './retrieve.js'

test('retrieval only points to existing topics, sources and expert categories', () => {
  const ids = new Set(INTENTS.map((i) => i.id))
  for (const [id, list] of Object.entries(INTENT_SOURCES)) {
    assert.ok(ids.has(id), `topic ${id}`)
    for (const s of list) assert.ok(sourceById(s), `${id}: source ${s}`)
  }
  for (const [id, list] of Object.entries(INTENT_EXPERTS)) {
    assert.ok(ids.has(id), `topic ${id}`)
    for (const c of list) assert.ok(EXPERT_CATEGORIES.includes(c), `${id}: category ${c}`)
  }
})

test('"safi" (okay, in Darija) is not taken for the city of Safi', () => {
  assert.equal(detectCity('safi chokran'), null)
  assert.equal(detectCity('ana f asfi'), 'safi')
  assert.equal(detectCity('fin kayn markaz f tanja'), 'tanger')
})

test('normalises accents and Arabic letter variants', () => {
  assert.equal(normalize('Égal à « Toi »').trim(), 'egal a toi')
  assert.equal(normalize('إِمْرَأَة').trim(), normalize('امراه').trim())
})

test('detects Darija in Arabic script and in Latin letters', () => {
  assert.equal(detectLang('راجلي كيضربني'), 'ar')
  assert.equal(detectLang('rajli kaydrbni 3afak 3awnini'), 'ar')
  assert.equal(detectLang('my husband hits me', 'fr'), 'en')
  assert.equal(detectLang('mon mari me frappe', 'en'), 'fr')
})

test('danger is detected in every language and always comes first', () => {
  for (const text of ['il va me tuer', 'he is going to kill me', 'غادي يقتلني', 'ghadi i9tlni']) {
    const r = respond(text, 'en')
    assert.equal(r.intent, 'emergency', text)
    assert.ok(r.calls.includes('19'))
  }
  assert.equal(respond('il va me tuer', 'en').lang, 'fr')
})

test('urgent answers still offer the other topics she mentioned', () => {
  const r = respond('il me frappe et il menace de publier mes photos')
  assert.equal(r.intent, 'emergency')
  assert.ok(r.quick.includes('cyber'))
})

test('answers in the language of the message, not the interface', () => {
  const r = respond('kifach ndir chikaya f lkomisariya', 'fr')
  assert.equal(r.intent, 'complaint')
  assert.equal(r.lang, 'ar')
})

test('a city name lists local organisations', () => {
  const r = respond('Je cherche une association à Marrakech')
  assert.equal(r.intent, 'city:marrakech')
  assert.ok(r.orgs.length > 0)
  assert.equal(respond('wach kayna chi jam3iya f kaza').intent, 'city:casablanca')
})

test('Latin keywords match whole words only', () => {
  assert.equal(respond('this is something else entirely').intent, 'fallback')
})
