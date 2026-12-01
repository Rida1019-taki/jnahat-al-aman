import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto'
import path from 'node:path'
import { matchIntents } from '../src/lib/chat/engine.js'
import { MESSAGE_LANGUAGES, MESSAGE_LIMITS as L, MESSAGE_RETENTION_DAYS, expiresOn } from '../src/lib/messaging.js'
import { redact } from '../src/lib/redact.js'
import { HttpError, cleanText, createLimiter, createStore, readJson, send } from './http.js'

// Private messages between a woman and a verified organisation (server/partners.js) or expert
// (server/hub.js). Closed unless MESSAGES_KEY is set. She has no account: a random code, shown
// once and stored only as a hash, opens her conversation. Message texts are encrypted at rest,
// and a conversation is deleted MESSAGE_RETENTION_DAYS after its last message.

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
export const MESSAGE_BODY_LIMIT = 16 * 1024
// Per-visitor limits rely on IP addresses, which a sender can change: these caps hold whatever the address.
const NEW_PER_RECIPIENT_PER_DAY = 50
const NEW_PER_DAY = 500
// 32 characters, so each random byte maps without bias; no look-alikes (0/O, 1/I).
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

const sha256 = (s) => createHash('sha256').update(s).digest('hex')
// Minute precision is enough for a conversation.
const stamp = () => `${new Date().toISOString().slice(0, 16)}Z`
const randomChars = (n) => [...randomBytes(n)].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
/** Her key to the conversation: 80 random bits. */
const newCode = () => randomChars(16).match(/.{4}/g).join('-')
const normCode = (code) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
/** Case reference for professionals and activity logs. Not secret: it never opens anything. */
const newRef = () => `M-${randomChars(4)}-${randomChars(4)}`
const pick = (value, allowed) => (allowed.includes(value) ? value : null)

/** MESSAGES_KEY: 32 bytes, written as 64 hexadecimal characters or in base64. */
export function parseKey(raw) {
  const value = String(raw ?? '').trim()
  if (!value) return null
  const key = /^[0-9a-f]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64')
  if (key.length !== 32) throw new Error('MESSAGES_KEY must be 32 bytes: 64 hexadecimal characters, or base64.')
  return key
}

/** What professionals see first: danger now (or self-harm), and a girl under 18 (child protection). */
function signals(text) {
  const intents = matchIntents(text).map((m) => m.intent)
  return { urgent: intents.some((i) => i.urgent), minor: intents.some((i) => i.id === 'minor') }
}

/** Counts failed code attempts only; past the limit every attempt is refused, right code or not. */
function createFailureLimit(max, windowMs) {
  const hits = new Map()
  const recent = (key) => (hits.get(key) || []).filter((t) => Date.now() - t < windowMs)
  return {
    check(key) {
      if (recent(key).length >= max) throw new HttpError(429, 'rate_limited')
    },
    fail(key) {
      hits.set(key, [...recent(key), Date.now()])
    },
  }
}

/**
 * `recipients()` lists every verified organisation and expert that could receive messages:
 * { kind: 'org' | 'expert', id, accepting, ref, name, type, …public fields }.
 * `accepting` is false until they switch messages on; their existing conversations go on.
 */
export function createMessages({ dataFile, key: rawKey, visitorOf, recipients }) {
  const key = parseKey(rawKey)
  const enabled = Boolean(key)
  const base = path.basename(dataFile, '.json')
  const store = createStore(path.join(path.dirname(dataFile), base === 'stories' ? 'messages.json' : `${base}.messages.json`))
  const limits = {
    start: createLimiter(5, DAY),
    recipient: createLimiter(NEW_PER_RECIPIENT_PER_DAY, DAY),
    total: createLimiter(NEW_PER_DAY, DAY),
    access: createLimiter(300, HOUR),
    failures: createFailureLimit(30, HOUR),
    her: createLimiter(30, HOUR),
    pro: createLimiter(120, HOUR),
  }
  let lastPurge = 0
  let purging = null

  const alive = (c) => (Date.now() - new Date(c.lastAt).getTime()) / DAY <= MESSAGE_RETENTION_DAYS

  /** Deletes conversations past their date. Runs whether or not messaging is open, so the 7 days always hold. */
  function purge() {
    if (purging) return purging
    if (Date.now() - lastPurge < HOUR) return Promise.resolve()
    lastPurge = Date.now()
    purging = (async () => {
      const list = await store.all()
      const kept = list.filter(alive)
      if (kept.length !== list.length) await store.replace(kept)
    })().finally(() => {
      purging = null
    })
    return purging
  }
  purge().catch((err) => console.error('[messages] purge', err))
  setInterval(() => purge().catch((err) => console.error('[messages] purge', err)), HOUR).unref()

  function ensureOpen() {
    if (!enabled) throw new HttpError(503, 'messages_closed')
  }

  // AES-256-GCM with a fresh 96-bit nonce per message; the conversation id is authenticated too,
  // so a message cannot be moved to another conversation.
  function seal(id, text) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, iv)
    cipher.setAAD(Buffer.from(id))
    const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
    return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url')).join('.')
  }

  function unseal(id, sealed) {
    try {
      const [iv, tag, data] = sealed.split('.').map((part) => Buffer.from(part, 'base64url'))
      const decipher = createDecipheriv('aes-256-gcm', key, iv)
      decipher.setAAD(Buffer.from(id))
      decipher.setAuthTag(tag)
      return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
    } catch {
      // Wrong or changed MESSAGES_KEY, or a damaged file: say so instead of failing halfway.
      throw new HttpError(409, 'unreadable')
    }
  }

  function herText(raw) {
    // Phone numbers, e-mails, links, coordinates and ID numbers are masked; the page tells her before she writes.
    const text = cleanText(redact(cleanText(raw, L.text * 2)), L.text)
    if (text.length < 2) throw new HttpError(422, 'empty_message')
    return text
  }

  function proText(raw) {
    const text = cleanText(raw, L.text)
    if (text.length < 2) throw new HttpError(422, 'empty_message')
    return text
  }

  function add(c, from, text, by) {
    if (c.messages.length >= L.messages) throw new HttpError(409, 'conversation_full')
    const at = stamp()
    c.messages.push({ from, at, ...(by ? { by } : {}), body: seal(c.id, text) })
    c.lastAt = at
    if (from === 'her') {
      const found = signals(text)
      c.urgent ||= found.urgent
      c.minor ||= found.minor
      c.unread.pro += 1
    } else {
      c.unread.her += 1
      c.unread.pro = 0
    }
  }

  // ---------- Views: explicit allow-lists ----------

  const publicRecipient = ({ id: _id, accepting: _accepting, ...rest }) => rest
  const recipientOf = async (c) => (await recipients()).find((r) => r.kind === c.to.kind && r.id === c.to.id) ?? null
  const owns = (owner, c) => c.to.kind === owner.kind && c.to.id === owner.id
  const thread = (c, withAuthors) => c.messages.map((m) => ({ from: m.from, at: m.at, ...(withAuthors && m.by ? { by: m.by } : {}), text: unseal(c.id, m.body) }))

  async function herView(c) {
    const to = await recipientOf(c)
    return {
      ref: c.ref,
      status: c.status,
      to: to ? publicRecipient(to) : null,
      createdAt: c.createdAt,
      lastAt: c.lastAt,
      expiresOn: expiresOn(c.lastAt),
      unread: c.unread.her,
      messages: thread(c, false),
    }
  }

  const summary = (c) => ({
    id: c.id,
    ref: c.ref,
    status: c.status,
    urgent: c.urgent,
    minor: c.minor,
    language: c.language,
    createdAt: c.createdAt,
    lastAt: c.lastAt,
    expiresOn: expiresOn(c.lastAt),
    unread: c.unread.pro,
    count: c.messages.length,
    lastFrom: c.messages.at(-1).from,
  })

  const proView = (c) => ({ ...summary(c), messages: thread(c, true) })

  // ---------- Her side: anonymous, the code is the only key ----------

  async function byCode(req, code) {
    const visitor = visitorOf(req)
    limits.failures.check(visitor)
    limits.access(visitor)
    const norm = normCode(code)
    const hash = norm.length === 16 ? sha256(norm) : null
    const c = hash ? (await store.all()).find((x) => x.codeHash === hash) : null
    if (!c || !alive(c)) {
      limits.failures.fail(visitor)
      throw new HttpError(404, 'not_found')
    }
    return c
  }

  async function route(req, res, pathname) {
    if (pathname !== '/api/messages' && !pathname.startsWith('/api/messages/')) return false
    const method = req.method

    if (pathname === '/api/messages/status' && method === 'GET') {
      return send(res, 200, { open: enabled, retentionDays: MESSAGE_RETENTION_DAYS })
    }
    await purge()

    // Deleting needs no key: she can still erase everything while messaging is closed.
    if (pathname === '/api/messages/delete' && method === 'POST') {
      const c = await byCode(req, (await readJson(req, MESSAGE_BODY_LIMIT)).code)
      await store.replace((await store.all()).filter((x) => x !== c))
      return send(res, 200, { status: 'deleted' })
    }
    ensureOpen()

    if (pathname === '/api/messages/recipients' && method === 'GET') {
      const list = (await recipients()).filter((r) => r.accepting)
      return send(res, 200, { recipients: list.map(publicRecipient) })
    }

    if (method !== 'POST') throw new HttpError(404, 'not_found')
    const body = await readJson(req, MESSAGE_BODY_LIMIT)

    if (pathname === '/api/messages') {
      // Informed consent, enforced here too: not an emergency service, stored encrypted, deleted after a week.
      if (body.consent !== true) throw new HttpError(422, 'consent_required')
      const to = (await recipients()).find((r) => r.accepting && r.kind === body.to?.kind && r.ref === body.to?.ref)
      if (!to) throw new HttpError(422, 'invalid_recipient')
      const text = herText(body.text)
      limits.start(visitorOf(req))
      limits.recipient(`${to.kind}:${to.id}`)
      limits.total('all')
      const code = newCode()
      const now = stamp()
      const c = {
        id: randomUUID(),
        ref: newRef(),
        codeHash: sha256(normCode(code)),
        to: { kind: to.kind, id: to.id },
        language: pick(body.language, MESSAGE_LANGUAGES),
        status: 'open',
        urgent: false,
        minor: false,
        createdAt: now,
        lastAt: now,
        unread: { her: 0, pro: 0 },
        messages: [],
      }
      add(c, 'her', text)
      ;(await store.all()).push(c)
      await store.save()
      return send(res, 201, { code, conversation: await herView(c) })
    }

    if (pathname === '/api/messages/open') {
      const c = await byCode(req, body.code)
      const view = await herView(c)
      if (c.unread.her) {
        c.unread.her = 0
        await store.save()
      }
      return send(res, 200, { conversation: view })
    }

    if (pathname === '/api/messages/send') {
      const c = await byCode(req, body.code)
      if (c.status !== 'open') throw new HttpError(409, 'closed')
      if (!(await recipientOf(c))) throw new HttpError(409, 'recipient_unavailable')
      // Nothing changes unless the conversation can still be read (same MESSAGES_KEY).
      thread(c, false)
      limits.her(c.id)
      add(c, 'her', herText(body.text))
      c.unread.her = 0
      await store.save()
      return send(res, 200, { conversation: await herView(c) })
    }

    throw new HttpError(404, 'not_found')
  }

  // ---------- Professional side: owner = { kind: 'org' | 'expert', id }, checked on every call ----------

  async function mine(owner, id) {
    ensureOpen()
    await purge()
    const c = (await store.all()).find((x) => x.id === id && owns(owner, x))
    // Same answer for "does not exist", "not yours" and "deleted".
    if (!c || !alive(c)) throw new HttpError(404, 'not_found')
    return c
  }

  /** Open first, then danger signals, then those waiting for an answer, then the most recent. */
  async function inbox(owner) {
    ensureOpen()
    await purge()
    return (await store.all())
      .filter((c) => owns(owner, c) && alive(c))
      .sort(
        (a, b) =>
          Number(b.status === 'open') - Number(a.status === 'open') ||
          Number(b.urgent) - Number(a.urgent) ||
          Number(b.messages.at(-1).from === 'her') - Number(a.messages.at(-1).from === 'her') ||
          b.lastAt.localeCompare(a.lastAt),
      )
      .map(summary)
  }

  async function read(owner, id) {
    const c = await mine(owner, id)
    const view = proView(c)
    if (c.unread.pro) {
      c.unread.pro = 0
      await store.save()
    }
    return { ...view, unread: 0 }
  }

  async function reply(owner, id, raw, by) {
    const c = await mine(owner, id)
    if (c.status !== 'open') throw new HttpError(409, 'closed')
    thread(c, false)
    limits.pro(`${owner.kind}:${owner.id}`)
    add(c, 'pro', proText(raw), by)
    await store.save()
    return proView(c)
  }

  async function setStatus(owner, id, status) {
    const c = await mine(owner, id)
    thread(c, false)
    c.status = status === 'closed' ? 'closed' : 'open'
    await store.save()
    return proView(c)
  }

  /** Shared by the organisations' and the experts' routes: reply, close or reopen. */
  async function act(owner, id, body, by) {
    if (body.action === 'reply') return reply(owner, id, body.text, by)
    if (body.action === 'close') return setStatus(owner, id, 'closed')
    if (body.action === 'reopen') return setStatus(owner, id, 'open')
    throw new HttpError(400, 'invalid_action')
  }

  return { enabled, ensureOpen, route, inbox, read, act }
}
