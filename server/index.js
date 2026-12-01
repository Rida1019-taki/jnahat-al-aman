import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApi } from './api.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

try {
  process.loadEnvFile(path.join(root, '.env.local'))
} catch {
  // No local env file: rely on the real environment.
}

const port = Number(process.env.PORT) || 4173
const api = createApi({
  dataFile: process.env.DATA_FILE || path.join(root, 'server', 'data', 'stories.json'),
  adminToken: process.env.ADMIN_TOKEN,
  trustProxy: process.env.TRUST_PROXY === '1',
  // Two-factor authentication is mandatory for the partner portal in production.
  partner2fa: process.env.PARTNER_2FA === 'optional' ? 'optional' : 'required',
  storiesOpen: process.env.STORIES_OPEN === '1',
  ai: { apiKey: process.env.AI_API_KEY, baseUrl: process.env.AI_BASE_URL, model: process.env.AI_MODEL },
  messagesKey: process.env.MESSAGES_KEY,
})

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
}

const securityHeaders = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; media-src 'none'; object-src 'none'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
}

async function serveStatic(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost')
  let file = path.join(dist, decodeURIComponent(pathname))
  if (!file.startsWith(dist)) file = path.join(dist, 'index.html')

  let info = await stat(file).catch(() => null)
  if (!info || info.isDirectory()) {
    file = path.join(dist, 'index.html')
    info = await stat(file).catch(() => null)
  }
  if (!info) {
    res.statusCode = 503
    return res.end('Build missing: run "npm run build" first.')
  }

  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream')
  res.setHeader('Cache-Control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache')
  createReadStream(file).pipe(res)
}

http
  .createServer(async (req, res) => {
    for (const [key, value] of Object.entries(securityHeaders)) res.setHeader(key, value)
    if (await api(req, res)) return
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405
      return res.end()
    }
    await serveStatic(req, res)
  })
  .listen(port, () => {
    console.log(`Jnahat l-Aman listening on http://localhost:${port}`)
    if (!process.env.ADMIN_TOKEN) console.log('ADMIN_TOKEN not set: moderation is disabled.')
    console.log(process.env.AI_API_KEY ? `AI chat mode available (${process.env.AI_MODEL || 'gpt-4o-mini'}).` : 'AI_API_KEY not set: the chatbot runs in local mode only.')
    console.log(process.env.MESSAGES_KEY ? 'Messaging open (MESSAGES_KEY set).' : 'MESSAGES_KEY not set: messaging is closed.')
  })
