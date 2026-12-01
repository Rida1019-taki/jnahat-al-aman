import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, beforeEach, test } from 'node:test'
import { createApi } from './api.js'
import { parseKey } from './messages.js'
import { bearer, call } from './test-utils.js'

// Every value below is synthetic and fictional, including the key.
const root = mkdtempSync(path.join(tmpdir(), 'jnahat-messages-'))
after(() => rmSync(root, { recursive: true, force: true }))

const KEY = 'a1'.repeat(32)
const ADMIN_KEY = 'synthetic-admin'
const ADMIN = bearer(ADMIN_KEY)
const HER = '10.9.9.9'
const PASSWORD = 'synthetic-password-123'
const PROFILE = { region: 'tanger-tetouan', city: 'tanger', services: ['listening', 'legal'], languages: ['ar', 'fr'], phone: '0539000000' }
let api, dataFile, n = 0, ip = 0

const make = (messagesKey = KEY) => createApi({ dataFile, adminToken: ADMIN_KEY, partner2fa: 'optional', messagesKey })
const storeFile = () => path.join(path.dirname(dataFile), 'messages.json')

beforeEach(() => {
  dataFile = path.join(root, `run${n++}`, 'stories.json')
  api = make()
})

/** A verified organisation, with messages switched on unless told otherwise. Returns its owner session. */
async function org(username, { type = 'association', on = true } = {}) {
  const profile = { ...PROFILE, name: `Organisation ${username}` }
  const reg = await call(api, 'POST', '/api/partners/register', { type, profile, legalId: 'Récépissé fictif 000', verification: 'Document fictif de test 0000', username, password: PASSWORD, displayName: `Resp ${username}` }, {}, `10.0.0.${++ip}`)
  assert.equal(reg.status, 202, JSON.stringify(reg.body))
  const admin = bearer((await call(api, 'POST', '/api/partners/login', { adminKey: ADMIN_KEY })).body.token)
  const pending = (await call(api, 'GET', '/api/partners/admin/orgs?status=pending', null, admin)).body.organisations
  await call(api, 'POST', `/api/partners/admin/orgs/${pending.find((o) => o.owner.username === username).id}`, { action: 'verify' }, admin)
  const token = bearer((await call(api, 'POST', '/api/partners/login', { username, password: PASSWORD })).body.token)
  if (on) assert.equal((await call(api, 'PUT', '/api/partners/messaging', { enabled: true }, token)).status, 200)
  return { token, ref: (await call(api, 'GET', '/api/partners/me', null, token)).body.org.ref }
}

async function expert(username, { verify = true, on = verify } = {}) {
  const reg = await call(api, 'POST', '/api/experts/register', { username, password: PASSWORD, displayName: `Me ${username}`, category: 'lawyer', bio: 'Profil fictif.', verification: 'Numéro d’ordre fictif 0000' }, {}, `10.1.0.${++ip}`)
  assert.equal(reg.status, 202, JSON.stringify(reg.body))
  const id = (await call(api, 'GET', '/api/admin/experts', null, ADMIN)).body.experts.find((e) => e.username === username).id
  if (verify) await call(api, 'POST', `/api/admin/experts/${id}`, { action: 'verify' }, ADMIN)
  const token = bearer((await call(api, 'POST', '/api/auth/login', { username, password: PASSWORD })).body.token)
  if (on) assert.equal((await call(api, 'PUT', '/api/pro/messaging', { enabled: true }, token)).status, 200)
  return { token, id, ref: (await call(api, 'GET', '/api/pro/me', null, token)).body.account.ref }
}

async function start(to, text = 'Bonjour, j’ai besoin de conseils. Mon numéro : 0612345678.') {
  const res = await call(api, 'POST', '/api/messages', { to, text, language: 'fr', consent: true }, {}, HER)
  assert.equal(res.status, 201, JSON.stringify(res.body))
  return res.body
}

const open = (code, from = HER) => call(api, 'POST', '/api/messages/open', { code }, {}, from)
const send = (code, text) => call(api, 'POST', '/api/messages/send', { code, text }, {}, HER)
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString()

test('messaging stays closed without a key, and a malformed key is refused', async () => {
  api = make('')
  assert.deepEqual((await call(api, 'GET', '/api/messages/status')).body, { open: false, retentionDays: 7 })
  assert.equal((await call(api, 'GET', '/api/messages/recipients')).body.error, 'messages_closed')
  assert.equal((await call(api, 'POST', '/api/messages', { consent: true, text: 'Bonjour' })).status, 503)
  const { token } = await org('asso.a', { on: false })
  assert.equal((await call(api, 'PUT', '/api/partners/messaging', { enabled: true }, token)).body.error, 'messages_closed')
  assert.equal((await call(api, 'GET', '/api/partners/messages', null, token)).body.error, 'messages_closed')

  assert.throws(() => parseKey('not-a-32-byte-key'), /32 bytes/)
  assert.equal(parseKey(Buffer.alloc(32, 7).toString('base64')).length, 32)
})

test('only verified organisations and experts who switched messages on are listed, never companies', async () => {
  const asso = await org('asso.a')
  await org('asso.b', { on: false })
  const company = await org('societe.a', { type: 'company', on: false })
  assert.equal((await call(api, 'PUT', '/api/partners/messaging', { enabled: true }, company.token)).body.error, 'not_available_for_org')
  const lawyer = await expert('expert.a')
  await expert('expert.b', { verify: false })

  const list = (await call(api, 'GET', '/api/messages/recipients')).body.recipients
  assert.deepEqual(list.map((r) => `${r.kind}:${r.ref}`).sort(), [`expert:${lawyer.ref}`, `org:${asso.ref}`])
  for (const r of list) {
    assert.ok(r.name && r.type)
    assert.equal(r.id, undefined)
    assert.equal(r.accepting, undefined)
  }
})

test('she must consent, and can only write to a recipient who accepts messages', async () => {
  const asso = await org('asso.a')
  const off = await org('asso.b', { on: false })
  const post = (body) => call(api, 'POST', '/api/messages', { text: 'Bonjour, une question.', ...body }, {}, HER)
  assert.equal((await post({ to: { kind: 'org', ref: asso.ref } })).body.error, 'consent_required')
  assert.equal((await post({ to: { kind: 'org', ref: off.ref }, consent: true })).body.error, 'invalid_recipient')
  assert.equal((await post({ to: { kind: 'expert', ref: asso.ref }, consent: true })).body.error, 'invalid_recipient')
  assert.equal((await post({ to: { kind: 'org', ref: asso.ref }, consent: true, text: ' ' })).body.error, 'empty_message')
})

test('her code is the only key: shown once, stored as a hash, and guessing gets blocked', async () => {
  const asso = await org('asso.a')
  const { code, conversation } = await start({ kind: 'org', ref: asso.ref })
  assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/)
  assert.equal(conversation.to.name, 'Organisation asso.a')
  assert.equal(conversation.status, 'open')
  // She may type it without dashes, in lower case.
  assert.equal((await open(code.replaceAll('-', '').toLowerCase())).status, 200)
  assert.ok(!readFileSync(storeFile(), 'utf8').includes(code.replaceAll('-', '')))

  for (let i = 0; i < 30; i++) assert.equal((await open('AAAA-BBBB-CCCC-DDDD', '10.6.6.6')).status, 404)
  // Past the limit, even the right code is refused there, so a guess can never be confirmed.
  assert.equal((await open(code, '10.6.6.6')).status, 429)
  assert.equal((await open(code)).status, 200)
})

test('only the recipient reads and answers; her details are masked and danger comes first', async () => {
  const asso = await org('asso.a')
  const other = await org('asso.b')
  const lawyer = await expert('expert.a')
  const { code } = await start({ kind: 'org', ref: asso.ref }, 'Il va me tuer. Appelle-moi au 0612345678 ou écris à fictive@example.ma')

  const [summary] = (await call(api, 'GET', '/api/partners/messages', null, asso.token)).body.conversations
  assert.match(summary.ref, /^M-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  assert.equal(summary.urgent, true)
  assert.equal(summary.unread, 1)
  // Another organisation or an expert gets the same answer as for a conversation that does not exist.
  assert.equal((await call(api, 'GET', `/api/partners/messages/${summary.id}`, null, other.token)).status, 404)
  assert.equal((await call(api, 'GET', `/api/pro/messages/${summary.id}`, null, lawyer.token)).status, 404)
  assert.equal((await call(api, 'GET', '/api/partners/messages', null, other.token)).body.conversations.length, 0)

  const read = (await call(api, 'GET', `/api/partners/messages/${summary.id}`, null, asso.token)).body.conversation
  assert.ok(!read.messages[0].text.includes('0612345678'))
  assert.ok(!read.messages[0].text.includes('fictive@example.ma'))
  const replied = await call(api, 'POST', `/api/partners/messages/${summary.id}`, { action: 'reply', text: 'Appelle le 19 maintenant. Notre ligne : 0539000000.' }, asso.token)
  assert.equal(replied.body.conversation.messages[1].by, 'Resp asso.a')

  const mine = (await open(code)).body.conversation
  assert.equal(mine.unread, 1)
  assert.deepEqual(mine.messages.map((m) => m.from), ['her', 'pro'])
  // She never sees which member of staff answered; the organisation's own number stays readable.
  assert.equal(mine.messages[1].by, undefined)
  assert.ok(mine.messages[1].text.includes('0539000000'))
  assert.equal((await open(code)).body.conversation.unread, 0)

  // The organisation's activity log keeps the case reference, never the text.
  const log = JSON.stringify((await call(api, 'GET', '/api/partners/audit', null, asso.token)).body.entries)
  assert.ok(log.includes('message_reply') && log.includes(summary.ref))
  assert.ok(!log.includes('Appelle le 19'))
  // The platform admin's view of that log leaves conversations out entirely.
  const admin = bearer((await call(api, 'POST', '/api/partners/login', { adminKey: ADMIN_KEY })).body.token)
  assert.ok(!JSON.stringify((await call(api, 'GET', '/api/partners/admin/audit', null, admin)).body.entries).includes(summary.ref))
})

test('staff can answer, but only owners and managers switch messages on or off', async () => {
  const asso = await org('asso.a')
  const created = await call(api, 'POST', '/api/partners/team', { username: 'staff.a', displayName: 'Staff fictive', role: 'staff' }, asso.token)
  const staff = bearer((await call(api, 'POST', '/api/partners/login', { username: 'staff.a', password: created.body.temporaryPassword })).body.token)
  await call(api, 'POST', '/api/partners/password', { current: created.body.temporaryPassword, next: 'synthetic-new-password' }, staff)

  await start({ kind: 'org', ref: asso.ref })
  const [c] = (await call(api, 'GET', '/api/partners/messages', null, staff)).body.conversations
  assert.equal((await call(api, 'POST', `/api/partners/messages/${c.id}`, { action: 'reply', text: 'Bonjour, je suis là.' }, staff)).status, 200)
  assert.equal((await call(api, 'PUT', '/api/partners/messaging', { enabled: false }, staff)).status, 403)

  // Switched off: no new conversation, but the current one goes on.
  await call(api, 'PUT', '/api/partners/messaging', { enabled: false }, asso.token)
  assert.equal((await call(api, 'GET', '/api/messages/recipients')).body.recipients.length, 0)
  assert.equal((await call(api, 'POST', `/api/partners/messages/${c.id}`, { action: 'reply', text: 'Toujours là.' }, staff)).status, 200)
})

test('a verified expert answers from her space; an unverified or suspended one cannot', async () => {
  const lawyer = await expert('expert.a')
  const { code } = await start({ kind: 'expert', ref: lawyer.ref }, 'Bonjour maître, une question sur le divorce.')
  const [c] = (await call(api, 'GET', '/api/pro/messages', null, lawyer.token)).body.conversations
  await call(api, 'POST', `/api/pro/messages/${c.id}`, { action: 'reply', text: 'Bonjour, je vous réponds ici.' }, lawyer.token)
  const mine = (await open(code)).body.conversation
  assert.equal(mine.to.kind, 'expert')
  assert.equal(mine.to.name, 'Me expert.a')
  assert.equal(mine.messages.at(-1).text, 'Bonjour, je vous réponds ici.')

  const pending = await expert('expert.b', { verify: false })
  assert.equal((await call(api, 'GET', '/api/pro/messages', null, pending.token)).body.error, 'not_verified')

  await call(api, 'POST', `/api/admin/experts/${lawyer.id}`, { action: 'suspend' }, ADMIN)
  assert.equal((await open(code)).body.conversation.to, null)
  assert.equal((await send(code, 'Vous êtes là ?')).body.error, 'recipient_unavailable')
})

test('texts are encrypted at rest; a closed conversation takes no new message; she can delete it', async () => {
  const asso = await org('asso.a')
  const { code } = await start({ kind: 'org', ref: asso.ref }, 'Texte fictif MARQUEUR-CHIFFRE')
  const raw = readFileSync(storeFile(), 'utf8')
  assert.ok(!raw.includes('MARQUEUR-CHIFFRE'))
  assert.match(JSON.parse(raw)[0].messages[0].body, /^[\w-]+\.[\w-]+\.[\w-]+$/)

  const [c] = (await call(api, 'GET', '/api/partners/messages', null, asso.token)).body.conversations
  const act = (body) => call(api, 'POST', `/api/partners/messages/${c.id}`, body, asso.token)
  assert.equal((await act({ action: 'close' })).body.conversation.status, 'closed')
  assert.equal((await send(code, 'Encore une question')).body.error, 'closed')
  assert.equal((await act({ action: 'reply', text: 'Réponse' })).body.error, 'closed')
  await act({ action: 'reopen' })
  assert.equal((await send(code, 'Encore une question')).status, 200)

  assert.equal((await call(api, 'POST', '/api/messages/delete', { code }, {}, HER)).status, 200)
  assert.equal((await open(code)).status, 404)
  assert.equal((await call(api, 'GET', `/api/partners/messages/${c.id}`, null, asso.token)).status, 404)
  assert.deepEqual(JSON.parse(readFileSync(storeFile(), 'utf8')), [])
})

test('a conversation is deleted seven days after its last message', async () => {
  const asso = await org('asso.a')
  const old = await start({ kind: 'org', ref: asso.ref })
  const recent = await start({ kind: 'org', ref: asso.ref })
  const list = JSON.parse(readFileSync(storeFile(), 'utf8'))
  list[0].lastAt = daysAgo(8)
  list[1].lastAt = daysAgo(6)
  writeFileSync(storeFile(), JSON.stringify(list))

  // A restarted server reads the file again and deletes what is past its date.
  api = make()
  assert.equal((await open(old.code)).status, 404)
  assert.equal((await open(recent.code)).status, 200)
  assert.equal(JSON.parse(readFileSync(storeFile(), 'utf8')).length, 1)
})

test('while messaging is closed, conversations are still deleted on time and she can delete hers', async () => {
  const asso = await org('asso.a')
  const old = await start({ kind: 'org', ref: asso.ref })
  const kept = await start({ kind: 'org', ref: asso.ref })
  const list = JSON.parse(readFileSync(storeFile(), 'utf8'))
  list[0].lastAt = daysAgo(8)
  writeFileSync(storeFile(), JSON.stringify(list))

  api = make('')
  const erase = (code) => call(api, 'POST', '/api/messages/delete', { code }, {}, HER)
  assert.equal((await erase(old.code)).status, 404)
  assert.equal(JSON.parse(readFileSync(storeFile(), 'utf8')).length, 1)
  assert.equal((await erase(kept.code)).status, 200)
  assert.deepEqual(JSON.parse(readFileSync(storeFile(), 'utf8')), [])
})

test('with a different key nothing is changed, she is told, and she can still delete', async () => {
  const asso = await org('asso.a')
  const { code } = await start({ kind: 'org', ref: asso.ref })
  const before = readFileSync(storeFile(), 'utf8')

  api = make('b2'.repeat(32))
  assert.equal((await open(code)).body.error, 'unreadable')
  assert.equal((await send(code, 'Encore une question')).body.error, 'unreadable')
  assert.equal(readFileSync(storeFile(), 'utf8'), before)
  assert.equal((await call(api, 'POST', '/api/messages/delete', { code }, {}, HER)).status, 200)
})

test('new conversations are capped per recipient, whatever address they come from', async () => {
  const asso = await org('asso.a')
  const post = (i) => call(api, 'POST', '/api/messages', { to: { kind: 'org', ref: asso.ref }, text: 'Message fictif', consent: true }, {}, `10.7.0.${i}`)
  for (let i = 0; i < 50; i++) assert.equal((await post(i)).status, 201)
  assert.equal((await post(50)).body.error, 'rate_limited')
})

test('an expert who can read messages is logged out after 15 idle minutes', async (t) => {
  const lawyer = await expert('expert.a')
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  t.mock.timers.tick(14 * 60 * 1000)
  assert.equal((await call(api, 'GET', '/api/pro/messages', null, lawyer.token)).status, 200)
  t.mock.timers.tick(16 * 60 * 1000)
  assert.equal((await call(api, 'GET', '/api/pro/messages', null, lawyer.token)).status, 401)
})
