import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, beforeEach, test } from 'node:test'
import { createApi } from './api.js'
import { bearer, call } from './test-utils.js'
import { base32Encode, totp, verifyTotp } from './totp.js'

// Every value below is synthetic and fictional.
const root = mkdtempSync(path.join(tmpdir(), 'jnahat-partners-'))
after(() => rmSync(root, { recursive: true, force: true }))

let api, n = 0, ip = 0
const ADMIN_KEY = 'synthetic-admin'

beforeEach(() => {
  api = createApi({ dataFile: path.join(root, `run${n++}`, 'stories.json'), adminToken: ADMIN_KEY, partner2fa: 'optional' })
})

const PROFILE = { name: 'Centre fictif', region: 'tanger-tetouan', city: 'tanger', services: ['listening', 'shelter'], languages: ['ar', 'fr'], phone: '0539000000', address: '1 rue fictive, Tanger', hasShelter: true }

async function admin() {
  const res = await call(api, 'POST', '/api/partners/login', { adminKey: ADMIN_KEY })
  assert.equal(res.status, 200)
  return bearer(res.body.token)
}

/** Registers an organisation (verified unless told otherwise) and returns its owner session. */
async function org(username, { type = 'center', profile = PROFILE, verify = true } = {}) {
  const reg = await call(api, 'POST', '/api/partners/register', { type, profile, legalId: 'Récépissé fictif 000', verification: 'Document fictif de test 0000', username, password: 'synthetic-password-123', displayName: `Resp ${username}` }, {}, `10.0.0.${++ip}`)
  assert.equal(reg.status, 202, JSON.stringify(reg.body))
  if (verify) {
    const a = await admin()
    const pending = (await call(api, 'GET', '/api/partners/admin/orgs?status=pending', null, a)).body.organisations
    const o = pending.find((x) => x.owner.username === username)
    assert.equal((await call(api, 'POST', `/api/partners/admin/orgs/${o.id}`, { action: 'verify' }, a)).body.status, 'active')
  }
  return login(username)
}

async function login(username, password = 'synthetic-password-123') {
  const res = await call(api, 'POST', '/api/partners/login', { username, password })
  assert.equal(res.status, 200, JSON.stringify(res.body))
  return bearer(res.body.token)
}

const refOf = async (token) => (await call(api, 'GET', '/api/partners/me', null, token)).body.org.ref
const REFERRAL = { services: ['shelter'], urgency: '48h', safeContact: 'via_referrer', language: 'ar', consent: true }

test('TOTP matches the RFC 6238 test vector and refuses replays', () => {
  const secret = base32Encode(Buffer.from('12345678901234567890'))
  assert.equal(totp(secret, 1), '287082')
  const step = verifyTotp(secret, totp(secret, 1000), -1, 1000 * 30_000)
  assert.equal(step, 1000)
  assert.equal(verifyTotp(secret, totp(secret, 1000), step, 1000 * 30_000), null, 'same code twice')
})

test('an organisation waits for verification; documents are erased after the decision', async () => {
  const token = await org('centre.a', { verify: false })
  assert.equal((await call(api, 'GET', '/api/partners/network', null, token)).body.error, 'org_not_verified')
  assert.equal((await call(api, 'GET', '/api/partners/directory')).body.organisations.length, 0)

  const a = await admin()
  const [pending] = (await call(api, 'GET', '/api/partners/admin/orgs', null, a)).body.organisations
  assert.equal(pending.verification, 'Document fictif de test 0000')
  await call(api, 'POST', `/api/partners/admin/orgs/${pending.id}`, { action: 'verify' }, a)
  const [active] = (await call(api, 'GET', '/api/partners/admin/orgs?status=active', null, a)).body.organisations
  assert.equal(active.verification, null)
  assert.equal((await call(api, 'GET', '/api/partners/network', null, token)).status, 200)
})

test('the public directory never shows a shelter address or availability; companies are not listed', async () => {
  const center = await org('centre.a')
  await org('societe.a', { type: 'company', profile: { name: 'Société fictive', region: 'rabat-kenitra' } })
  await call(api, 'PUT', '/api/partners/availability', { accepting: 'yes', places: 4 }, center)
  const list = (await call(api, 'GET', '/api/partners/directory')).body.organisations
  assert.equal(list.length, 1)
  assert.equal(list[0].address, '')
  assert.ok(!JSON.stringify(list).includes('rue fictive'))
  assert.ok(!('accepting' in list[0]) && !('places' in list[0]))
})

test('partners see availability only as a band; companies cannot refer or see the network', async () => {
  const a = await org('centre.a')
  const b = await org('asso.b', { type: 'association', profile: { ...PROFILE, name: 'Association fictive', hasShelter: false } })
  const company = await org('societe.c', { type: 'company', profile: { name: 'Société fictive', region: 'rabat-kenitra' } })
  await call(api, 'PUT', '/api/partners/availability', { accepting: 'limited', places: 4 }, a)
  const seen = (await call(api, 'GET', '/api/partners/network', null, b)).body.organisations
  assert.equal(seen[0].places, '3-5')
  assert.equal((await call(api, 'GET', '/api/partners/network', null, company)).body.error, 'not_available_for_org')
  assert.equal((await call(api, 'POST', '/api/partners/referrals', { ...REFERRAL, to: await refOf(a) }, company)).body.error, 'not_available_for_org')
  assert.equal((await call(api, 'PUT', '/api/partners/availability', { accepting: 'yes' }, company)).body.error, 'not_available_for_org')
})

test('referrals need consent, mask identifying details, and are visible only to the two organisations', async () => {
  const a = await org('centre.a')
  const b = await org('asso.b', { type: 'association' })
  const c = await org('hopital.c', { type: 'hospital' })
  const to = await refOf(b)
  assert.equal((await call(api, 'POST', '/api/partners/referrals', { ...REFERRAL, to, consent: false }, a)).body.error, 'consent_required')

  const sent = await call(api, 'POST', '/api/partners/referrals', { ...REFERRAL, to, note: 'Fictive : appeler au 0612345678 ou fictif@example.ma' }, a)
  assert.equal(sent.status, 201)
  const r = sent.body.referral
  assert.match(r.code, /^R-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  assert.ok(!r.note.includes('0612345678') && !r.note.includes('fictif@example.ma'))
  assert.deepEqual(r.consent.scope, ['shelter'])

  assert.equal((await call(api, 'GET', '/api/partners/referrals', null, b)).body.referrals.length, 1)
  assert.equal((await call(api, 'GET', '/api/partners/referrals', null, c)).body.referrals.length, 0)
  assert.equal((await call(api, 'POST', `/api/partners/referrals/${r.id}`, { action: 'accept' }, c)).status, 404, 'third party blocked')
  assert.equal((await call(api, 'POST', `/api/partners/referrals/${r.id}`, { action: 'accept' }, a)).status, 409, 'sender cannot accept')

  assert.equal((await call(api, 'POST', `/api/partners/referrals/${r.id}`, { action: 'accept' }, b)).body.referral.status, 'accepted')
  assert.equal((await call(api, 'POST', `/api/partners/referrals/${r.id}`, { action: 'close', outcome: 'supported' }, b)).body.referral.status, 'closed')
  const stats = (await call(api, 'GET', '/api/partners/stats', null, b)).body
  assert.equal(stats.months.at(-1).received, 1)
  assert.equal(stats.months.at(-1).closed, 1)

  // The platform admin verifies organisations but has no access to referrals.
  const adm = await admin()
  assert.equal((await call(api, 'GET', '/api/partners/referrals', null, adm)).status, 403)
  assert.ok(!JSON.stringify((await call(api, 'GET', '/api/partners/admin/audit', null, adm)).body).includes('shelter'))
})

test('team: temporary passwords must be changed; managers cannot manage managers; disabling ends sessions', async () => {
  const owner = await org('centre.a')
  const created = await call(api, 'POST', '/api/partners/team', { username: 'manager.a', displayName: 'Manager fictive', role: 'manager' }, owner)
  assert.equal(created.status, 201)
  const manager = await login('manager.a', created.body.temporaryPassword)
  assert.equal((await call(api, 'GET', '/api/partners/stats', null, manager)).body.error, 'setup_required')
  assert.equal((await call(api, 'POST', '/api/partners/password', { current: created.body.temporaryPassword, next: 'synthetic-new-password' }, manager)).status, 200)
  assert.equal((await call(api, 'GET', '/api/partners/stats', null, manager)).status, 200)

  assert.equal((await call(api, 'POST', '/api/partners/team', { username: 'manager.b', displayName: 'Autre', role: 'manager' }, manager)).status, 403)
  const staff = await call(api, 'POST', '/api/partners/team', { username: 'staff.a', displayName: 'Staff fictive', role: 'staff' }, manager)
  const staffToken = await login('staff.a', staff.body.temporaryPassword)
  await call(api, 'POST', '/api/partners/password', { current: staff.body.temporaryPassword, next: 'synthetic-new-password' }, staffToken)
  assert.equal((await call(api, 'GET', '/api/partners/team', null, staffToken)).status, 403)

  const users = (await call(api, 'GET', '/api/partners/team', null, owner)).body.users
  const ownerId = users.find((u) => u.role === 'owner').id
  assert.equal((await call(api, 'POST', `/api/partners/team/${ownerId}`, { action: 'disable' }, manager)).status, 403)
  await call(api, 'POST', `/api/partners/team/${staff.body.user.id}`, { action: 'disable' }, manager)
  assert.equal((await call(api, 'GET', '/api/partners/stats', null, staffToken)).status, 401)
  assert.ok(!JSON.stringify(users).includes('passHash'))
})

test('with mandatory 2FA, nothing is reachable before enrolment, and login then needs a code', async () => {
  api = createApi({ dataFile: path.join(root, `run${n++}`, 'stories.json'), adminToken: ADMIN_KEY })
  const token = await org('centre.a')
  assert.equal((await call(api, 'GET', '/api/partners/network', null, token)).body.error, 'setup_required')
  assert.equal((await call(api, 'GET', '/api/partners/me', null, token)).body.setup.twoFactor, true)
  const { secret } = (await call(api, 'POST', '/api/partners/totp/setup', null, token)).body
  assert.equal((await call(api, 'POST', '/api/partners/totp/enable', { code: '000000' }, token)).body.error, 'invalid_code')
  assert.equal((await call(api, 'POST', '/api/partners/totp/enable', { code: totp(secret) }, token)).status, 200)
  assert.equal((await call(api, 'GET', '/api/partners/network', null, token)).status, 200)

  const first = await call(api, 'POST', '/api/partners/login', { username: 'centre.a', password: 'synthetic-password-123' })
  assert.equal(first.body.step, 'totp')
  assert.equal(first.body.token, undefined)
  assert.equal((await call(api, 'POST', '/api/partners/login/totp', { ticket: first.body.ticket, code: '123456' })).status, 401)
  // The current code was already used to enable 2FA: the next step's code is needed.
  const next = totp(secret, Math.floor(Date.now() / 30_000) + 1)
  assert.equal((await call(api, 'POST', '/api/partners/login/totp', { ticket: first.body.ticket, code: next })).status, 200)
})

test('organisation content goes through moderation and is published under the organisation name', async () => {
  const token = await org('centre.a')
  const video = { type: 'video', video: 'https://youtu.be/dQw4w9WgXcQ', title: 'Vidéo fictive du centre', summary: 'Résumé fictif.', references: [{ title: 'OMS', url: 'https://www.who.int/' }], categories: ['cyber'] }
  assert.equal((await call(api, 'POST', '/api/partners/content', video, token)).status, 201)
  assert.equal((await call(api, 'GET', '/api/contributions')).body.contributions.length, 0, 'not public before review')
  const [queued] = (await call(api, 'GET', '/api/admin/contributions', null, bearer(ADMIN_KEY))).body.contributions
  assert.equal(queued.author.displayName, 'Centre fictif')
  await call(api, 'POST', `/api/admin/contributions/${queued.id}`, { action: 'approve', checks: { general: true, references: true, safety: true } }, bearer(ADMIN_KEY))
  const [pub] = (await call(api, 'GET', '/api/contributions?type=video')).body.contributions
  assert.equal(pub.author.displayName, 'Centre fictif')
  assert.equal(pub.author.org, 'center')

  // Suspending the organisation removes its content and its access.
  const a = await admin()
  const [o] = (await call(api, 'GET', '/api/partners/admin/orgs?status=active', null, a)).body.organisations
  await call(api, 'POST', `/api/partners/admin/orgs/${o.id}`, { action: 'suspend', message: 'Fictif' }, a)
  assert.equal((await call(api, 'GET', '/api/contributions')).body.contributions.length, 0)
  assert.equal((await call(api, 'GET', '/api/partners/me', null, token)).status, 401)
})
