import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { redact } from '../src/lib/redact.js'

export const BODY_LIMIT = 8 * 1024

// Built from escapes so the source stays free of invisible characters.
export const INVISIBLES = new RegExp(
  '[' +
    ['\\u0000-\\u0008', '\\u000B', '\\u000C', '\\u000E-\\u001F', '\\u007F', '\\u200B-\\u200F', '\\u202A-\\u202E', '\\u2066-\\u2069'].join('') +
    ']',
  'g',
)

export class HttpError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
  }
}

/** Plain text, without invisible or bidi control characters. Never HTML. */
export function cleanText(raw, max) {
  const text = String(raw ?? '')
    .normalize('NFC')
    .replace(INVISIBLES, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return max ? text.slice(0, max) : text
}

/** Strips anything that could identify the author or break the layout. */
export function sanitizeStory(raw) {
  return cleanText(redact(cleanText(raw)))
}

/** A JSON file holding one array, written atomically. Loaded once, kept in memory. */
export function createStore(file) {
  let cache = null
  let loading = null
  let writing = Promise.resolve()

  async function load() {
    try {
      return JSON.parse(await readFile(file, 'utf8'))
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
      return []
    }
  }

  async function all() {
    if (cache) return cache
    // Concurrent first requests must share one array, particularly when consuming a recovery phrase.
    loading ??= load().then((list) => (cache ??= list)).finally(() => { loading = null })
    return loading
  }

  async function replace(list) {
    cache = list
    return save()
  }

  function save() {
    const snapshot = JSON.stringify(cache, null, 2)
    writing = writing.then(async () => {
      await mkdir(path.dirname(file), { recursive: true })
      const tmp = `${file}.${process.pid}.tmp`
      // Owner-only permissions where the platform supports them.
      await writeFile(tmp, snapshot, { mode: 0o600 })
      await rename(tmp, file)
    })
    return writing
  }

  return { all, save, replace }
}

export function send(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

export async function readJson(req, limit = BODY_LIMIT) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new HttpError(413, 'too_large')
    chunks.push(chunk)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object')
    return value
  } catch {
    throw new HttpError(400, 'invalid_json')
  }
}

/** Sliding one-window rate limiter keyed by an opaque string (salted hash, account id…). */
export function createLimiter(max, windowMs) {
  const hits = new Map()
  return (key) => {
    const now = Date.now()
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs)
    if (recent.length >= max) throw new HttpError(429, 'rate_limited')
    recent.push(now)
    hits.set(key, recent)
  }
}
