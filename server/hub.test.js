import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, beforeEach, test } from 'node:test'
import { createApi } from './api.js'
import { bearer, call } from './test-utils.js'

// Every value below is synthetic and fictional.
const root = mkdtempSync(path.join(tmpdir(), 'jnahat-hub-'))
after(() => rmSync(root, { recursive: true, force: true }))

let api, dir, n = 0
const ADMIN = bearer('synthetic-admin')
const STORY = {
  kind: 'seeking',
  category: 'psychological',
  title: 'Titre fictif',
  text: 'Récit fictif de test. Il me surveille, appelle-moi au 0612345678 ou écris à fictif@example.ma.',
  tried: 'J’ai parlé à une amie.',
  seeking: 'Savoir quoi faire.',
  consent: true,
}
const CONTRIB = {
  type: 'plan',
  title: 'Plan fictif de mise en sécurité',
  summary: 'Exemple fictif.',
  steps: [
    { title: 'Étape 1', text: 'Préparer ses papiers.' },
    { title: 'Étape 2', text: 'Contacter une association.' },
  ],
  urgent: 'En danger immédiat : 19 ou 177.',
  references: [{ title: 'OMS', url: 'https://www.who.int/' }],
  categories: ['psychological'],
}
const CHECKS = { consent: true, identity: true, metadata: true }
const C_CHECKS = { general: true, references: true, safety: true }

beforeEach(() => {
  dir = path.join(root, `run${n++}`)
  api = createApi({ dataFile: path.join(dir, 'stories.json'), adminToken: 'synthetic-admin', storiesOpen: true })
})

async function submit(body = STORY, ip) {
  const res = await call(api, 'POST', '/api/stories', body, {}, ip)
  assert.equal(res.status, 202)
  return res.body.code
}

async function pendingId() {
  return (await call(api, 'GET', '/api/admin/stories', null, ADMIN)).body.stories[0].id
}

async function publish(body = STORY) {
  const code = await submit(body)
  const id = await pendingId()
  assert.equal((await call(api, 'POST', `/api/admin/stories/${id}`, { action: 'approve', checks: CHECKS }, ADMIN)).status, 200)
  const [story] = (await call(api, 'GET', '/api/stories')).body.stories
  return { code, id, ref: story.ref }
}

async function expert(username = 'expert.fictive', verify = true) {
  const reg = await call(api, 'POST', '/api/experts/register', {
    username,
    password: 'synthetic-password-123',
    displayName: 'Dr Exemple Fictif',
    category: 'psychologist',
    bio: 'Profil fictif de test.',
    areas: ['trauma'],
    verification: 'Numéro d’ordre fictif 0000',
  })
  assert.equal(reg.status, 202)
  const login = await call(api, 'POST', '/api/auth/login', { username, password: 'synthetic-password-123' })
  assert.equal(login.status, 200)
  const id = (await call(api, 'GET', '/api/admin/experts', null, ADMIN)).body.experts.find((e) => e.username === username).id
  if (verify) assert.equal((await call(api, 'POST', `/api/admin/experts/${id}`, { action: 'verify' }, ADMIN)).body.status, 'active')
  return { token: bearer(login.body.token), id }
}

test('anonymous submission: identifying details are masked and nothing is published before review', async () => {
  const code = await submit()
  assert.match(code, /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){2}$/)
  assert.deepEqual((await call(api, 'GET', '/api/stories')).body.stories, [])
  const [pending] = (await call(api, 'GET', '/api/admin/stories', null, ADMIN)).body.stories
  assert.ok(!pending.text.includes('0612345678') && !pending.text.includes('fictif@example.ma'))
  assert.equal(pending.codeHash, undefined, 'the withdrawal code hash never leaves the server')
  const raw = readFileSync(path.join(dir, 'stories.json'), 'utf8')
  assert.ok(!raw.includes(code) && !raw.includes(code.replace(/-/g, '')), 'the code itself is never stored')
})

test('a complete legacy story code still works when submissions are closed, but its shorter prefix does not', async () => {
  await submit()
  const file = path.join(dir, 'stories.json')
  const [record] = JSON.parse(readFileSync(file, 'utf8'))
  record.codeHash = createHash('sha256').update('ABCD2345EFGH6789').digest('hex')
  writeFileSync(file, JSON.stringify([record]))
  const restored = createApi({ dataFile: file, storiesOpen: false })
  const status = (code) => call(restored, 'POST', '/api/stories/status', { code })
  assert.equal((await status('ABCD-2345-EFGH')).status, 404)
  const code = 'abcd ٢٣٤٥ efgh ۶۷۸۹'
  assert.equal((await status(code)).body.status, 'pending')
  const setup = await call(restored, 'POST', '/api/stories/recovery-phrase', { code, lang: 'ar' })
  assert.equal(setup.status, 200)
  assert.equal((await call(restored, 'POST', '/api/stories/update', { ...STORY, code })).status, 200)
  assert.equal((await call(restored, 'POST', '/api/stories/withdraw', { code })).body.status, 'withdrawn')
  assert.equal((await status(code)).status, 404)
  assert.equal((await call(restored, 'POST', '/api/stories/recover', { phrase: setup.body.phrase })).status, 404)
})

test('only enrolled recovery words can replace the code, once, after the author confirms', async () => {
  const old = await submit()
  const route = (action, body) => call(api, 'POST', `/api/stories/${action}`, body)
  assert.equal((await route('status', { code: old })).body.recoveryEnabled, false)
  assert.equal((await route('recovery-phrase', { code: 'not-an-owner', lang: 'ar' })).status, 404)
  assert.equal((await route('recover', { phrase: 'a favourite flower' })).status, 404)
  const { phrase } = (await route('recovery-phrase', { code: old, lang: 'fr' })).body
  const typed = phrase.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replaceAll(' ', '  ')
  const { code: abandoned } = (await route('recover', { phrase: typed })).body
  const { code } = (await route('recover', { phrase: typed })).body
  assert.notEqual(code, old)
  assert.notEqual(code, abandoned)
  assert.equal((await route('recover/activate', { phrase, code: abandoned })).status, 404)
  assert.equal((await route('status', { code })).status, 404, 'a proposed code cannot open the draft')
  assert.equal((await route('status', { code: old })).status, 200, 'a lost preparation response does not lock the author out')
  const file = path.join(dir, 'stories.json')
  const raw = readFileSync(file, 'utf8')
  const [record] = JSON.parse(raw)
  const moderator = JSON.stringify((await call(api, 'GET', '/api/admin/stories', null, ADMIN)).body)
  for (const secret of [phrase, code, code.replaceAll('-', '')]) assert.ok(!raw.includes(secret))
  for (const hash of [record.codeHash, record.pendingCodeHash, record.recoveryHash]) {
    assert.match(hash, /^[a-f0-9]{64}$/)
    assert.ok(!moderator.includes(hash))
  }
  api = createApi({ dataFile: file, storiesOpen: false })
  const responses = await Promise.all([route('recover/activate', { phrase: typed, code }), route('recover/activate', { phrase: typed, code })])
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 404])
  assert.equal((await route('recover', { phrase })).status, 404)
  assert.equal((await route('withdraw', { code: old })).status, 404)
  const recovered = await route('status', { code })
  assert.equal(recovered.body.draft.title, STORY.title)
  assert.equal(recovered.body.recoveryEnabled, false)
})

test('replacing or disabling recovery revokes outstanding candidates without affecting other stories', async () => {
  const a = await submit()
  const b = await submit()
  const route = (action, body) => call(api, 'POST', `/api/stories/${action}`, body)
  const enroll = async (code, replace = false) => (await route('recovery-phrase', { code, lang: 'ar', replace })).body.phrase
  const first = await enroll(a)
  assert.equal((await route('recovery-phrase', { code: a, lang: 'ar' })).status, 409)
  const { code: stale } = (await route('recover', { phrase: first })).body
  const second = await enroll(a, true)
  assert.equal((await route('recover', { phrase: first })).status, 404)
  assert.equal((await route('recover/activate', { phrase: second, code: stale })).status, 404)
  const other = await enroll(b)
  const { code } = (await route('recover', { phrase: other })).body
  assert.equal((await route('recover/activate', { phrase: second, code })).status, 404)
  await route('recover', { phrase: second })
  assert.equal((await call(api, 'DELETE', '/api/stories/recovery-phrase', { code: a })).status, 200)
  assert.equal((await route('recover', { phrase: second })).status, 404)
  assert.equal((await route('recover/activate', { phrase: other, code })).status, 200)
  assert.equal((await route('status', { code: a })).status, 200)
})

test('unsuccessful recovery attempts count towards the same limit as tracking', async () => {
  const code = await submit()
  const { phrase } = (await call(api, 'POST', '/api/stories/recovery-phrase', { code, lang: 'en' })).body
  for (let i = 1; i < 30; i++) assert.equal((await call(api, 'POST', '/api/stories/recover', { phrase: '' })).status, 404)
  assert.equal((await call(api, 'POST', '/api/stories/recover', { phrase })).status, 429)
  assert.equal((await call(api, 'POST', '/api/stories/status', { code })).status, 429)
})

test('consent, type and category are mandatory', async () => {
  assert.equal((await call(api, 'POST', '/api/stories', { ...STORY, consent: false })).body.error, 'consent_required')
  assert.equal((await call(api, 'POST', '/api/stories', { ...STORY, kind: 'x' })).body.error, 'invalid_kind')
  assert.equal((await call(api, 'POST', '/api/stories', { ...STORY, category: 'x' })).body.error, 'invalid_category')
  assert.equal((await call(api, 'POST', '/api/stories', { ...STORY, text: 'court', tried: '', seeking: '' })).body.error, 'too_short')
})

test('moderators can request changes; the author sees the message, edits, and it goes back to review', async () => {
  const code = await submit()
  const id = await pendingId()
  assert.equal((await call(api, 'POST', `/api/admin/stories/${id}`, { action: 'changes', message: 'Retire le nom du quartier.' }, ADMIN)).body.status, 'changes')
  const status = (await call(api, 'POST', '/api/stories/status', { code })).body
  assert.equal(status.status, 'changes')
  assert.equal(status.message, 'Retire le nom du quartier.')
  assert.equal((await call(api, 'POST', '/api/stories/update', { ...STORY, code, text: 'Récit fictif modifié, sans détail qui permet de me reconnaître.' })).body.status, 'pending')
})

test('rejection deletes the text; withdrawal deletes it even after publication', async () => {
  await submit()
  const id = await pendingId()
  assert.equal((await call(api, 'POST', `/api/admin/stories/${id}`, { action: 'reject' }, ADMIN)).body.status, 'rejected')
  assert.ok(!readFileSync(path.join(dir, 'stories.json'), 'utf8').includes('Récit fictif'))

  const { code, ref } = await publish()
  assert.equal((await call(api, 'POST', '/api/stories/withdraw', { code })).body.status, 'withdrawn')
  assert.equal((await call(api, 'GET', `/api/stories/${ref}`)).status, 404)
  assert.equal((await call(api, 'POST', '/api/stories/status', { code })).status, 404)
})

test('pending stories and moderation are never reachable without the right role', async () => {
  await submit()
  for (const headers of [{}, bearer('wrong-token')]) {
    assert.equal((await call(api, 'GET', '/api/admin/stories', null, headers)).status, 401)
  }
  const { token } = await expert()
  assert.equal((await call(api, 'GET', '/api/admin/stories', null, token)).status, 403)
  assert.equal((await call(api, 'GET', '/api/admin/contributions', null, token)).status, 403)
  // Moderators cannot do administrator-only things.
  await call(api, 'POST', '/api/admin/accounts', { username: 'mod.fictif', password: 'synthetic-password-456' }, ADMIN)
  const mod = bearer((await call(api, 'POST', '/api/auth/login', { username: 'mod.fictif', password: 'synthetic-password-456' })).body.token)
  assert.equal((await call(api, 'GET', '/api/admin/stories', null, mod)).status, 200)
  assert.equal((await call(api, 'GET', '/api/admin/audit', null, mod)).status, 403)
  assert.equal((await call(api, 'POST', '/api/admin/accounts', { username: 'x.y.z', password: 'synthetic-password-789' }, mod)).status, 403)
})

test('experts cannot publish before verification; contributions need review; ownership is enforced', async () => {
  const pending = await expert('pending.fictive', false)
  assert.equal((await call(api, 'POST', '/api/pro/contributions', CONTRIB, pending.token)).body.error, 'not_verified')
  assert.deepEqual((await call(api, 'GET', '/api/experts')).body.experts, [])

  const { ref: storyRef } = await publish()
  const a = await expert('a.fictive')
  const created = await call(api, 'POST', '/api/pro/contributions', { ...CONTRIB, storyRefs: [storyRef] }, a.token)
  assert.equal(created.status, 201)
  assert.deepEqual((await call(api, 'GET', '/api/contributions')).body.contributions, [], 'not public before review')

  const b = await expert('b.fictive')
  assert.equal((await call(api, 'PUT', `/api/pro/contributions/${created.body.ref}`, CONTRIB, b.token)).status, 404, 'IDOR blocked')

  const [queued] = (await call(api, 'GET', '/api/admin/contributions', null, ADMIN)).body.contributions
  assert.equal((await call(api, 'POST', `/api/admin/contributions/${queued.id}`, { action: 'approve', checks: { general: true } }, ADMIN)).body.error, 'review_incomplete')
  assert.equal((await call(api, 'POST', `/api/admin/contributions/${queued.id}`, { action: 'approve', checks: C_CHECKS }, ADMIN)).body.status, 'approved')

  const detail = (await call(api, 'GET', `/api/stories/${storyRef}`)).body
  assert.equal(detail.linked.length, 1)
  assert.equal(detail.story.guidance, 1)
  assert.equal(detail.linked[0].author.verified, true)
})

test('suspending an expert ends her sessions and hides her contributions', async () => {
  const { token, id } = await expert()
  await call(api, 'POST', '/api/pro/contributions', CONTRIB, token)
  const [queued] = (await call(api, 'GET', '/api/admin/contributions', null, ADMIN)).body.contributions
  await call(api, 'POST', `/api/admin/contributions/${queued.id}`, { action: 'approve', checks: C_CHECKS }, ADMIN)
  assert.equal((await call(api, 'GET', '/api/contributions')).body.contributions.length, 1)

  await call(api, 'POST', `/api/admin/experts/${id}`, { action: 'suspend' }, ADMIN)
  assert.equal((await call(api, 'GET', '/api/pro/me', null, token)).status, 401)
  assert.equal((await call(api, 'GET', '/api/contributions')).body.contributions.length, 0)
  assert.equal((await call(api, 'POST', '/api/auth/login', { username: 'expert.fictive', password: 'synthetic-password-123' })).body.error, 'account_suspended')
})

test('public endpoints expose only allow-listed fields', async () => {
  const { id: storyId, ref } = await publish()
  const { token, id: expertId } = await expert()
  await call(api, 'POST', '/api/pro/contributions', { ...CONTRIB, storyRefs: [ref] }, token)
  const [queued] = (await call(api, 'GET', '/api/admin/contributions', null, ADMIN)).body.contributions
  await call(api, 'POST', `/api/admin/contributions/${queued.id}`, { action: 'approve', checks: C_CHECKS }, ADMIN)

  const pub = JSON.stringify([
    (await call(api, 'GET', '/api/stories')).body,
    (await call(api, 'GET', `/api/stories/${ref}`)).body,
    (await call(api, 'GET', '/api/contributions')).body,
    (await call(api, 'GET', '/api/experts')).body,
  ])
  for (const secret of [storyId, expertId, queued.id, 'expert.fictive', 'Numéro d’ordre', 'codeHash', 'passHash', 'notes', 'consent', 'scrypt']) {
    assert.ok(!pub.includes(secret), `public API leaks ${secret}`)
  }
})

test('video trainings keep only a YouTube id and need a summary', async () => {
  const { token } = await expert()
  const VIDEO = { ...CONTRIB, type: 'video', title: 'Formation vidéo fictive', summary: 'Résumé fictif.' }
  for (const video of ['https://evil.example/watch?v=dQw4w9WgXcQ', 'http://youtu.be/dQw4w9WgXcQ', 'javascript:alert(1)', 'https://www.youtube.com/watch?v=short', '']) {
    assert.equal((await call(api, 'POST', '/api/pro/contributions', { ...VIDEO, video }, token)).body.error, 'invalid_video', video)
  }
  assert.equal((await call(api, 'POST', '/api/pro/contributions', { ...VIDEO, summary: '', video: 'dQw4w9WgXcQ' }, token)).body.error, 'video_incomplete')
  for (const video of ['https://youtu.be/dQw4w9WgXcQ?t=3', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=x', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ']) {
    assert.equal((await call(api, 'POST', '/api/pro/contributions', { ...VIDEO, video }, token)).status, 201, video)
  }
  // Other types never carry a video.
  await call(api, 'POST', '/api/pro/contributions', { ...CONTRIB, video: 'dQw4w9WgXcQ' }, token)
  for (const c of (await call(api, 'GET', '/api/admin/contributions', null, ADMIN)).body.contributions) {
    await call(api, 'POST', `/api/admin/contributions/${c.id}`, { action: 'approve', checks: C_CHECKS }, ADMIN)
  }
  const videos = (await call(api, 'GET', '/api/contributions?type=video')).body.contributions
  assert.equal(videos.length, 3)
  assert.ok(videos.every((c) => c.video === 'dQw4w9WgXcQ'))
  assert.equal((await call(api, 'GET', '/api/contributions?type=plan')).body.contributions[0].video, null)
})

test('expert links must be https; scripts in text stay inert plain text', async () => {
  const { token } = await expert()
  for (const url of ['javascript:alert(1)', 'http://example.ma', 'data:text/html,x']) {
    assert.equal((await call(api, 'POST', '/api/pro/contributions', { ...CONTRIB, references: [{ title: 'x', url }] }, token)).body.error, 'invalid_reference')
  }
  await submit({ ...STORY, title: '<img src=x onerror=alert(1)>' })
  const [p] = (await call(api, 'GET', '/api/admin/stories', null, ADMIN)).body.stories
  // Stored as text and rendered by React as text (never as HTML).
  assert.equal(p.title, '<img src=x onerror=alert(1)>')
  assert.equal(typeof p.title, 'string')
})

test('submissions and logins are rate limited', async () => {
  for (let i = 0; i < 3; i++) await submit(STORY, '10.0.0.1')
  assert.equal((await call(api, 'POST', '/api/stories', STORY, {}, '10.0.0.1')).status, 429)
  assert.equal((await call(api, 'POST', '/api/stories', STORY, {}, '10.0.0.2')).status, 202)

  let last
  for (let i = 0; i < 9; i++) last = await call(api, 'POST', '/api/auth/login', { username: 'nobody', password: 'wrong-password-xx' }, {}, `10.1.0.${i}`)
  assert.equal(last.status, 429)
})

test('the audit trail records actions without any story content', async () => {
  await publish()
  const events = (await call(api, 'GET', '/api/admin/audit', null, ADMIN)).body.events
  assert.equal(events[0].action, 'approve')
  assert.ok(!JSON.stringify(events).includes('Récit fictif'))
  assert.deepEqual(Object.keys(events[0]).sort(), ['action', 'actor', 'at', 'role', 'target', 'type'])
})

test('passwords are stored hashed, never in clear', async () => {
  await expert()
  const raw = readFileSync(path.join(dir, 'accounts.json'), 'utf8')
  assert.ok(!raw.includes('synthetic-password-123'))
  assert.match(raw, /scrypt\$/)
  assert.ok(!raw.includes('Numéro d’ordre'), 'verification details are erased once verified')
})

test('reports are accepted only for published content and reach moderators', async () => {
  const { ref } = await publish()
  assert.equal((await call(api, 'POST', '/api/reports', { type: 'story', ref, reason: 'identifying' })).status, 202)
  assert.equal((await call(api, 'POST', '/api/reports', { type: 'story', ref: 'doesnotexist', reason: 'other' })).status, 404)
  const [r] = (await call(api, 'GET', '/api/admin/reports', null, ADMIN)).body.reports
  assert.equal(r.reason, 'identifying')
  assert.equal((await call(api, 'POST', `/api/admin/reports/${r.id}`, { action: 'close' }, ADMIN)).body.status, 'closed')
})
