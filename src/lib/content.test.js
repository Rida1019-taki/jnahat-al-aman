import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CLAIMS, claimStatus, sourceById, sources } from '../data/credits.js'
import { PATHS, JOURNEY } from '../data/journey.js'
import { violenceTypes } from '../data/violenceTypes.js'
import { hotlines, organizations, cities, regions, SERVICES, filterOrganizations, directionsUrl } from '../data/resources.js'
import { dictionaries } from '../locales/public.js'
import { groups, navKey, primary } from './sections.js'

const { fr, en, ar, fusha: formal } = dictionaries

/** Lists every structural difference between two locale objects. */
function diff(a, b, path = '') {
  if (typeof a !== typeof b) return [`type ${path}`]
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return [`length ${path}`]
    return a.flatMap((v, i) => diff(v, b[i], `${path}[${i}]`))
  }
  if (a && typeof a === 'object') {
    const missing = Object.keys(a).filter((k) => !(k in b)).map((k) => `missing ${path}.${k}`)
    const extra = Object.keys(b).filter((k) => !(k in a)).map((k) => `extra ${path}.${k}`)
    return [...missing, ...extra, ...Object.keys(a).filter((k) => k in b).flatMap((k) => diff(a[k], b[k], `${path}.${k}`))]
  }
  return []
}

test('Arabic and English have exactly the same texts as French', () => {
  assert.deepEqual(diff(fr, ar), [])
  assert.deepEqual(diff(fr, en), [])
  assert.deepEqual(diff(fr, formal), [])
})

test('every page in the navigation has a label in each language', () => {
  const routes = [...primary, ...groups.flatMap((g) => g.routes)]
  for (const t of [fr, ar, en]) {
    for (const route of routes) assert.ok(t.nav[navKey[route]], `nav label for "${route}"`)
    for (const g of groups) assert.ok(t.nav.groups[g.id], `group label ${g.id}`)
  }
})

test('every educational guide has localised content, reachable support and known references', () => {
  const menuRoutes = new Set(groups.flatMap((group) => group.routes))
  for (const t of [fr, ar, formal, en]) {
    assert.deepEqual(Object.keys(t.guide.topics).sort(), Object.keys(violenceTypes).sort())
    for (const [id, { routes, sources: refs }] of Object.entries(violenceTypes)) {
      const { signs, options, ...prose } = t.guide.topics[id]
      assert.ok(signs.length && options.length && [...signs, ...options, ...Object.values(prose)].every((text) => text.trim()), id)
      assert.ok(routes.length && routes.every((route) => menuRoutes.has(route) && t.nav[navKey[route]]), id)
      assert.ok(refs.length && refs.every(sourceById), id)
    }
  }
})

test('every journey step points to an existing page and has a reason', () => {
  for (const [path, routes] of Object.entries(PATHS)) {
    assert.ok(fr.journey.results[path], `result title for ${path}`)
    for (const route of routes) {
      assert.ok(navKey[route], `route ${route} exists`)
      assert.ok(fr.journey.why[route], `why for ${route}`)
    }
  }
  for (const node of Object.values(JOURNEY)) for (const option of node.options) assert.ok(fr.journey.options[option], option)
})

test('every emergency number has a purpose, a scope and a known source', () => {
  for (const h of hotlines) {
    assert.match(h.number, /^\d{2,4}$/)
    assert.ok(sourceById(h.source), `source for ${h.number}`)
    for (const t of [fr, ar, en]) {
      assert.ok(t.hotlines[h.id].purpose && t.hotlines[h.id].scope, `${h.id} details`)
    }
  }
})

test('sources are unique, use https and have a valid status; claims point to them', () => {
  assert.equal(new Set(sources.map((s) => s.id)).size, sources.length)
  for (const s of sources) {
    assert.match(s.url, /^https:\/\//)
    assert.ok(['verified', 'secondary', 'review'].includes(s.status))
  }
  for (const c of CLAIMS) {
    assert.ok(c.sources.every((id) => sourceById(id)), c.id)
    assert.ok(fr.credits.claims[c.id], `claim text ${c.id}`)
    assert.ok(claimStatus(c))
  }
})

test('every directory entry is sourced, dated and labelled in each language', () => {
  assert.equal(new Set(organizations.map((o) => o.id)).size, organizations.length)
  for (const o of organizations) {
    assert.ok(sourceById(o.source), `${o.id}: source`)
    assert.ok(['verified', 'directory', 'review'].includes(o.status), `${o.id}: status`)
    assert.match(o.checked, /^\d{4}-\d{2}$/, `${o.id}: checked`)
    assert.ok(o.services.length > 0 && o.services.every((s) => SERVICES.includes(s)), `${o.id}: services`)
    assert.ok(o.city === null || cities[o.city], `${o.id}: city`)
    if (o.phone) assert.match(o.phone, /^(\d{4}|0\d{9}|\+212\d{9})$/, `${o.id}: phone`)
    // Opening hours are only shown when read on the organisation's own or an official page.
    if (o.hours) assert.equal(o.status, 'verified', `${o.id}: hours need a verified source`)
    for (const t of [fr, ar, en]) {
      assert.ok(t.help.kinds[o.kind], `${o.id}: kind label`)
      if (o.city) assert.ok(t.help.cities[o.city] && t.help.regions[cities[o.city].region], `${o.id}: city/region label`)
    }
  }
  for (const t of [fr, ar, en]) for (const r of Object.keys(regions)) assert.ok(t.help.regionsShort[r], r)
})

test('directory filters keep national lines and match accents-insensitively', () => {
  const byId = (list) => list.map((o) => o.id)
  const tanger = byId(filterOrganizations(organizations, { region: 'tanger-tetouan' }))
  assert.ok(tanger.includes('unfm') && tanger.includes('tanger-center') && !tanger.includes('fes-center'))
  assert.ok(byId(filterOrganizations(organizations, { query: 'fes', label: (o) => `${o.name.fr} ${o.city === 'fes' ? 'Fès' : ''}` })).includes('fes-center'))
  const psy = filterOrganizations(organizations, { service: 'psychological' })
  assert.ok(psy.length > 0 && psy.every((o) => o.services.includes('psychological')))
  assert.equal(directionsUrl({ address: null }), null)
  assert.match(directionsUrl({ address: '1 rue X, Rabat' }), /^geo:0,0\?q=1%20rue%20X%2C%20Rabat$/)
})

test('no text promises that the app is undetectable or erases all traces', () => {
  const texts = JSON.stringify([fr, en]).toLowerCase()
  for (const phrase of ['effacer mes traces', 'tout effacer maintenant', 'sans traces sur nos serveurs', 'page de météo', 'erase all traces', 'clear my traces']) {
    assert.ok(!texts.includes(phrase), phrase)
  }
  // "Undetectable" may only appear in a negative sentence ("no site is undetectable").
  for (const m of texts.matchAll(/(.{0,30})(indétectable|undetectable)/g)) assert.match(m[1], /aucun|no |not /, m[0])
})
