import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import path from 'node:path'
import { promisify } from 'node:util'
import {
  CONTRIBUTION_CHECKS,
  CONTRIBUTION_TYPES,
  EXPERT_CATEGORIES,
  LIMITS,
  REPORT_REASONS,
  RESOURCE_KINDS,
  STORY_CATEGORIES,
  STORY_CHECKS,
  STORY_CODE_ALPHABET,
  STORY_CODE_LENGTH,
  STORY_KINDS,
  normalizeStoryCode,
  youtubeId,
} from '../src/lib/hub.js'
import { HttpError, cleanText, createLimiter, createStore, readJson, sanitizeStory, send } from './http.js'
import { MESSAGE_BODY_LIMIT } from './messages.js'
import { issueStoryPhrase, storyRecoveryHash } from './story-recovery.js'

const scryptAsync = promisify(scrypt)
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const SESSION_MS = 8 * HOUR
// Experts can read women's messages: as in the partner portal, their sessions end after 15 idle minutes.
const EXPERT_IDLE_MS = 15 * 60 * 1000
// Retention (see README): unreviewed submissions, closed reports and old audit events are purged.
const PENDING_DAYS = 90
const REPORT_DAYS = 90
const AUDIT_DAYS = 365
const AUDIT_MAX = 2000
const REJECTED_ACCOUNT_DAYS = 30

const ALIASES = ['Argan', 'Atlas', 'Zellige', 'Mimosa', 'Safran', 'Cèdre', 'Oasis', 'Jasmin', 'Grenade', 'Olivier', 'Rif', 'Sahel', 'Menthe', 'Nakhla', 'Amandier', 'Figuier']

const today = () => new Date().toISOString().slice(0, 10)
const sha256 = (s) => createHash('sha256').update(s).digest('hex')
const newRef = () => randomBytes(8).toString('base64url')
const daysSince = (date) => (Date.now() - new Date(date).getTime()) / DAY

/** Twelve base32 symbols give 60 random bits; reserve a distinct hash for each story. */
function issueStoryCode(stories) {
  let compact, codeHash
  do {
    compact = Array.from(randomBytes(STORY_CODE_LENGTH), (b) => STORY_CODE_ALPHABET[b % STORY_CODE_ALPHABET.length]).join('')
    codeHash = sha256(compact)
  } while (stories.some((s) => s.codeHash === codeHash || s.pendingCodeHash === codeHash))
  return { code: compact.match(/.{4}/g).join('-'), codeHash }
}

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await scryptAsync(password, salt, 64)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function checkPassword(password, stored) {
  const [, saltB64, keyB64] = String(stored ?? '').split('$')
  // Always run scrypt so unknown usernames take as long as wrong passwords.
  const salt = saltB64 ? Buffer.from(saltB64, 'base64') : randomBytes(16)
  const expected = keyB64 ? Buffer.from(keyB64, 'base64') : randomBytes(64)
  const key = await scryptAsync(String(password ?? ''), salt, 64)
  return Boolean(keyB64) && timingSafeEqual(key, expected)
}

const pick = (value, allowed) => (allowed.includes(value) ? value : null)
const text = (value, max) => cleanText(value, max)

function storyFields(body) {
  const kind = pick(body.kind, STORY_KINDS)
  const category = pick(body.category, STORY_CATEGORIES)
  if (!kind) throw new HttpError(422, 'invalid_kind')
  if (!category) throw new HttpError(422, 'invalid_category')
  const fields = {
    kind,
    category,
    title: sanitizeStory(body.title).replace(/\n/g, ' ').slice(0, LIMITS.title),
    text: sanitizeStory(body.text).slice(0, LIMITS.text),
    tried: sanitizeStory(body.tried).slice(0, LIMITS.field),
    seeking: sanitizeStory(body.seeking).slice(0, LIMITS.field),
    solution: sanitizeStory(body.solution).slice(0, LIMITS.solution),
  }
  const total = fields.text.length + fields.tried.length + fields.seeking.length + fields.solution.length
  if (total < LIMITS.minTotal) throw new HttpError(422, 'too_short')
  return fields
}

function references(list) {
  if (!Array.isArray(list)) return []
  return list.slice(0, LIMITS.references).map((r) => {
    const url = String(r?.url ?? '').trim()
    let parsed
    try {
      parsed = new URL(url)
    } catch {
      throw new HttpError(422, 'invalid_reference')
    }
    // Only https links: no javascript:, data: or plain http.
    if (parsed.protocol !== 'https:') throw new HttpError(422, 'invalid_reference')
    return { title: text(r?.title, 200) || parsed.hostname, url: parsed.href }
  })
}

function contributionFields(body) {
  const type = pick(body.type, CONTRIBUTION_TYPES)
  if (!type) throw new HttpError(422, 'invalid_type')
  const kind = type === 'resource' ? pick(body.kind, RESOURCE_KINDS) : null
  if (type === 'resource' && !kind) throw new HttpError(422, 'invalid_kind')
  const video = type === 'video' ? youtubeId(body.video) : null
  if (type === 'video' && !video) throw new HttpError(422, 'invalid_video')
  const steps = (Array.isArray(body.steps) ? body.steps : [])
    .slice(0, LIMITS.steps)
    .map((s) => ({ title: text(s?.title, LIMITS.cTitle), text: text(s?.text, LIMITS.stepText) }))
    .filter((s) => s.title || s.text)
  const fields = {
    type,
    kind,
    video,
    title: text(body.title, LIMITS.cTitle).replace(/\n/g, ' '),
    summary: text(body.summary, LIMITS.cSummary),
    body: text(body.body, LIMITS.cBody),
    steps,
    audience: text(body.audience, LIMITS.cField),
    precautions: text(body.precautions, LIMITS.cField),
    needs: text(body.needs, LIMITS.cField),
    urgent: text(body.urgent, LIMITS.cField),
    whenProfessional: text(body.whenProfessional, LIMITS.cField),
    references: references(body.references),
    categories: [...new Set((Array.isArray(body.categories) ? body.categories : []).filter((c) => STORY_CATEGORIES.includes(c)))],
    storyRefs: [...new Set((Array.isArray(body.storyRefs) ? body.storyRefs : []).map(String).filter((r) => /^[\w-]{6,20}$/.test(r)))].slice(0, 10),
  }
  if (fields.title.length < 5) throw new HttpError(422, 'invalid_title')
  if (fields.references.length === 0) throw new HttpError(422, 'references_required')
  if (type === 'plan' && (steps.length < 2 || !fields.urgent)) throw new HttpError(422, 'plan_incomplete')
  if (type === 'solution' && steps.length === 0 && !fields.body) throw new HttpError(422, 'solution_incomplete')
  if (type === 'resource' && !fields.body && steps.length === 0) throw new HttpError(422, 'resource_incomplete')
  // A video needs a written summary: what she will learn, before deciding to load it.
  if (type === 'video' && !fields.summary) throw new HttpError(422, 'video_incomplete')
  return fields
}

function profileFields(body) {
  const category = pick(body.category, EXPERT_CATEGORIES)
  if (!category) throw new HttpError(422, 'invalid_category')
  const displayName = text(body.displayName, 80).replace(/\n/g, ' ')
  if (displayName.length < 2) throw new HttpError(422, 'invalid_name')
  return {
    displayName,
    category,
    qualifications: text(body.qualifications, LIMITS.qualifications),
    bio: text(body.bio, LIMITS.bio),
    areas: [...new Set((Array.isArray(body.areas) ? body.areas : []).map((a) => text(a, 60).replace(/\n/g, ' ')).filter(Boolean))].slice(0, LIMITS.areas),
  }
}

// ---------- Public views: explicit allow-lists, so internal fields can never leak. ----------

const publicStory = (s, guidance = 0) => ({
  ref: s.ref,
  alias: s.alias,
  category: s.category,
  kind: s.kind,
  title: s.title,
  text: s.text,
  tried: s.tried,
  seeking: s.seeking,
  solution: s.solution,
  publishedAt: s.publishedAt,
  reviewed: true,
  guidance,
  ...(s.demo ? { demo: true } : {}),
})

const publicExpert = (a) => ({
  ref: a.ref,
  displayName: a.profile.displayName,
  category: a.profile.category,
  qualifications: a.profile.qualifications,
  bio: a.profile.bio,
  areas: a.profile.areas,
  verified: true,
  ...(a.demo ? { demo: true } : {}),
})

export function createHub({ dataFile, adminToken, storiesOpen, visitorOf, orgOf = async () => null, messages }) {
  const dir = path.dirname(dataFile)
  const base = path.basename(dataFile, '.json')
  const sibling = (name) => path.join(dir, base === 'stories' ? `${name}.json` : `${base}.${name}.json`)
  const stories = createStore(dataFile)
  const accounts = createStore(sibling('accounts'))
  const contributions = createStore(sibling('contributions'))
  const reports = createStore(sibling('reports'))
  const audit = createStore(sibling('audit'))

  const adminDigest = adminToken ? createHash('sha256').update(adminToken).digest() : null
  const sessions = new Map()
  const limits = {
    submit: createLimiter(3, HOUR),
    code: createLimiter(30, HOUR),
    report: createLimiter(10, HOUR),
    register: createLimiter(3, DAY),
    loginVisitor: createLimiter(20, 15 * 60 * 1000),
    loginUser: createLimiter(8, 15 * 60 * 1000),
    write: createLimiter(30, HOUR),
  }
  let lastPurge = 0
  let migrated = false

  // ---------- Housekeeping ----------

  /** Testimonies saved by earlier versions only had { id, text, createdAt, status }. */
  async function migrate() {
    if (migrated) return
    migrated = true
    const list = await stories.all()
    let changed = false
    for (const s of list) {
      if (s.ref) continue
      changed = true
      Object.assign(s, {
        ref: newRef(),
        alias: `${ALIASES[randomBytes(1)[0] % ALIASES.length]} ${10 + (randomBytes(1)[0] % 90)}`,
        kind: STORY_KINDS.includes(s.kind) ? s.kind : 'helping',
        category: STORY_CATEGORIES.includes(s.category) ? s.category : 'other',
        title: s.title ?? '',
        tried: s.tried ?? '',
        seeking: s.seeking ?? '',
        solution: s.solution ?? '',
        publishedAt: s.status === 'approved' ? (s.publishedAt ?? s.createdAt) : null,
        codeHash: s.codeHash ?? null,
        message: '',
        notes: s.notes ?? [],
      })
      delete s.supports
    }
    if (changed) await stories.save()
  }

  async function purge() {
    await migrate()
    if (Date.now() - lastPurge < HOUR) return
    lastPurge = Date.now()
    const s = await stories.all()
    const keptStories = s.filter((x) => !(['pending', 'changes'].includes(x.status) && daysSince(x.createdAt) > PENDING_DAYS) && !['rejected', 'withdrawn'].includes(x.status))
    if (keptStories.length !== s.length) await stories.replace(keptStories)
    const r = await reports.all()
    const keptReports = r.filter((x) => !(x.status === 'closed' && daysSince(x.closedAt ?? x.createdAt) > REPORT_DAYS))
    if (keptReports.length !== r.length) await reports.replace(keptReports)
    const a = await audit.all()
    const keptAudit = a.filter((x) => daysSince(x.at) <= AUDIT_DAYS).slice(-AUDIT_MAX)
    if (keptAudit.length !== a.length) await audit.replace(keptAudit)
    const acc = await accounts.all()
    const keptAcc = acc.filter((x) => !(x.status === 'rejected' && daysSince(x.decidedAt ?? x.createdAt) > REJECTED_ACCOUNT_DAYS))
    if (keptAcc.length !== acc.length) await accounts.replace(keptAcc)
  }

  /** Who did what to which record. Never any story or contribution content. */
  async function record(actor, action, type, target) {
    const list = await audit.all()
    list.push({ at: new Date().toISOString().slice(0, 16), actor: actor.id, role: actor.role, action, type, target })
    if (list.length > AUDIT_MAX) list.splice(0, list.length - AUDIT_MAX)
    await audit.save()
  }

  // ---------- Authentication & roles ----------

  function bearer(req) {
    const header = String(req.headers.authorization || '')
    return header.startsWith('Bearer ') ? header.slice(7) : ''
  }

  const isAdminKey = (given) => {
    if (!adminDigest || !given) return false
    return timingSafeEqual(createHash('sha256').update(given).digest(), adminDigest)
  }

  async function actorOf(req) {
    const token = bearer(req)
    if (!token) return null
    // The bootstrap key from ADMIN_TOKEN still works directly (existing moderation clients).
    if (isAdminKey(token)) return { id: 'bootstrap', role: 'admin' }
    const session = sessions.get(sha256(token))
    const now = Date.now()
    if (!session || session.exp < now || (session.role === 'expert' && now - session.last > EXPERT_IDLE_MS)) {
      sessions.delete(sha256(token))
      return null
    }
    session.last = now
    if (session.accountId === 'bootstrap') return { id: 'bootstrap', role: 'admin' }
    const account = (await accounts.all()).find((a) => a.id === session.accountId)
    // Suspended or deleted accounts lose access immediately.
    if (!account || account.status === 'suspended' || account.status === 'rejected') return null
    return { id: account.id, role: account.role, account }
  }

  async function requireRole(req, roles) {
    const actor = await actorOf(req)
    if (!actor) {
      const enabled = Boolean(adminDigest) || (await accounts.all()).length > 0
      throw enabled ? new HttpError(401, 'unauthorized') : new HttpError(503, 'moderation_disabled')
    }
    if (!roles.includes(actor.role)) throw new HttpError(403, 'forbidden')
    return actor
  }

  function openSession(accountId, role) {
    const token = randomBytes(32).toString('base64url')
    sessions.set(sha256(token), { accountId, role, exp: Date.now() + SESSION_MS, last: Date.now() })
    return { token, role, expiresIn: SESSION_MS / 1000 }
  }

  const dropSessionsOf = (accountId) => {
    for (const [k, s] of sessions) if (s.accountId === accountId) sessions.delete(k)
  }

  // ---------- Lookups ----------

  const approvedStory = async (ref) => (await stories.all()).find((s) => s.ref === ref && s.status === 'approved') ?? null

  /** Public author: a verified expert, or a verified partner organisation (portal). */
  async function authorOf(c) {
    if (c.orgId) {
      const org = await orgOf(c.orgId)
      return org ? { ref: null, displayName: org.name, category: 'association', org: org.type, verified: org.active } : null
    }
    const author = (await accounts.all()).find((a) => a.id === c.expertId)
    return author ? { ref: author.ref, displayName: author.profile.displayName, category: author.profile.category, verified: author.status === 'active' } : null
  }

  async function publicContribution(c) {
    const approvedRefs = new Set((await stories.all()).filter((s) => s.status === 'approved').map((s) => s.ref))
    return {
      ref: c.ref,
      type: c.type,
      kind: c.kind,
      video: c.video ?? null,
      title: c.title,
      summary: c.summary,
      body: c.body,
      steps: c.steps,
      audience: c.audience,
      precautions: c.precautions,
      needs: c.needs,
      urgent: c.urgent,
      whenProfessional: c.whenProfessional,
      references: c.references,
      categories: c.categories,
      storyRefs: storiesOpen ? c.storyRefs.filter((r) => approvedRefs.has(r)) : [],
      publishedAt: c.publishedAt,
      reviewedAt: c.reviewedAt,
      author: await authorOf(c),
      ...(c.demo ? { demo: true } : {}),
    }
  }

  /** Approved contributions whose author (expert or organisation) is still verified and active. */
  async function liveContributions() {
    const active = new Set((await accounts.all()).filter((a) => a.role === 'expert' && a.status === 'active').map((a) => a.id))
    const live = []
    for (const c of await contributions.all()) {
      if (c.status !== 'approved') continue
      if (c.orgId ? (await orgOf(c.orgId))?.active : active.has(c.expertId)) live.push(c)
    }
    return live
  }

  const findById = async (store, id) => {
    const item = (await store.all()).find((x) => x.id === id)
    if (!item) throw new HttpError(404, 'not_found')
    return item
  }

  function storyByCode(list, code) {
    const norm = normalizeStoryCode(code)
    if (!norm) throw new HttpError(404, 'not_found')
    const hash = sha256(norm)
    const story = list.find((s) => s.codeHash === hash)
    if (!story) throw new HttpError(404, 'not_found')
    return story
  }

  const privateStory = ({ codeHash: _code, recoveryHash: _phrase, pendingCodeHash: _pending, ...rest }) => rest
  const privateAccount = ({ passHash: _hidden, ...rest }) => rest

  // ---------- Routes ----------

  async function route(req, res, pathname, url) {
    const method = req.method
    let m
    await purge()

    // ----- Public: stories -----
    if (pathname === '/api/stories' && method === 'GET') {
      if (!storiesOpen) return send(res, 200, { open: false, stories: [] })
      const live = await liveContributions()
      const category = url.searchParams.get('category')
      const kind = url.searchParams.get('kind')
      const list = (await stories.all())
        .filter((s) => s.status === 'approved' && (!category || s.category === category) && (!kind || s.kind === kind))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))
        .map((s) => publicStory(s, live.filter((c) => c.storyRefs.includes(s.ref)).length))
      return send(res, 200, { open: true, stories: list })
    }

    if ((m = pathname.match(/^\/api\/stories\/([\w-]{6,20})$/)) && method === 'GET') {
      if (!storiesOpen) throw new HttpError(404, 'not_found')
      const story = await approvedStory(m[1])
      if (!story) throw new HttpError(404, 'not_found')
      const live = await liveContributions()
      const linked = await Promise.all(live.filter((c) => c.storyRefs.includes(story.ref)).map(publicContribution))
      const general = await Promise.all(live.filter((c) => !c.storyRefs.includes(story.ref) && c.categories.includes(story.category)).map(publicContribution))
      return send(res, 200, { story: publicStory(story, linked.length), linked, general })
    }

    if (pathname === '/api/stories' && method === 'POST') {
      if (!storiesOpen) throw new HttpError(503, 'stories_closed')
      const body = await readJson(req)
      // Honeypot: real visitors never see this field.
      if (body.website) return send(res, 202, { status: 'pending', code: issueStoryCode(await stories.all()).code })
      if (body.consent !== true) throw new HttpError(422, 'consent_required')
      const fields = storyFields(body)
      limits.submit(visitorOf(req))
      const list = await stories.all()
      const { code, codeHash } = issueStoryCode(list)
      // Only the day is kept: no time, IP, browser or other metadata.
      list.push({
        id: randomUUID(),
        ref: newRef(),
        alias: `${ALIASES[randomBytes(1)[0] % ALIASES.length]} ${10 + (randomBytes(1)[0] % 90)}`,
        ...fields,
        consent: true,
        status: 'pending',
        createdAt: today(),
        publishedAt: null,
        codeHash,
        message: '',
        notes: [],
      })
      await stories.save()
      return send(res, 202, { status: 'pending', code })
    }

    if (pathname === '/api/stories/status' && method === 'POST') {
      limits.code(visitorOf(req))
      const { code } = await readJson(req)
      const story = storyByCode(await stories.all(), code)
      const editable = ['pending', 'changes'].includes(story.status)
      return send(res, 200, {
        status: story.status,
        recoveryEnabled: Boolean(story.recoveryHash),
        message: story.status === 'changes' ? story.message : '',
        ...(editable ? { draft: { kind: story.kind, category: story.category, title: story.title, text: story.text, tried: story.tried, seeking: story.seeking, solution: story.solution } } : {}),
      })
    }

    if (pathname === '/api/stories/update' && method === 'POST') {
      limits.code(visitorOf(req))
      const body = await readJson(req)
      const story = storyByCode(await stories.all(), body.code)
      if (!['pending', 'changes'].includes(story.status)) throw new HttpError(409, 'not_editable')
      Object.assign(story, storyFields(body), { status: 'pending', message: '' })
      await stories.save()
      return send(res, 200, { status: 'pending' })
    }

    if (pathname === '/api/stories/withdraw' && method === 'POST') {
      limits.code(visitorOf(req))
      const { code } = await readJson(req)
      const list = await stories.all()
      const story = storyByCode(list, code)
      // Withdrawal deletes the record entirely, even if it was published.
      await stories.replace(list.filter((s) => s !== story))
      return send(res, 200, { status: 'withdrawn' })
    }

    if (pathname === '/api/stories/recovery-phrase' && (method === 'POST' || method === 'DELETE')) {
      limits.code(visitorOf(req))
      const { code, lang, replace } = await readJson(req)
      const list = await stories.all()
      const story = storyByCode(list, code)
      if (method === 'DELETE') {
        delete story.recoveryHash
        delete story.pendingCodeHash
        await stories.save()
        return send(res, 200, { enabled: false })
      }
      if (story.recoveryHash && replace !== true) throw new HttpError(409, 'recovery_already_enabled')
      const { phrase, hash } = issueStoryPhrase(list, lang)
      story.recoveryHash = hash
      delete story.pendingCodeHash
      await stories.save()
      return send(res, 200, { phrase })
    }

    if ((pathname === '/api/stories/recover' || pathname === '/api/stories/recover/activate') && method === 'POST') {
      limits.code(visitorOf(req))
      const body = await readJson(req)
      const hash = storyRecoveryHash(body.phrase)
      const list = await stories.all()
      const story = hash && list.find((s) => s.recoveryHash === hash)
      if (!story) throw new HttpError(404, 'not_found')
      if (pathname === '/api/stories/recover') {
        // A dropped response must not strand the author: the old credentials still work until she confirms.
        const { code, codeHash } = issueStoryCode(list)
        story.pendingCodeHash = codeHash
        await stories.save()
        return send(res, 200, { code })
      }
      const code = normalizeStoryCode(body.code)
      if (!code || sha256(code) !== story.pendingCodeHash) throw new HttpError(404, 'not_found')
      story.codeHash = story.pendingCodeHash
      delete story.pendingCodeHash
      delete story.recoveryHash
      await stories.save()
      return send(res, 200, { status: story.status })
    }

    // ----- Public: reports -----
    if (pathname === '/api/reports' && method === 'POST') {
      const body = await readJson(req)
      const type = pick(body.type, ['story', 'contribution'])
      const reason = pick(body.reason, REPORT_REASONS)
      if (!type || !reason) throw new HttpError(422, 'invalid_report')
      const ref = String(body.ref ?? '')
      const exists =
        type === 'story' ? Boolean(storiesOpen && (await approvedStory(ref))) : (await liveContributions()).some((c) => c.ref === ref)
      if (!exists) throw new HttpError(404, 'not_found')
      limits.report(visitorOf(req))
      const list = await reports.all()
      list.push({ id: randomUUID(), type, ref, reason, status: 'open', createdAt: today() })
      await reports.save()
      return send(res, 202, { status: 'received' })
    }

    // ----- Public: expert contributions and profiles -----
    if (pathname === '/api/contributions' && method === 'GET') {
      const type = url.searchParams.get('type')
      const category = url.searchParams.get('category')
      const list = (await liveContributions())
        .filter((c) => (!type || c.type === type) && (!category || c.categories.includes(category)))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))
      return send(res, 200, { contributions: await Promise.all(list.map(publicContribution)) })
    }

    if ((m = pathname.match(/^\/api\/contributions\/([\w-]{6,20})$/)) && method === 'GET') {
      const c = (await liveContributions()).find((x) => x.ref === m[1])
      if (!c) throw new HttpError(404, 'not_found')
      return send(res, 200, { contribution: await publicContribution(c) })
    }

    if (pathname === '/api/experts' && method === 'GET') {
      const list = (await accounts.all()).filter((a) => a.role === 'expert' && a.status === 'active')
      return send(res, 200, { experts: list.map(publicExpert) })
    }

    if ((m = pathname.match(/^\/api\/experts\/([\w-]{6,20})$/)) && method === 'GET') {
      const expert = (await accounts.all()).find((a) => a.ref === m[1] && a.role === 'expert' && a.status === 'active')
      if (!expert) throw new HttpError(404, 'not_found')
      const own = (await liveContributions()).filter((c) => c.expertId === expert.id)
      return send(res, 200, { expert: publicExpert(expert), contributions: await Promise.all(own.map(publicContribution)) })
    }

    // ----- Authentication -----
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJson(req)
      limits.loginVisitor(visitorOf(req))
      if (body.adminKey !== undefined) {
        if (!adminDigest) throw new HttpError(503, 'moderation_disabled')
        if (!isAdminKey(String(body.adminKey))) throw new HttpError(401, 'invalid_credentials')
        return send(res, 200, openSession('bootstrap', 'admin'))
      }
      const username = String(body.username ?? '').toLowerCase().trim()
      limits.loginUser(sha256(username))
      const account = (await accounts.all()).find((a) => a.username === username)
      const ok = await checkPassword(body.password, account?.passHash)
      if (!ok || !account) throw new HttpError(401, 'invalid_credentials')
      if (account.status === 'suspended' || account.status === 'rejected') throw new HttpError(403, `account_${account.status}`)
      return send(res, 200, openSession(account.id, account.role))
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      sessions.delete(sha256(bearer(req)))
      return send(res, 200, { status: 'logged_out' })
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const actor = await actorOf(req)
      if (!actor) throw new HttpError(401, 'unauthorized')
      return send(res, 200, { role: actor.role, account: actor.account ? privateAccount(actor.account) : null })
    }

    // ----- Experts: registration and own space -----
    if (pathname === '/api/experts/register' && method === 'POST') {
      const body = await readJson(req)
      const username = String(body.username ?? '').toLowerCase().trim()
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new HttpError(422, 'invalid_username')
      if (String(body.password ?? '').length < LIMITS.password) throw new HttpError(422, 'weak_password')
      const profile = profileFields(body)
      const verification = text(body.verification, LIMITS.verification)
      if (verification.length < 10) throw new HttpError(422, 'verification_required')
      limits.register(visitorOf(req))
      const list = await accounts.all()
      if (list.some((a) => a.username === username)) throw new HttpError(409, 'username_taken')
      list.push({
        id: randomUUID(),
        ref: newRef(),
        role: 'expert',
        username,
        passHash: await hashPassword(String(body.password)),
        status: 'pending',
        createdAt: today(),
        profile,
        draft: null,
        // Private: read by administrators only, erased once a decision is made.
        verification,
      })
      await accounts.save()
      return send(res, 202, { status: 'pending' })
    }

    if (pathname.startsWith('/api/pro/')) {
      const actor = await requireRole(req, ['expert'])
      const me = actor.account
      const canPublish = me.status === 'active'

      if (pathname === '/api/pro/me' && method === 'GET') return send(res, 200, { account: privateAccount(me) })

      if (pathname === '/api/pro/profile' && method === 'PUT') {
        const profile = profileFields(await readJson(req))
        // Before verification the profile is private; afterwards, changes wait for review.
        if (me.status === 'active') me.draft = profile
        else me.profile = profile
        await accounts.save()
        return send(res, 200, { account: privateAccount(me) })
      }

      if (pathname === '/api/pro/contributions' && method === 'GET') {
        const own = (await contributions.all()).filter((c) => c.expertId === me.id && c.status !== 'deleted')
        return send(res, 200, { contributions: own.map(({ notes: _internal, expertId: _id, ...c }) => c) })
      }

      if (pathname === '/api/pro/contributions' && method === 'POST') {
        if (!canPublish) throw new HttpError(403, 'not_verified')
        limits.write(me.id)
        const fields = contributionFields(await readJson(req, 32 * 1024))
        const list = await contributions.all()
        const c = { id: randomUUID(), ref: newRef(), expertId: me.id, ...fields, status: 'pending', createdAt: today(), publishedAt: null, reviewedAt: null, message: '', notes: [] }
        list.push(c)
        await contributions.save()
        return send(res, 201, { ref: c.ref, status: c.status })
      }

      if ((m = pathname.match(/^\/api\/pro\/contributions\/([\w-]{6,20})(\/withdraw)?$/))) {
        // Ownership is checked on every call: an expert can only reach her own contributions.
        const c = (await contributions.all()).find((x) => x.ref === m[1] && x.expertId === me.id)
        if (!c) throw new HttpError(404, 'not_found')
        if (m[2] && method === 'POST') {
          c.status = 'withdrawn'
          await contributions.save()
          return send(res, 200, { ref: c.ref, status: c.status })
        }
        if (!m[2] && method === 'PUT') {
          if (!canPublish) throw new HttpError(403, 'not_verified')
          limits.write(me.id)
          // Any edit goes back to review; nothing changes publicly until approved again.
          Object.assign(c, contributionFields(await readJson(req, 32 * 1024)), { status: 'pending', publishedAt: null, message: '' })
          await contributions.save()
          return send(res, 200, { ref: c.ref, status: c.status })
        }
      }

      // Women's messages (server/messages.js): verified experts only, once they switch them on.
      // Not written to the moderation log, so administrators see nothing of these conversations.
      if (pathname === '/api/pro/messages' && method === 'GET') {
        if (!canPublish) throw new HttpError(403, 'not_verified')
        return send(res, 200, { enabled: Boolean(me.messaging), conversations: await messages.inbox({ kind: 'expert', id: me.id }) })
      }

      if (pathname === '/api/pro/messaging' && method === 'PUT') {
        if (!canPublish) throw new HttpError(403, 'not_verified')
        messages.ensureOpen()
        me.messaging = (await readJson(req)).enabled === true
        await accounts.save()
        return send(res, 200, { enabled: me.messaging })
      }

      if ((m = pathname.match(/^\/api\/pro\/messages\/([\w-]+)$/)) && ['GET', 'POST'].includes(method)) {
        if (!canPublish) throw new HttpError(403, 'not_verified')
        const owner = { kind: 'expert', id: me.id }
        if (method === 'GET') return send(res, 200, { conversation: await messages.read(owner, m[1]) })
        return send(res, 200, { conversation: await messages.act(owner, m[1], await readJson(req, MESSAGE_BODY_LIMIT)) })
      }
      throw new HttpError(404, 'not_found')
    }

    // ----- Moderation (moderators and administrators) -----
    if (pathname === '/api/admin/stories' && method === 'GET') {
      await requireRole(req, ['moderator', 'admin'])
      const status = url.searchParams.get('status') || 'pending'
      const list = (await stories.all()).filter((s) => s.status === status).map(privateStory)
      return send(res, 200, { stories: list })
    }

    if ((m = pathname.match(/^\/api\/admin\/stories\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireRole(req, ['moderator', 'admin'])
      const body = await readJson(req, 16 * 1024)
      const story = await findById(stories, m[1])
      const action = body.action
      if (action === 'approve') {
        // Publication requires an explicit human review of each point.
        if (!body.checks || !STORY_CHECKS.every((k) => body.checks[k] === true)) throw new HttpError(422, 'review_incomplete')
        if (body.fields) Object.assign(story, storyFields({ ...story, ...body.fields }))
        else if (typeof body.text === 'string') {
          const edited = sanitizeStory(body.text)
          if (edited.length < LIMITS.minTotal || edited.length > LIMITS.text) throw new HttpError(422, 'invalid_text')
          story.text = edited
        }
        Object.assign(story, { status: 'approved', publishedAt: story.publishedAt ?? today(), message: '' })
      } else if (action === 'changes') {
        const message = text(body.message, 600)
        if (!message) throw new HttpError(422, 'message_required')
        Object.assign(story, { status: 'changes', message })
      } else if (action === 'hide' || action === 'unhide') {
        if (action === 'hide' && story.status !== 'approved') throw new HttpError(409, 'not_published')
        if (action === 'unhide' && story.status !== 'hidden') throw new HttpError(409, 'not_hidden')
        story.status = action === 'hide' ? 'hidden' : 'approved'
      } else if (action === 'note') {
        const note = text(body.note, 600)
        if (!note) throw new HttpError(422, 'note_required')
        story.notes.push({ at: today(), by: actor.role, text: note })
      } else if (action === 'reject' || action === 'remove') {
        // Rejected or removed texts are not kept.
        await stories.replace((await stories.all()).filter((s) => s !== story))
        await record(actor, action, 'story', story.id)
        return send(res, 200, { id: story.id, status: action === 'reject' ? 'rejected' : 'removed' })
      } else throw new HttpError(400, 'invalid_action')
      await stories.save()
      await record(actor, action, 'story', story.id)
      return send(res, 200, { id: story.id, status: story.status })
    }

    if (pathname === '/api/admin/contributions' && method === 'GET') {
      await requireRole(req, ['moderator', 'admin'])
      const status = url.searchParams.get('status') || 'pending'
      const all = await accounts.all()
      const list = await Promise.all(
        (await contributions.all())
          .filter((c) => c.status === status)
          .map(async (c) => {
            if (c.orgId) {
              const org = await orgOf(c.orgId)
              return { ...c, author: org ? { displayName: org.name, category: 'association', org: org.type, status: org.active ? 'active' : 'suspended' } : null }
            }
            const a = all.find((x) => x.id === c.expertId)
            return { ...c, author: a ? { displayName: a.profile.displayName, category: a.profile.category, status: a.status } : null }
          }),
      )
      return send(res, 200, { contributions: list })
    }

    if ((m = pathname.match(/^\/api\/admin\/contributions\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireRole(req, ['moderator', 'admin'])
      const body = await readJson(req)
      const c = await findById(contributions, m[1])
      if (body.action === 'approve') {
        if (!body.checks || !CONTRIBUTION_CHECKS.every((k) => body.checks[k] === true)) throw new HttpError(422, 'review_incomplete')
        const authorActive = c.orgId ? (await orgOf(c.orgId))?.active : (await accounts.all()).find((a) => a.id === c.expertId)?.status === 'active'
        if (!authorActive) throw new HttpError(409, 'author_not_verified')
        if (Array.isArray(body.storyRefs)) {
          const approved = new Set((await stories.all()).filter((s) => s.status === 'approved').map((s) => s.ref))
          c.storyRefs = [...new Set(body.storyRefs.map(String))].filter((r) => approved.has(r)).slice(0, 10)
        }
        if (Array.isArray(body.categories)) c.categories = [...new Set(body.categories.filter((x) => STORY_CATEGORIES.includes(x)))]
        Object.assign(c, { status: 'approved', publishedAt: c.publishedAt ?? today(), reviewedAt: today(), message: '' })
      } else if (body.action === 'changes') {
        const message = text(body.message, 600)
        if (!message) throw new HttpError(422, 'message_required')
        Object.assign(c, { status: 'changes', message })
      } else if (body.action === 'reject') c.status = 'rejected'
      else if (body.action === 'hide') c.status = 'hidden'
      else if (body.action === 'note') {
        const note = text(body.note, 600)
        if (!note) throw new HttpError(422, 'note_required')
        c.notes.push({ at: today(), by: actor.role, text: note })
      } else throw new HttpError(400, 'invalid_action')
      await contributions.save()
      await record(actor, body.action, 'contribution', c.id)
      return send(res, 200, { id: c.id, status: c.status })
    }

    if (pathname === '/api/admin/experts' && method === 'GET') {
      const actor = await requireRole(req, ['moderator', 'admin'])
      const status = url.searchParams.get('status') || 'pending'
      // The verification note (credentials) is for administrators only.
      const list = (await accounts.all())
        .filter((a) => a.role === 'expert' && (status === 'draft' ? a.draft : a.status === status))
        .map((a) => (actor.role === 'admin' ? privateAccount(a) : { ...privateAccount(a), verification: undefined }))
      return send(res, 200, { experts: list })
    }

    if ((m = pathname.match(/^\/api\/admin\/experts\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireRole(req, ['moderator', 'admin'])
      const body = await readJson(req)
      const a = await findById(accounts, m[1])
      if (a.role !== 'expert') throw new HttpError(404, 'not_found')
      const action = body.action
      if (action === 'verify' || action === 'reject') {
        if (a.status !== 'pending') throw new HttpError(409, 'not_pending')
        Object.assign(a, { status: action === 'verify' ? 'active' : 'rejected', decidedAt: today(), verification: '' })
        if (action === 'reject') dropSessionsOf(a.id)
      } else if (action === 'suspend') {
        a.status = 'suspended'
        dropSessionsOf(a.id)
      } else if (action === 'reinstate') {
        if (a.status !== 'suspended') throw new HttpError(409, 'not_suspended')
        a.status = 'active'
      } else if (action === 'approveProfile' || action === 'rejectProfile') {
        if (!a.draft) throw new HttpError(409, 'no_draft')
        if (action === 'approveProfile') a.profile = a.draft
        a.draft = null
      } else throw new HttpError(400, 'invalid_action')
      await accounts.save()
      await record(actor, action, 'expert', a.id)
      return send(res, 200, { id: a.id, status: a.status })
    }

    if (pathname === '/api/admin/reports' && method === 'GET') {
      await requireRole(req, ['moderator', 'admin'])
      const all = await stories.all()
      const allC = await contributions.all()
      const list = (await reports.all())
        .filter((r) => r.status === (url.searchParams.get('status') || 'open'))
        .map((r) => {
          const target = r.type === 'story' ? all.find((s) => s.ref === r.ref) : allC.find((c) => c.ref === r.ref)
          return { ...r, targetId: target?.id ?? null, targetTitle: target?.title ?? '', targetStatus: target?.status ?? 'deleted' }
        })
      return send(res, 200, { reports: list })
    }

    if ((m = pathname.match(/^\/api\/admin\/reports\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireRole(req, ['moderator', 'admin'])
      const r = await findById(reports, m[1])
      if ((await readJson(req)).action !== 'close') throw new HttpError(400, 'invalid_action')
      Object.assign(r, { status: 'closed', closedAt: today() })
      await reports.save()
      await record(actor, 'close', 'report', r.id)
      return send(res, 200, { id: r.id, status: r.status })
    }

    // ----- Administrators only -----
    if (pathname === '/api/admin/audit' && method === 'GET') {
      await requireRole(req, ['admin'])
      return send(res, 200, { events: (await audit.all()).slice(-500).reverse() })
    }

    if (pathname === '/api/admin/accounts' && method === 'GET') {
      await requireRole(req, ['admin'])
      const list = (await accounts.all()).filter((a) => a.role === 'moderator').map(({ id, username, status, createdAt }) => ({ id, username, status, createdAt }))
      return send(res, 200, { accounts: list })
    }

    if (pathname === '/api/admin/accounts' && method === 'POST') {
      const actor = await requireRole(req, ['admin'])
      const body = await readJson(req)
      const username = String(body.username ?? '').toLowerCase().trim()
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new HttpError(422, 'invalid_username')
      if (String(body.password ?? '').length < LIMITS.password) throw new HttpError(422, 'weak_password')
      const list = await accounts.all()
      if (list.some((a) => a.username === username)) throw new HttpError(409, 'username_taken')
      const a = { id: randomUUID(), role: 'moderator', username, passHash: await hashPassword(String(body.password)), status: 'active', createdAt: today() }
      list.push(a)
      await accounts.save()
      await record(actor, 'create', 'moderator', a.id)
      return send(res, 201, { id: a.id, username })
    }

    if ((m = pathname.match(/^\/api\/admin\/accounts\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireRole(req, ['admin'])
      const a = await findById(accounts, m[1])
      if (a.role !== 'moderator') throw new HttpError(404, 'not_found')
      const { action } = await readJson(req)
      if (action === 'suspend') {
        a.status = 'suspended'
        dropSessionsOf(a.id)
      } else if (action === 'reinstate') a.status = 'active'
      else throw new HttpError(400, 'invalid_action')
      await accounts.save()
      await record(actor, action, 'moderator', a.id)
      return send(res, 200, { id: a.id, status: a.status })
    }

    return false
  }

  /** Verified, active experts, public fields only: used to point the assistant to real people. */
  async function verifiedExperts() {
    await migrate()
    return (await accounts.all()).filter((a) => a.role === 'expert' && a.status === 'active').map(publicExpert)
  }

  /** Verified experts who may receive women's messages (server/messages.js). */
  async function messageRecipients() {
    await migrate()
    return (await accounts.all())
      .filter((a) => a.role === 'expert' && a.status === 'active')
      .map((a) => ({ kind: 'expert', id: a.id, accepting: Boolean(a.messaging), name: a.profile.displayName, type: a.profile.category, ...publicExpert(a) }))
  }

  /** Public counts for the impact page: nothing personal, only what is already published. */
  async function stats() {
    await migrate()
    const live = await liveContributions()
    return {
      verifiedExperts: (await accounts.all()).filter((a) => a.role === 'expert' && a.status === 'active').length,
      publishedAnswers: live.length,
      linkedAnswers: live.filter((c) => c.storyRefs.length > 0).length,
      publishedStories: storiesOpen ? (await stories.all()).filter((s) => s.status === 'approved').length : null,
    }
  }

  // ---------- Partner organisations (server/partners.js) ----------
  // Their contributions go through exactly the same moderation as experts' ones.

  async function submitOrgContribution(orgId, body) {
    limits.write(orgId)
    const fields = contributionFields(body)
    const c = { id: randomUUID(), ref: newRef(), expertId: null, orgId, ...fields, status: 'pending', createdAt: today(), publishedAt: null, reviewedAt: null, message: '', notes: [] }
    ;(await contributions.all()).push(c)
    await contributions.save()
    return { ref: c.ref, status: c.status }
  }

  async function orgContributions(orgId) {
    return (await contributions.all())
      .filter((c) => c.orgId === orgId && !['deleted', 'rejected'].includes(c.status))
      .map(({ notes: _internal, orgId: _org, expertId: _id, id: _rid, ...c }) => c)
  }

  async function withdrawOrgContribution(orgId, ref) {
    const c = (await contributions.all()).find((x) => x.ref === ref && x.orgId === orgId)
    if (!c) throw new HttpError(404, 'not_found')
    c.status = 'withdrawn'
    await contributions.save()
    return { ref: c.ref, status: c.status }
  }

  return { route, verifiedExperts, messageRecipients, stats, submitOrgContribution, orgContributions, withdrawOrgContribution }
}
