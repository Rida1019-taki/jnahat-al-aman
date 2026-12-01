import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import path from 'node:path'
import { cities, regions } from '../src/data/resources.js'
import {
  ACCEPTING,
  AVAILABILITY_STALE_HOURS,
  CAPABILITIES,
  CLOSE_OUTCOMES,
  DECLINE_REASONS,
  ORG_TYPES,
  PARTNER_LANGUAGES,
  PARTNER_LIMITS as L,
  PARTNER_SERVICES,
  SAFE_CONTACT,
  URGENCY,
  placesBand,
} from '../src/lib/partners.js'
import { redact } from '../src/lib/redact.js'
import { HttpError, cleanText, createLimiter, createStore, readJson, send } from './http.js'
import { checkPassword, hashPassword } from './hub.js'
import { MESSAGE_BODY_LIMIT } from './messages.js'
import { newSecret, otpauthUri, verifyTotp } from './totp.js'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
// Sessions end after 15 idle minutes (a shared office computer) and after 8 hours in any case.
const IDLE_MS = 15 * MINUTE
const SESSION_MS = 8 * HOUR
const TICKET_MS = 5 * MINUTE
// Retention (README): referrals hold case-linked data, so they are deleted on a schedule.
const REFERRAL_CLOSED_DAYS = 90
const REFERRAL_UNANSWERED_DAYS = 30
const REFERRAL_OPEN_DAYS = 180
const PENDING_ORG_DAYS = 90
const REJECTED_ORG_DAYS = 30
const AUDIT_DAYS = 365
const VERIFY_VALID_DAYS = 365

const today = () => new Date().toISOString().slice(0, 10)
const nowIso = () => new Date().toISOString().slice(0, 16)
const sha256 = (s) => createHash('sha256').update(s).digest('hex')
const newRef = () => randomBytes(8).toString('base64url')
const daysSince = (date) => (Date.now() - new Date(date).getTime()) / DAY
const text = (v, max) => cleanText(v, max)
const pick = (v, allowed) => (allowed.includes(v) ? v : null)
const subset = (list, allowed) => [...new Set((Array.isArray(list) ? list : []).filter((x) => allowed.includes(x)))]
// Case codes avoid look-alike characters and are random: never derived from a name or a date of birth.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const caseCode = () => {
  const b = randomBytes(8)
  return `R-${[...b].map((x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join('').replace(/^(.{4})/, '$1-')}`
}
const tempPassword = () => randomBytes(12).toString('base64url')
const month = (date = today()) => date.slice(0, 7)

function httpsUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  try {
    const u = new URL(raw)
    if (u.protocol === 'https:') return u.href
  } catch {
    // handled below
  }
  throw new HttpError(422, 'invalid_website')
}

function profileFields(body, type) {
  const region = pick(body.region, Object.keys(regions))
  if (!region) throw new HttpError(422, 'invalid_region')
  const city = body.city ? pick(body.city, Object.keys(cities)) : ''
  if (city === null || (city && cities[city].region !== region)) throw new HttpError(422, 'invalid_city')
  const phone = String(body.phone ?? '').replace(/[\s.-]/g, '')
  if (phone && !/^(\d{4}|0\d{9}|\+212\d{9})$/.test(phone)) throw new HttpError(422, 'invalid_phone')
  const profile = {
    name: text(body.name, L.name).replace(/\n/g, ' '),
    region,
    city,
    description: text(body.description, L.description),
    services: subset(body.services, PARTNER_SERVICES),
    languages: subset(body.languages, PARTNER_LANGUAGES),
    phone,
    hours: text(body.hours, L.hours),
    website: httpsUrl(body.website),
    address: text(body.address, L.address).replace(/\n/g, ' '),
    // A shelter's address is never published, whatever is typed here.
    hasShelter: type !== 'company' && body.hasShelter === true,
  }
  if (profile.name.length < 3) throw new HttpError(422, 'invalid_name')
  if (type !== 'company' && profile.services.length === 0) throw new HttpError(422, 'services_required')
  return profile
}

const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  displayName: u.displayName,
  role: u.role,
  status: u.status,
  twoFactor: Boolean(u.totp),
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt ?? null,
})

export function createPartners({ dataFile, adminToken, visitorOf, hub, messages, twoFactor = 'required' }) {
  const dir = path.dirname(dataFile)
  const base = path.basename(dataFile, '.json')
  const sibling = (name) => path.join(dir, base === 'stories' ? `${name}.json` : `${base}.${name}.json`)
  const orgs = createStore(sibling('partner-orgs'))
  const users = createStore(sibling('partner-users'))
  const referrals = createStore(sibling('partner-referrals'))
  const counters = createStore(sibling('partner-stats'))
  const audit = createStore(sibling('partner-audit'))

  const adminDigest = adminToken ? createHash('sha256').update(adminToken).digest() : null
  const sessions = new Map()
  const tickets = new Map()
  const limits = {
    register: createLimiter(3, DAY),
    loginVisitor: createLimiter(20, 15 * MINUTE),
    loginUser: createLimiter(8, 15 * MINUTE),
    totp: createLimiter(10, 15 * MINUTE),
    write: createLimiter(60, HOUR),
  }
  let lastPurge = 0

  // ---------- Housekeeping ----------

  async function purge() {
    if (Date.now() - lastPurge < HOUR) return
    lastPurge = Date.now()
    const r = await referrals.all()
    const keptR = r.filter((x) => {
      if (['declined', 'cancelled', 'closed'].includes(x.status)) return daysSince(x.decidedAt ?? x.createdAt) <= REFERRAL_CLOSED_DAYS
      if (x.status === 'sent') return daysSince(x.createdAt) <= REFERRAL_UNANSWERED_DAYS
      return daysSince(x.createdAt) <= REFERRAL_OPEN_DAYS
    })
    if (keptR.length !== r.length) await referrals.replace(keptR)
    const o = await orgs.all()
    const gone = new Set(
      o.filter((x) => (x.status === 'pending' && daysSince(x.createdAt) > PENDING_ORG_DAYS) || (x.status === 'rejected' && daysSince(x.decidedAt ?? x.createdAt) > REJECTED_ORG_DAYS)).map((x) => x.id),
    )
    if (gone.size) {
      await orgs.replace(o.filter((x) => !gone.has(x.id)))
      await users.replace((await users.all()).filter((u) => !gone.has(u.orgId)))
    }
    const a = await audit.all()
    const keptA = a.filter((x) => daysSince(x.at) <= AUDIT_DAYS)
    if (keptA.length !== a.length) await audit.replace(keptA)
  }

  /** Who did what to which record. Never any referral content. */
  async function record(actor, action, target = null) {
    ;(await audit.all()).push({
      at: nowIso(),
      orgId: actor.org?.id ?? null,
      actor: actor.admin ? 'admin' : actor.user.id,
      name: actor.admin ? 'admin' : actor.user.displayName,
      action,
      target,
    })
    await audit.save()
  }

  /** Monthly totals per organisation, kept after referrals themselves are deleted. */
  async function count(orgId, key) {
    const list = await counters.all()
    const m = month()
    let row = list.find((r) => r.orgId === orgId && r.month === m)
    if (!row) list.push((row = { orgId, month: m, sent: 0, received: 0, accepted: 0, declined: 0, closed: 0 }))
    row[key] += 1
    await counters.save()
  }

  // ---------- Sessions ----------

  const bearer = (req) => {
    const h = String(req.headers.authorization || '')
    return h.startsWith('Bearer ') ? h.slice(7) : ''
  }

  function openSession(data) {
    const token = randomBytes(32).toString('base64url')
    sessions.set(sha256(token), { ...data, created: Date.now(), last: Date.now() })
    return token
  }

  const dropSessionsOf = (userId) => {
    for (const [k, s] of sessions) if (s.userId === userId) sessions.delete(k)
  }

  const isAdminKey = (given) => Boolean(adminDigest && given) && timingSafeEqual(createHash('sha256').update(String(given)).digest(), adminDigest)

  async function actorOf(req) {
    const key = sha256(bearer(req))
    const s = sessions.get(key)
    const now = Date.now()
    if (!s || now - s.last > IDLE_MS || now - s.created > SESSION_MS) {
      sessions.delete(key)
      return null
    }
    s.last = now
    if (s.admin) return { admin: true, session: s }
    const user = (await users.all()).find((u) => u.id === s.userId)
    const org = user && (await orgs.all()).find((o) => o.id === user.orgId)
    // Disabled users and suspended or rejected organisations lose access at once.
    if (!user || user.status !== 'active' || !org || ['suspended', 'rejected'].includes(org.status)) {
      sessions.delete(key)
      return null
    }
    return { user, org, session: s, caps: CAPABILITIES[org.type] }
  }

  const setupNeeded = (user) => ({
    password: Boolean(user.mustChangePassword),
    twoFactor: twoFactor === 'required' && !user.totp,
  })

  /**
   * Every portal call goes through here. `setup` allows the calls needed to finish a first login
   * (new password, 2FA); `active` requires a verified organisation; `roles` and `cap` restrict further.
   */
  async function requireUser(req, { roles, cap, active = true, setup = false } = {}) {
    const actor = await actorOf(req)
    if (!actor) throw new HttpError(401, 'unauthorized')
    if (actor.admin) throw new HttpError(403, 'forbidden')
    const need = setupNeeded(actor.user)
    if (!setup && (need.password || need.twoFactor)) throw new HttpError(403, 'setup_required')
    if (active && actor.org.status !== 'active') throw new HttpError(403, 'org_not_verified')
    if (roles && !roles.includes(actor.user.role)) throw new HttpError(403, 'forbidden')
    if (cap && !actor.caps[cap]) throw new HttpError(403, 'not_available_for_org')
    return actor
  }

  async function requireAdmin(req) {
    const actor = await actorOf(req)
    if (!actor) throw new HttpError(adminDigest ? 401 : 503, adminDigest ? 'unauthorized' : 'admin_disabled')
    if (!actor.admin) throw new HttpError(403, 'forbidden')
    return actor
  }

  // ---------- Views ----------

  const isStale = (a) => !a?.updatedAt || (Date.now() - new Date(a.updatedAt).getTime()) / HOUR > AVAILABILITY_STALE_HOURS

  function privateOrg(o) {
    return {
      id: o.id,
      ref: o.ref,
      type: o.type,
      status: o.status,
      createdAt: o.createdAt,
      reverifyAt: o.reverifyAt ?? null,
      profile: o.profile,
      draft: o.draft,
      message: o.message ?? '',
      availability: o.availability ? { ...o.availability, stale: isStale(o.availability) } : null,
      messaging: Boolean(o.messaging),
      caps: CAPABILITIES[o.type],
      ...(o.demo ? { demo: true } : {}),
    }
  }

  /** What the public site may show. No availability, and never a shelter's address. */
  const directoryEntry = (o) => ({
    ref: o.ref,
    type: o.type,
    name: o.profile.name,
    region: o.profile.region,
    city: o.profile.city,
    description: o.profile.description,
    services: o.profile.services,
    languages: o.profile.languages,
    phone: o.profile.phone,
    hours: o.profile.hours,
    website: o.profile.website,
    address: o.profile.hasShelter ? '' : o.profile.address,
    ...(o.demo ? { demo: true } : {}),
  })

  /** What another verified partner sees when choosing where to refer. */
  const networkEntry = (o) => ({
    ...directoryEntry(o),
    hasShelter: o.profile.hasShelter,
    accepting: o.availability?.accepting ?? null,
    places: o.profile.hasShelter ? placesBand(o.availability?.places) : null,
    updatedAt: o.availability?.updatedAt ?? null,
    stale: isStale(o.availability),
  })

  async function referralView(r, me) {
    const all = await orgs.all()
    const from = all.find((o) => o.id === r.fromOrg)
    const to = all.find((o) => o.id === r.toOrg)
    const org = (o) => (o ? { ref: o.ref, name: o.profile.name, type: o.type, phone: o.profile.phone, city: o.profile.city } : null)
    return {
      id: r.id,
      code: r.code,
      direction: r.fromOrg === me.id ? 'out' : 'in',
      from: org(from),
      to: org(to),
      services: r.services,
      urgency: r.urgency,
      language: r.language,
      children: r.children,
      safeContact: r.safeContact,
      consent: r.consent,
      note: r.note,
      status: r.status,
      reason: r.reason ?? null,
      outcome: r.outcome ?? null,
      createdAt: r.createdAt,
      decidedAt: r.decidedAt ?? null,
      ...(r.demo ? { demo: true } : {}),
    }
  }

  async function orgStats(org) {
    const rows = (await counters.all()).filter((r) => r.orgId === org.id)
    const months = []
    const d = new Date()
    for (let i = 5; i >= 0; i--) {
      const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)).toISOString().slice(0, 7)
      const r = rows.find((x) => x.month === m)
      months.push({ month: m, sent: r?.sent ?? 0, received: r?.received ?? 0, accepted: r?.accepted ?? 0, declined: r?.declined ?? 0, closed: r?.closed ?? 0 })
    }
    const content = await hub.orgContributions(org.id)
    const team = (await users.all()).filter((u) => u.orgId === org.id && u.status === 'active').length
    const open = (await referrals.all()).filter((r) => r.toOrg === org.id && ['sent', 'accepted'].includes(r.status)).length
    return {
      months,
      openReferrals: CAPABILITIES[org.type].referrals ? open : null,
      content: { published: content.filter((c) => c.status === 'approved').length, pending: content.filter((c) => ['pending', 'changes'].includes(c.status)).length },
      team,
      platform: await platformStats(),
    }
  }

  async function platformStats() {
    const active = (await orgs.all()).filter((o) => o.status === 'active')
    const byType = Object.fromEntries(ORG_TYPES.map((t) => [t, active.filter((o) => o.type === t).length]))
    const total = (await counters.all()).reduce((n, r) => n + r.sent, 0)
    // Small totals are suppressed: a count of 1 or 2 could point to a person.
    return { organisations: byType, referralsTotal: total < 5 ? null : total, ...(await hub.stats()) }
  }

  // ---------- Routes ----------

  async function route(req, res, pathname, url) {
    if (!pathname.startsWith('/api/partners')) return false
    await purge()
    const method = req.method
    let m

    // ----- Public -----
    if (pathname === '/api/partners/directory' && method === 'GET') {
      const list = (await orgs.all()).filter((o) => o.status === 'active' && CAPABILITIES[o.type].directory)
      return send(res, 200, { organisations: list.map(directoryEntry) })
    }

    if (pathname === '/api/partners/register' && method === 'POST') {
      const body = await readJson(req, 16 * 1024)
      const type = pick(body.type, ORG_TYPES)
      if (!type) throw new HttpError(422, 'invalid_type')
      const profile = profileFields(body.profile ?? {}, type)
      const legalId = text(body.legalId, L.legalId)
      if (legalId.length < 3) throw new HttpError(422, 'legal_id_required')
      const verification = text(body.verification, L.verification)
      if (verification.length < 10) throw new HttpError(422, 'verification_required')
      const username = String(body.username ?? '').toLowerCase().trim()
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new HttpError(422, 'invalid_username')
      if (String(body.password ?? '').length < L.password) throw new HttpError(422, 'weak_password')
      const displayName = text(body.displayName, L.displayName)
      if (displayName.length < 2) throw new HttpError(422, 'invalid_display_name')
      limits.register(visitorOf(req))
      if ((await users.all()).some((u) => u.username === username)) throw new HttpError(409, 'username_taken')
      const org = { id: randomUUID(), ref: newRef(), type, status: 'pending', createdAt: today(), profile, draft: null, availability: null, legalId, verification, message: '' }
      ;(await orgs.all()).push(org)
      await orgs.save()
      ;(await users.all()).push({
        id: randomUUID(),
        orgId: org.id,
        username,
        displayName,
        passHash: await hashPassword(String(body.password)),
        role: 'owner',
        status: 'active',
        createdAt: today(),
        totp: null,
        lastStep: -1,
        mustChangePassword: false,
      })
      await users.save()
      return send(res, 202, { status: 'pending' })
    }

    // ----- Authentication -----
    if (pathname === '/api/partners/login' && method === 'POST') {
      const body = await readJson(req)
      limits.loginVisitor(visitorOf(req))
      if (body.adminKey !== undefined) {
        if (!adminDigest) throw new HttpError(503, 'admin_disabled')
        if (!isAdminKey(body.adminKey)) throw new HttpError(401, 'invalid_credentials')
        return send(res, 200, { token: openSession({ admin: true }), admin: true })
      }
      const username = String(body.username ?? '').toLowerCase().trim()
      limits.loginUser(sha256(username))
      const user = (await users.all()).find((u) => u.username === username)
      const ok = await checkPassword(body.password, user?.passHash)
      if (!ok || !user) throw new HttpError(401, 'invalid_credentials')
      const org = (await orgs.all()).find((o) => o.id === user.orgId)
      if (user.status !== 'active') throw new HttpError(403, 'account_disabled')
      if (!org || ['suspended', 'rejected'].includes(org.status)) throw new HttpError(403, `org_${org?.status ?? 'rejected'}`)
      if (user.totp) {
        const ticket = randomBytes(24).toString('base64url')
        tickets.set(sha256(ticket), { userId: user.id, exp: Date.now() + TICKET_MS })
        return send(res, 200, { step: 'totp', ticket })
      }
      user.lastLoginAt = nowIso()
      await users.save()
      return send(res, 200, { token: openSession({ userId: user.id }) })
    }

    if (pathname === '/api/partners/login/totp' && method === 'POST') {
      const body = await readJson(req)
      limits.totp(visitorOf(req))
      const key = sha256(String(body.ticket ?? ''))
      const t = tickets.get(key)
      if (!t || t.exp < Date.now()) {
        tickets.delete(key)
        throw new HttpError(401, 'ticket_expired')
      }
      const user = (await users.all()).find((u) => u.id === t.userId)
      const step = user?.totp && verifyTotp(user.totp.secret, body.code, user.lastStep)
      if (!step) throw new HttpError(401, 'invalid_code')
      tickets.delete(key)
      Object.assign(user, { lastStep: step, lastLoginAt: nowIso() })
      await users.save()
      return send(res, 200, { token: openSession({ userId: user.id }) })
    }

    if (pathname === '/api/partners/logout' && method === 'POST') {
      sessions.delete(sha256(bearer(req)))
      return send(res, 200, { status: 'logged_out' })
    }

    // ----- Administration (platform admin: verifies organisations, never sees referrals) -----
    if (pathname.startsWith('/api/partners/admin/')) {
      const actor = await requireAdmin(req)

      if (pathname === '/api/partners/admin/orgs' && method === 'GET') {
        const status = url.searchParams.get('status') || 'pending'
        const all = await users.all()
        const list = (await orgs.all())
          .filter((o) => (status === 'draft' ? o.draft : o.status === status))
          .map((o) => {
            const owner = all.find((u) => u.orgId === o.id && u.role === 'owner')
            return { ...privateOrg(o), legalId: o.legalId, verification: o.verification ?? null, owner: owner ? { username: owner.username, displayName: owner.displayName } : null }
          })
        return send(res, 200, { organisations: list })
      }

      if ((m = pathname.match(/^\/api\/partners\/admin\/orgs\/([\w-]+)$/)) && method === 'POST') {
        const body = await readJson(req)
        const org = (await orgs.all()).find((o) => o.id === m[1])
        if (!org) throw new HttpError(404, 'not_found')
        const action = body.action
        const message = text(body.message, 600)
        if (action === 'verify') {
          if (!['pending', 'suspended'].includes(org.status)) throw new HttpError(409, 'invalid_state')
          Object.assign(org, { status: 'active', decidedAt: today(), reverifyAt: new Date(Date.now() + VERIFY_VALID_DAYS * DAY).toISOString().slice(0, 10), message: '' })
          // The documents described here were only needed for the decision.
          delete org.verification
        } else if (action === 'reject') {
          if (org.status !== 'pending') throw new HttpError(409, 'invalid_state')
          Object.assign(org, { status: 'rejected', decidedAt: today(), message })
          delete org.verification
        } else if (action === 'suspend') {
          if (org.status !== 'active') throw new HttpError(409, 'invalid_state')
          Object.assign(org, { status: 'suspended', message })
          for (const u of (await users.all()).filter((x) => x.orgId === org.id)) dropSessionsOf(u.id)
        } else if (action === 'approveProfile' || action === 'rejectProfile') {
          if (!org.draft) throw new HttpError(409, 'no_draft')
          if (action === 'approveProfile') org.profile = org.draft
          org.draft = null
          org.message = action === 'rejectProfile' ? message : ''
        } else throw new HttpError(400, 'invalid_action')
        await orgs.save()
        await record(actor, `org_${action}`, org.ref)
        return send(res, 200, { id: org.id, status: org.status })
      }

      if (pathname === '/api/partners/admin/stats' && method === 'GET') {
        const all = await orgs.all()
        const byStatus = Object.fromEntries(['pending', 'active', 'suspended', 'rejected'].map((s) => [s, all.filter((o) => o.status === s).length]))
        const rows = await counters.all()
        const months = [...new Set(rows.map((r) => r.month))].sort().slice(-6)
        const monthly = months.map((mo) => {
          const sum = (k) => rows.filter((r) => r.month === mo).reduce((n, r) => n + r[k], 0)
          return { month: mo, sent: sum('sent'), accepted: sum('accepted'), closed: sum('closed') }
        })
        return send(res, 200, { byStatus, platform: await platformStats(), monthly, drafts: all.filter((o) => o.draft).length })
      }

      if (pathname === '/api/partners/admin/audit' && method === 'GET') {
        // Replies to women's messages stay in each organisation's own log: the platform sees nothing of them.
        const entries = (await audit.all()).filter((a) => !a.action.startsWith('message_'))
        return send(res, 200, { entries: entries.slice(-300).reverse() })
      }
      throw new HttpError(404, 'not_found')
    }

    // ----- Own account (also during first-login setup) -----
    if (pathname === '/api/partners/me' && method === 'GET') {
      const actor = await actorOf(req)
      if (!actor) throw new HttpError(401, 'unauthorized')
      if (actor.admin) return send(res, 200, { admin: true })
      return send(res, 200, { user: publicUser(actor.user), org: privateOrg(actor.org), setup: setupNeeded(actor.user), twoFactorMode: twoFactor })
    }

    if (pathname === '/api/partners/password' && method === 'POST') {
      const { user } = await requireUser(req, { setup: true, active: false })
      const body = await readJson(req)
      if (!(await checkPassword(body.current, user.passHash))) throw new HttpError(401, 'invalid_credentials')
      const next = String(body.next ?? '')
      if (next.length < L.password) throw new HttpError(422, 'weak_password')
      if (next === body.current) throw new HttpError(422, 'same_password')
      Object.assign(user, { passHash: await hashPassword(next), mustChangePassword: false })
      await users.save()
      return send(res, 200, { status: 'changed' })
    }

    if (pathname === '/api/partners/totp/setup' && method === 'POST') {
      const actor = await requireUser(req, { setup: true, active: false })
      if (actor.user.totp) throw new HttpError(409, 'already_enabled')
      // Kept in the session until confirmed with a first code.
      actor.session.pendingSecret = newSecret()
      return send(res, 200, { secret: actor.session.pendingSecret, uri: otpauthUri(actor.session.pendingSecret, actor.user.username) })
    }

    if (pathname === '/api/partners/totp/enable' && method === 'POST') {
      const actor = await requireUser(req, { setup: true, active: false })
      limits.totp(actor.user.id)
      const secret = actor.session.pendingSecret
      if (!secret) throw new HttpError(409, 'no_setup')
      const step = verifyTotp(secret, (await readJson(req)).code)
      if (!step) throw new HttpError(422, 'invalid_code')
      Object.assign(actor.user, { totp: { secret, enabledAt: today() }, lastStep: step })
      delete actor.session.pendingSecret
      await users.save()
      await record(actor, 'totp_enabled', actor.user.id)
      return send(res, 200, { status: 'enabled' })
    }

    if (pathname === '/api/partners/totp/disable' && method === 'POST') {
      const actor = await requireUser(req, { active: false })
      if (twoFactor === 'required') throw new HttpError(403, 'two_factor_required')
      if (!(await checkPassword((await readJson(req)).password, actor.user.passHash))) throw new HttpError(401, 'invalid_credentials')
      actor.user.totp = null
      await users.save()
      await record(actor, 'totp_disabled', actor.user.id)
      return send(res, 200, { status: 'disabled' })
    }

    if (pathname === '/api/partners/sessions/revoke' && method === 'POST') {
      const actor = await requireUser(req, { active: false })
      dropSessionsOf(actor.user.id)
      return send(res, 200, { status: 'revoked' })
    }

    // ----- Organisation profile and availability -----
    if (pathname === '/api/partners/profile' && method === 'PUT') {
      const actor = await requireUser(req, { roles: ['owner', 'manager'], active: false })
      const profile = profileFields(await readJson(req, 16 * 1024), actor.org.type)
      // Before verification the profile is private; afterwards changes wait for the admin.
      if (actor.org.status === 'active') actor.org.draft = profile
      else actor.org.profile = profile
      await orgs.save()
      await record(actor, 'profile_updated', actor.org.ref)
      return send(res, 200, { org: privateOrg(actor.org) })
    }

    if (pathname === '/api/partners/availability' && method === 'PUT') {
      const actor = await requireUser(req, { cap: 'availability' })
      const body = await readJson(req)
      const accepting = pick(body.accepting, ACCEPTING)
      if (!accepting) throw new HttpError(422, 'invalid_availability')
      let places = null
      if (actor.org.profile.hasShelter) {
        places = Number(body.places)
        if (!Number.isInteger(places) || places < 0 || places > 500) throw new HttpError(422, 'invalid_places')
      }
      actor.org.availability = { accepting, places, updatedAt: new Date().toISOString() }
      await orgs.save()
      await record(actor, 'availability_updated', actor.org.ref)
      return send(res, 200, { availability: { ...actor.org.availability, stale: false } })
    }

    if (pathname === '/api/partners/network' && method === 'GET') {
      const actor = await requireUser(req, { cap: 'referrals' })
      const list = (await orgs.all()).filter((o) => o.id !== actor.org.id && o.status === 'active' && CAPABILITIES[o.type].referrals)
      return send(res, 200, { organisations: list.map(networkEntry) })
    }

    // ----- Referrals (between verified centres, associations and hospital units only) -----
    if (pathname === '/api/partners/referrals' && method === 'GET') {
      const actor = await requireUser(req, { cap: 'referrals' })
      const box = url.searchParams.get('box') === 'out' ? 'out' : 'in'
      const list = (await referrals.all())
        .filter((r) => (box === 'out' ? r.fromOrg : r.toOrg) === actor.org.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return send(res, 200, { referrals: await Promise.all(list.map((r) => referralView(r, actor.org))) })
    }

    if (pathname === '/api/partners/referrals' && method === 'POST') {
      const actor = await requireUser(req, { cap: 'referrals' })
      limits.write(actor.org.id)
      const body = await readJson(req)
      const to = (await orgs.all()).find((o) => o.ref === body.to && o.status === 'active' && CAPABILITIES[o.type].referrals)
      if (!to || to.id === actor.org.id) throw new HttpError(422, 'invalid_recipient')
      const services = subset(body.services, PARTNER_SERVICES)
      if (services.length === 0) throw new HttpError(422, 'services_required')
      const urgency = pick(body.urgency, URGENCY)
      const safeContact = pick(body.safeContact, SAFE_CONTACT)
      if (!urgency || !safeContact) throw new HttpError(422, 'invalid_referral')
      // Informed consent, recorded with its scope: she agreed to this organisation, for these services.
      if (body.consent !== true) throw new HttpError(422, 'consent_required')
      const r = {
        id: randomUUID(),
        code: caseCode(),
        fromOrg: actor.org.id,
        toOrg: to.id,
        services,
        urgency,
        language: pick(body.language, PARTNER_LANGUAGES),
        children: body.children === true,
        safeContact,
        consent: { given: true, date: today(), scope: services, recipient: to.ref },
        // Names, phone numbers, e-mails and addresses are masked: details are given by phone.
        note: text(redact(text(body.note, L.note * 2)), L.note),
        status: 'sent',
        createdAt: nowIso(),
        createdBy: actor.user.id,
      }
      ;(await referrals.all()).push(r)
      await referrals.save()
      await count(actor.org.id, 'sent')
      await count(to.id, 'received')
      await record(actor, 'referral_sent', r.code)
      return send(res, 201, { referral: await referralView(r, actor.org) })
    }

    if ((m = pathname.match(/^\/api\/partners\/referrals\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireUser(req, { cap: 'referrals' })
      const body = await readJson(req)
      const r = (await referrals.all()).find((x) => x.id === m[1] && (x.fromOrg === actor.org.id || x.toOrg === actor.org.id))
      // Same answer for "does not exist" and "not yours".
      if (!r) throw new HttpError(404, 'not_found')
      const incoming = r.toOrg === actor.org.id
      const action = body.action
      if (action === 'cancel' && !incoming && r.status === 'sent') r.status = 'cancelled'
      else if (action === 'accept' && incoming && r.status === 'sent') {
        r.status = 'accepted'
        await count(actor.org.id, 'accepted')
      } else if (action === 'decline' && incoming && r.status === 'sent') {
        const reason = pick(body.reason, DECLINE_REASONS)
        if (!reason) throw new HttpError(422, 'reason_required')
        Object.assign(r, { status: 'declined', reason })
        await count(actor.org.id, 'declined')
      } else if (action === 'close' && incoming && r.status === 'accepted') {
        const outcome = pick(body.outcome, CLOSE_OUTCOMES)
        if (!outcome) throw new HttpError(422, 'outcome_required')
        Object.assign(r, { status: 'closed', outcome })
        await count(actor.org.id, 'closed')
      } else throw new HttpError(409, 'invalid_action')
      r.decidedAt = nowIso()
      await referrals.save()
      await record(actor, `referral_${action}`, r.code)
      return send(res, 200, { referral: await referralView(r, actor.org) })
    }

    // ----- Team -----
    if (pathname === '/api/partners/team' && method === 'GET') {
      const actor = await requireUser(req, { roles: ['owner', 'manager'], active: false })
      return send(res, 200, { users: (await users.all()).filter((u) => u.orgId === actor.org.id).map(publicUser) })
    }

    if (pathname === '/api/partners/team' && method === 'POST') {
      const actor = await requireUser(req, { roles: ['owner', 'manager'] })
      limits.write(actor.org.id)
      const body = await readJson(req)
      const role = pick(body.role, ['manager', 'staff'])
      // Only the owner can create managers.
      if (!role || (role === 'manager' && actor.user.role !== 'owner')) throw new HttpError(403, 'forbidden')
      const username = String(body.username ?? '').toLowerCase().trim()
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new HttpError(422, 'invalid_username')
      const displayName = text(body.displayName, L.displayName)
      if (displayName.length < 2) throw new HttpError(422, 'invalid_display_name')
      if ((await users.all()).some((u) => u.username === username)) throw new HttpError(409, 'username_taken')
      const password = tempPassword()
      const user = { id: randomUUID(), orgId: actor.org.id, username, displayName, passHash: await hashPassword(password), role, status: 'active', createdAt: today(), totp: null, lastStep: -1, mustChangePassword: true }
      ;(await users.all()).push(user)
      await users.save()
      await record(actor, 'member_added', user.id)
      // Shown once to the person who created the account; only its hash is stored.
      return send(res, 201, { user: publicUser(user), temporaryPassword: password })
    }

    if ((m = pathname.match(/^\/api\/partners\/team\/([\w-]+)$/)) && method === 'POST') {
      const actor = await requireUser(req, { roles: ['owner', 'manager'] })
      const body = await readJson(req)
      const target = (await users.all()).find((u) => u.id === m[1] && u.orgId === actor.org.id)
      if (!target) throw new HttpError(404, 'not_found')
      // Nobody changes the owner here, nobody changes themselves, and managers only manage staff.
      if (target.role === 'owner' || target.id === actor.user.id || (actor.user.role === 'manager' && target.role !== 'staff')) throw new HttpError(403, 'forbidden')
      let extra = {}
      if (body.action === 'disable') {
        target.status = 'disabled'
        dropSessionsOf(target.id)
      } else if (body.action === 'enable') target.status = 'active'
      else if (body.action === 'reset') {
        const password = tempPassword()
        Object.assign(target, { passHash: await hashPassword(password), mustChangePassword: true, totp: null, lastStep: -1 })
        dropSessionsOf(target.id)
        extra = { temporaryPassword: password }
      } else if (body.action === 'role') {
        if (actor.user.role !== 'owner') throw new HttpError(403, 'forbidden')
        const role = pick(body.role, ['manager', 'staff'])
        if (!role) throw new HttpError(422, 'invalid_role')
        target.role = role
      } else if (body.action === 'remove') {
        await users.replace((await users.all()).filter((u) => u !== target))
        dropSessionsOf(target.id)
        await record(actor, 'member_removed', target.id)
        return send(res, 200, { status: 'removed' })
      } else throw new HttpError(400, 'invalid_action')
      await users.save()
      await record(actor, `member_${body.action}`, target.id)
      return send(res, 200, { user: publicUser(target), ...extra })
    }

    // ----- Content: published through the same moderation as experts' contributions -----
    if (pathname === '/api/partners/content' && method === 'GET') {
      const actor = await requireUser(req, { cap: 'content' })
      return send(res, 200, { contributions: await hub.orgContributions(actor.org.id) })
    }

    if (pathname === '/api/partners/content' && method === 'POST') {
      const actor = await requireUser(req, { cap: 'content', roles: ['owner', 'manager'] })
      const result = await hub.submitOrgContribution(actor.org.id, await readJson(req, 32 * 1024))
      await record(actor, 'content_submitted', result.ref)
      return send(res, 201, result)
    }

    if ((m = pathname.match(/^\/api\/partners\/content\/([\w-]{6,20})\/withdraw$/)) && method === 'POST') {
      const actor = await requireUser(req, { cap: 'content', roles: ['owner', 'manager'] })
      const result = await hub.withdrawOrgContribution(actor.org.id, m[1])
      await record(actor, 'content_withdrawn', m[1])
      return send(res, 200, result)
    }

    // ----- Messages from women (server/messages.js) -----
    // Any member of a verified organisation can answer; owners and managers decide whether it receives new ones.
    if (pathname === '/api/partners/messages' && method === 'GET') {
      const actor = await requireUser(req, { cap: 'messages' })
      return send(res, 200, { enabled: Boolean(actor.org.messaging), conversations: await messages.inbox({ kind: 'org', id: actor.org.id }) })
    }

    if (pathname === '/api/partners/messaging' && method === 'PUT') {
      const actor = await requireUser(req, { cap: 'messages', roles: ['owner', 'manager'] })
      messages.ensureOpen()
      actor.org.messaging = (await readJson(req)).enabled === true
      await orgs.save()
      await record(actor, actor.org.messaging ? 'messaging_on' : 'messaging_off', actor.org.ref)
      return send(res, 200, { enabled: actor.org.messaging })
    }

    if ((m = pathname.match(/^\/api\/partners\/messages\/([\w-]+)$/)) && ['GET', 'POST'].includes(method)) {
      const actor = await requireUser(req, { cap: 'messages' })
      const owner = { kind: 'org', id: actor.org.id }
      if (method === 'GET') return send(res, 200, { conversation: await messages.read(owner, m[1]) })
      const body = await readJson(req, MESSAGE_BODY_LIMIT)
      const conversation = await messages.act(owner, m[1], body, actor.user.displayName)
      // The case reference only, never the text.
      await record(actor, `message_${body.action}`, conversation.ref)
      return send(res, 200, { conversation })
    }

    // ----- Statistics and activity log -----
    if (pathname === '/api/partners/stats' && method === 'GET') {
      const actor = await requireUser(req)
      return send(res, 200, await orgStats(actor.org))
    }

    if (pathname === '/api/partners/audit' && method === 'GET') {
      const actor = await requireUser(req, { roles: ['owner'], active: false })
      return send(res, 200, { entries: (await audit.all()).filter((a) => a.orgId === actor.org.id).slice(-200).reverse() })
    }

    throw new HttpError(404, 'not_found')
  }

  /** Used by the hub to attribute and publish organisations' contributions. */
  async function orgOf(id) {
    const o = (await orgs.all()).find((x) => x.id === id)
    return o ? { name: o.profile.name, type: o.type, active: o.status === 'active' } : null
  }

  /** Verified organisations that may receive women's messages (server/messages.js). */
  async function messageRecipients() {
    return (await orgs.all())
      .filter((o) => o.status === 'active' && CAPABILITIES[o.type].messages)
      .map((o) => ({ kind: 'org', id: o.id, accepting: Boolean(o.messaging), ...directoryEntry(o) }))
  }

  return { route, orgOf, messageRecipients }
}
