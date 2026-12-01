import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createApi } from './server/api.js'

// Mounts the same API used in production, so `npm run dev` is the whole stack.
function jnahatApi(env) {
  const api = createApi({
    dataFile: env.DATA_FILE || path.resolve('server/data/stories.json'),
    adminToken: env.ADMIN_TOKEN,
    storiesOpen: env.STORIES_OPEN === '1',
    ai: { apiKey: env.AI_API_KEY, baseUrl: env.AI_BASE_URL, model: env.AI_MODEL },
    messagesKey: env.MESSAGES_KEY,
    // Local development: 2FA can be skipped to try the partner portal quickly (PARTNER_2FA=required to test it).
    partner2fa: env.PARTNER_2FA || 'optional',
  })
  const mount = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!(await api(req, res))) next()
    })
  }
  return { name: 'jnahat-api', configureServer: mount, configurePreviewServer: mount }
}

const listFiles = (dir, base = dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? listFiles(full, base) : [`/${path.relative(base, full).split(path.sep).join('/')}`]
  })

/**
 * Builds sw.js from src/sw.js with a precache list of every built file, and a version
 * derived from their contents, so a new deploy is detected as an update.
 */
function serviceWorker() {
  const template = () => readFileSync(path.resolve('src/sw.js'), 'utf8')
  const render = (version, precache) => `const VERSION = ${JSON.stringify(version)}\nconst PRECACHE = ${JSON.stringify(precache)}\n${template()}`
  return {
    name: 'jnahat-sw',
    configureServer(server) {
      server.middlewares.use('/sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(render('dev', ['/', '/neutre.html', '/neutre.css']))
      })
    },
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).map((f) => `/${f}`)
      const pub = listFiles(path.resolve('public'))
      const precache = ['/', ...new Set([...built, ...pub])].filter((f) => f !== '/index.html' && f !== '/sw.js').sort()
      const hash = createHash('sha256')
      for (const [name, item] of Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b))) hash.update(name).update(item.code ?? item.source ?? '')
      hash.update(template()).update(precache.join())
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: render(hash.digest('hex').slice(0, 12), precache) })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), jnahatApi(env), serviceWorker()],
    server: { watch: { ignored: ['**/server/data/**'] } },
  }
})
