import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

// Private messages, against the third test server (messaging open, synthetic keys).
// Every name, text and account here is fictional.
const require = createRequire(import.meta.url)
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const ADMIN = { Authorization: 'Bearer synthetic-e2e-admin-key' }
const EXPERT = { username: 'messages.e2e', password: 'synthetic-password-e2e' }

test.use({ baseURL: 'http://localhost:4321' })

/** A verified expert who receives messages: created by the first project, reused by the next. */
async function expertSession(request) {
  let login = await request.post('/api/auth/login', { data: EXPERT })
  if (!login.ok()) {
    await request.post('/api/experts/register', { data: { ...EXPERT, displayName: 'Me Fictive Messages', category: 'lawyer', bio: 'Profil fictif.', areas: ['Famille'], verification: 'Fictif 0000' } })
    const { experts } = await (await request.get('/api/admin/experts?status=pending', { headers: ADMIN })).json()
    await request.post(`/api/admin/experts/${experts.find((e) => e.username === EXPERT.username).id}`, { headers: ADMIN, data: { action: 'verify' } })
    login = await request.post('/api/auth/login', { data: EXPERT })
  }
  const headers = { Authorization: `Bearer ${(await login.json()).token}` }
  expect((await request.put('/api/pro/messaging', { headers, data: { enabled: true } })).ok()).toBe(true)
  return headers
}

async function seriousViolations(page) {
  await page.evaluate(AXE)
  return page.evaluate(async () => {
    const res = await window.axe.run(document, { resultTypes: ['violations'] })
    return res.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
  })
}

test('she writes without an account, keeps her code, reads the answer and deletes everything', async ({ page }) => {
  const problems = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol.startsWith('http')) problems.push(`external request: ${r.url()}`)
  })
  // Measured without animations, which otherwise skew colour contrast mid-transition.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const pro = await expertSession(page.request)

  await page.goto('/#/ecrire')
  await expect(page.locator('main h1')).toHaveText('Écrire à une professionnelle')
  expect(await seriousViolations(page)).toEqual([])
  await page.getByRole('button', { name: 'Écrire un nouveau message' }).click()
  await page.locator('.org').filter({ hasText: 'Me Fictive Messages' }).getByRole('button', { name: 'Écrire', exact: true }).click()

  // Danger words bring the emergency numbers before anything is sent; consent is required.
  await page.getByLabel('Ton message').fill('Il va me tuer, je ne sais pas quoi faire. Mon numéro est 0612345678.')
  await expect(page.locator('[role="alert"] a[href="tel:19"]')).toBeVisible()
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click()
  await expect(page.getByText('Coche la case pour confirmer que tu as compris.')).toBeVisible()
  await page.getByRole('checkbox', { name: /J’ai compris/ }).check({ force: true })
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click()

  const code = (await page.locator('.hub-code').textContent()).trim()
  expect(code).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/)
  await page.getByRole('button', { name: /J’ai gardé mon code/ }).click()
  // Her number was masked on the server.
  await expect(page.locator('.bubble-me')).toContainText('[•••]')
  await expect(page.locator('.bubble-me')).not.toContainText('0612345678')
  await expect(page.getByText('Pas encore de réponse.')).toBeVisible()
  const ref = (await page.getByText(/Référence M-/).textContent()).match(/M-[A-Z2-9]{4}-[A-Z2-9]{4}/)[0]

  // The expert answers from her space; the danger signal reached her first.
  const { conversations } = await (await page.request.get('/api/pro/messages', { headers: pro })).json()
  const received = conversations.find((c) => c.ref === ref)
  expect(received.urgent).toBe(true)
  await page.request.post(`/api/pro/messages/${received.id}`, { headers: pro, data: { action: 'reply', text: 'Réponse fictive : appelle le 19 si tu es en danger.' } })

  await page.getByRole('button', { name: 'Voir s’il y a une réponse' }).click()
  await expect(page.locator('.bubble-bot')).toContainText('Réponse fictive')
  await expect(page.locator('.bubble-bot .speaker-label')).toHaveText('Me Fictive Messages')
  await expect(page.getByText('Une nouvelle réponse.')).toBeVisible()
  expect(await seriousViolations(page)).toEqual([])

  // Leaving forgets the code; typed again (any case, any spacing), it opens the conversation.
  await page.getByRole('button', { name: 'Quitter la conversation' }).click()
  await expect(page.getByText(/Conversation fermée sur ce téléphone/)).toBeVisible()
  await page.getByRole('button', { name: 'J’ai déjà un code' }).click()
  await page.getByLabel('Code secret').fill(code.toLowerCase().replaceAll('-', ' '))
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click()
  await expect(page.locator('.bubble-bot')).toContainText('Réponse fictive')

  // Deleting takes two taps; afterwards the code opens nothing.
  await page.getByRole('button', { name: 'Effacer cette conversation' }).click()
  await page.getByRole('button', { name: /Confirmer : tout effacer/ }).click()
  await expect(page.getByText('Conversation effacée.')).toBeVisible()
  await page.getByRole('button', { name: 'J’ai déjà un code' }).click()
  await page.getByLabel('Code secret').fill(code)
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click()
  await expect(page.getByText(/Code introuvable/)).toBeVisible()

  // Nothing was written on the device.
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('jl.')))).toEqual([])
  expect(problems).toEqual([])
})

test('the expert reads and answers in her space, then closes the conversation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const pro = await expertSession(page.request)
  const { account } = await (await page.request.get('/api/pro/me', { headers: pro })).json()
  const started = await page.request.post('/api/messages', { data: { to: { kind: 'expert', ref: account.ref }, language: 'fr', consent: true, text: 'Question fictive : comment demander le divorce ?' } })
  const { code, conversation } = await started.json()

  await page.goto('/#/espace-pro')
  await page.getByLabel(/^Identifiant/).fill(EXPERT.username)
  await page.getByLabel(/^Mot de passe/).fill(EXPERT.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const inbox = page.getByRole('region', { name: 'Messages des femmes' })
  await expect(inbox.getByRole('checkbox', { name: /Recevoir de nouveaux messages/ })).toBeChecked()
  const row = inbox.locator('li').filter({ hasText: conversation.ref })
  await expect(row.getByText('Attend votre réponse')).toBeVisible()
  expect(await seriousViolations(page)).toEqual([])

  await row.getByRole('button', { name: 'Ouvrir', exact: true }).click()
  await expect(inbox.locator('.bubble-bot')).toContainText('comment demander le divorce')
  await inbox.getByLabel('Votre réponse').fill('Réponse fictive de l’experte.')
  await inbox.getByRole('button', { name: 'Envoyer', exact: true }).click()
  await expect(inbox.locator('.bubble-me')).toContainText('Réponse fictive de l’experte.')
  await inbox.getByRole('button', { name: 'Clore la conversation' }).click()
  await expect(inbox.getByText(/Conversation close/)).toBeVisible()
  expect(await seriousViolations(page)).toEqual([])

  // She sees the answer and that the conversation is closed; then she deletes it.
  const seen = (await (await page.request.post('/api/messages/open', { data: { code } })).json()).conversation
  expect(seen.status).toBe('closed')
  expect(seen.messages.at(-1).text).toBe('Réponse fictive de l’experte.')
  expect((await page.request.post('/api/messages/delete', { data: { code } })).ok()).toBe(true)
})
