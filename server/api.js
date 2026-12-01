import { createHash, randomBytes } from 'node:crypto'
import path from 'node:path'
import { buildSystemPrompt } from '../src/lib/aiPrompt.js'
import { contextMessage, retrieve } from '../src/lib/chat/retrieve.js'
import { redact } from '../src/lib/redact.js'
import { createHub } from './hub.js'
import { HttpError, INVISIBLES, readJson, send } from './http.js'
import { createImpact } from './impact.js'
import { createMessages } from './messages.js'
import { createPartners } from './partners.js'

export { sanitizeStory } from './http.js'
export { STORY_CHECKS as REVIEW_CHECKS } from '../src/lib/hub.js'

const CHAT_BODY_LIMIT = 32 * 1024
const RATE_WINDOW_MS = 60 * 60 * 1000
const CHAT_MAX_PER_HOUR = 40
const CHAT_HISTORY = 12
const CHAT_MESSAGE_MAX = 1200
const CHAT_TIMEOUT_MS = 25000

/** Keeps only well-formed, recent turns; the client is not trusted to send a sane history. */
export function cleanHistory(messages) {
  if (!Array.isArray(messages)) throw new HttpError(400, 'invalid_messages')
  const turns = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: redact(m.content.replace(INVISIBLES, '')).trim().slice(0, CHAT_MESSAGE_MAX) }))
    .filter((m) => m.content)
    .slice(-CHAT_HISTORY)
  if (turns.length === 0 || turns.at(-1).role !== 'user') throw new HttpError(400, 'invalid_messages')
  return turns
}

export function createApi({ dataFile, adminToken, trustProxy = false, storiesOpen = false, ai = {}, fetchImpl = globalThis.fetch, partner2fa = 'required', messagesKey = '' }) {
  // Visitors are tracked only in memory, as salted hashes, and forgotten on restart.
  const salt = randomBytes(16)
  const chatsByVisitor = new Map()
  const aiEnabled = Boolean(ai.apiKey)
  const systemPrompt = aiEnabled ? buildSystemPrompt() : ''

  const visitorOf = (req) => {
    const forwarded = trustProxy ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : ''
    const ip = forwarded || req.socket.remoteAddress || 'unknown'
    return createHash('sha256').update(salt).update(ip).digest('hex')
  }

  // The hub publishes partners' contributions, and partners submit through the hub: bound late.
  // Messages go to organisations or experts, whose inboxes live in partners and the hub: bound late too.
  let partners = null
  let hub = null
  const messages = createMessages({
    dataFile,
    key: messagesKey,
    visitorOf,
    recipients: async () => [...(await partners.messageRecipients()), ...(await hub.messageRecipients())],
  })
  hub = createHub({ dataFile, adminToken, storiesOpen, visitorOf, orgOf: (id) => partners.orgOf(id), messages })
  partners = createPartners({ dataFile, adminToken, visitorOf, hub, messages, twoFactor: partner2fa === 'optional' ? 'optional' : 'required' })
  const base = path.basename(dataFile, '.json')
  const impact = createImpact({
    file: path.join(path.dirname(dataFile), base === 'stories' ? 'impact.json' : `${base}.impact.json`),
    visitorOf,
    hubStats: hub.stats,
  })

  const rateLimit = (visitor, map, max) => {
    const now = Date.now()
    const recent = (map.get(visitor) || []).filter((t) => now - t < RATE_WINDOW_MS)
    if (recent.length >= max) throw new HttpError(429, 'rate_limited')
    recent.push(now)
    map.set(visitor, recent)
  }

  // Messages are relayed to the provider and never logged or stored here.
  async function askModel(messages, context) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS)
    try {
      const res = await fetchImpl(`${(ai.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.apiKey}` },
        body: JSON.stringify({
          model: ai.model || 'gpt-4o-mini',
          temperature: 0.3,
          max_tokens: 450,
          messages: [{ role: 'system', content: systemPrompt }, { role: 'system', content: context }, ...messages],
        }),
      })
      if (!res.ok) throw new HttpError(502, 'ai_unavailable')
      const data = await res.json()
      const reply = data?.choices?.[0]?.message?.content?.trim()
      if (!reply) throw new HttpError(502, 'ai_unavailable')
      return reply
    } catch (err) {
      if (err instanceof HttpError) throw err
      throw new HttpError(502, 'ai_unavailable')
    } finally {
      clearTimeout(timer)
    }
  }

  async function route(req, res, pathname, url) {
    const method = req.method

    if (pathname === '/api/chat/status' && method === 'GET') {
      return send(res, 200, { ai: aiEnabled })
    }

    if (pathname === '/api/chat' && method === 'POST') {
      if (!aiEnabled) throw new HttpError(503, 'ai_disabled')
      const body = await readJson(req, CHAT_BODY_LIMIT)
      const messages = cleanHistory(body.messages)
      rateLimit(visitorOf(req), chatsByVisitor, CHAT_MAX_PER_HOUR)
      const found = retrieve(messages.at(-1).content, { experts: await hub.verifiedExperts() })
      const reply = await askModel(messages, contextMessage(found))
      // The same verified items the model saw, so the app can show them as real links.
      return send(res, 200, { reply, refs: { sources: found.sources, orgs: found.orgs, experts: found.experts, links: found.links } })
    }

    // Anonymous, opt-in daily counters (see server/impact.js).
    if ((await impact.route(req, res, pathname)) !== false) return

    // Private messages: her side (see server/messages.js). Inboxes are under partners and the hub.
    if ((await messages.route(req, res, pathname)) !== false) return

    // Partner portal: organisations, referrals, team (see server/partners.js).
    if ((await partners.route(req, res, pathname, url)) !== false) return

    // Stories, experts, contributions, reports and moderation (see server/hub.js).
    if ((await hub.route(req, res, pathname, url)) !== false) return

    throw new HttpError(404, 'not_found')
  }

  /** Returns false when the request is not for the API, so callers can fall through. */
  return async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost')
    const { pathname } = url
    if (!pathname.startsWith('/api/')) return false
    try {
      await route(req, res, pathname, url)
    } catch (err) {
      if (err instanceof HttpError) send(res, err.status, { error: err.code })
      else {
        console.error('[api]', err)
        send(res, 500, { error: 'internal' })
      }
    }
    return true
  }
}
