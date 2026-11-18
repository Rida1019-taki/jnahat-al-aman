import { IMPACT_EVENTS } from '../src/lib/impact.js'
import { HttpError, createLimiter, createStore, readJson, send } from './http.js'

const RETENTION_DAYS = 400
const WINDOW_DAYS = 90
const DAY = 24 * 60 * 60 * 1000

const today = () => new Date().toISOString().slice(0, 10)

/**
 * Anonymous impact counters: one { day, event, count } row per day and event.
 * No IP, no identifier, no cookie, no page address, no time of day is stored.
 * Visitors are only rate-limited in memory, by the same salted hash as the rest of the API.
 */
export function createImpact({ file, visitorOf, hubStats }) {
  const counters = createStore(file)
  const limit = createLimiter(120, 60 * 60 * 1000)

  async function increment(event) {
    const list = await counters.all()
    const day = today()
    const row = list.find((r) => r.day === day && r.event === event)
    if (row) row.count += 1
    else list.push({ day, event, count: 1 })
    const oldest = new Date(Date.now() - RETENTION_DAYS * DAY).toISOString().slice(0, 10)
    await counters.replace(list.filter((r) => r.day >= oldest))
  }

  async function summary() {
    const since = new Date(Date.now() - WINDOW_DAYS * DAY).toISOString().slice(0, 10)
    const totals = Object.fromEntries(IMPACT_EVENTS.map((e) => [e, 0]))
    for (const r of await counters.all()) if (r.day >= since && r.event in totals) totals[r.event] += r.count
    return { windowDays: WINDOW_DAYS, totals, ...(await hubStats()) }
  }

  async function route(req, res, pathname) {
    if (pathname !== '/api/impact') return false
    if (req.method === 'GET') return send(res, 200, await summary())
    if (req.method === 'POST') {
      const { event } = await readJson(req, 256)
      if (!IMPACT_EVENTS.includes(event)) throw new HttpError(422, 'invalid_event')
      limit(visitorOf(req))
      await increment(event)
      return send(res, 202, { status: 'counted' })
    }
    throw new HttpError(405, 'method_not_allowed')
  }

  return { route }
}
