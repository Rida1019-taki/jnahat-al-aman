import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

// Synthetic data only: no real survivor information is used anywhere in these tests.
const require = createRequire(import.meta.url)
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

const ROUTES = [
  '', 'commencer', 'urgences', 'parler', 'comprendre', 'danger', 'droits', 'plan', 'contacts', 'alerter', 'journal',
  'numerique', 'formations', 'demarches', 'traces', 'aide', 'ecrire', 'sante', 'apres', 'mineures', 'proche', 'respirer', 'temoignages', 'sources',
  'histoires', 'partager', 'solutions', 'espace-pro', 'moderation',
]

/** Collects console errors, page errors, and any request leaving the site. */
function guard(page) {
  const problems = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`))
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol.startsWith('http')) problems.push(`external request: ${r.url()}`)
  })
  return problems
}

async function setLang(page, lang) {
  await page.goto('/')
  await page.evaluate((l) => {
    localStorage.clear()
    if (l !== 'fr') localStorage.setItem('jl.lang', l)
  }, lang)
  await page.reload()
}

for (const lang of ['fr', 'ar', 'fusha', 'en']) {
  test(`every page renders in ${lang}, with the right direction and no external request`, async ({ page }) => {
    const problems = guard(page)
    await setLang(page, lang)
    for (const route of ROUTES) {
      await page.goto(`/#/${route}`)
      await expect(page.locator('main h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'fusha' ? 'ar' : lang)
      await expect(page.locator('html')).toHaveAttribute('dir', ['ar', 'fusha'].includes(lang) ? 'rtl' : 'ltr')
      await expect(page.locator('button.exit')).toBeInViewport()
      // No horizontal scrolling, on desktop or phone.
      const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `horizontal overflow on #/${route}`).toBeLessThanOrEqual(1)
    }
    expect(problems).toEqual([])
  })
}

test('new and returning visitors get the full home page without a simple-mode switch', async ({ page }) => {
  const keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('jl.')).sort())
  const home = page.locator('main .home h1')
  const modeSwitch = page.getByRole('button', { name: /^(Mode simple|الواجهة السهلة)$/ })
  await page.goto('/')
  await expect(home).toBeVisible()
  await expect(modeSwitch).toHaveCount(0)
  expect(await keys()).toEqual([])

  await page.evaluate(() => {
    localStorage.setItem('jl.mode', 'simple')
    localStorage.setItem('jl.slang', 'dar')
    localStorage.setItem('jl.voice', '1')
    localStorage.setItem('jl.lang', 'ar')
  })
  await page.reload()
  await expect(home).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(modeSwitch).toHaveCount(0)
  await expect(page.locator('button.exit')).toBeVisible()
  expect(await keys()).toEqual(['jl.lang'])
})

test('old simple-mode bookmarks open the corresponding full-site tools', async ({ page }) => {
  for (const [route, heading] of [
    ['aman', 'Une minute pour toi'],
    ['qrib', 'Quelqu’un peut t’écouter'],
    ['khatar', 'Est-ce que je suis en danger ?'],
    ['tnffes', 'Une minute pour toi'],
  ]) {
    await page.goto(`/#/${route}`)
    await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible()
    await expect(page.locator('button.exit')).toBeVisible()
  }
})

test('the guided journey offers four entries, goes back, and shows numbers at once for danger', async ({ page }) => {
  await setLang(page, 'fr')
  await page.goto('/#/commencer')
  await expect(page.locator('.journey-option')).toHaveCount(4)

  await page.getByRole('button', { name: /Je cherche de l’aide/ }).click()
  await page.getByRole('button', { name: /J’ai moins de 18 ans/ }).click()
  await expect(page.locator('.journey-path a').first()).toHaveAttribute('href', '#/mineures')
  await page.getByRole('button', { name: /Étape précédente/ }).click()
  await expect(page.getByRole('button', { name: /Pour une proche/ })).toBeVisible()
  await page.getByRole('button', { name: 'Recommencer' }).click()

  await page.getByRole('button', { name: /Je suis en danger maintenant/ }).click()
  await expect(page.locator('.journey-result a[href="tel:19"]')).toBeVisible()
  await expect(page.locator('.journey-result a[href="tel:177"]')).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('jl.')))).toEqual([])
})

test('every emergency number can be called and shows its purpose, scope and source', async ({ page }) => {
  await setLang(page, 'fr')
  await page.goto('/#/urgences')
  for (const n of ['19', '177', '112', '15', '141', '8350', '2511']) {
    const card = page.locator('.number-card', { has: page.locator(`a[href="tel:${n}"]`) })
    await expect(card).toHaveCount(1)
    await expect(card.locator('.number-meta')).toContainText('Où ça marche')
    await expect(card.locator('.number-meta a')).toHaveAttribute('href', /^https:\/\//)
  }
})

test('urgent actions are visible before any questions, including in narrow night-mode RTL', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.language-picker').selectOption('fusha')
  await expect(page.locator('.threshold h1')).toContainText('مساحة لكِ')
  const urgent = page.locator('.nav-urgent')
  await expect(urgent).toBeInViewport()
  await urgent.click()
  for (const route of ['urgences', 'danger']) {
    if (route === 'danger') await page.goto('/#/danger')
    for (const number of ['19', '177']) {
      const link = page.locator(`.urgent-links a[href="tel:${number}"]`)
      await expect(link).toBeInViewport({ ratio: 1 })
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
    await expect(page.locator('.home-return')).toHaveAttribute('href', '#/')
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  expect(await page.evaluate(() => document.scrollingElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
})

test('quick exit opens the local neutral page and Back does not return to the pages read', async ({ page, isMobile }) => {
  await setLang(page, 'fr')
  await page.goto('about:blank')
  await page.goto('/#/')
  await page.locator('main a[href="#/danger"]').first().click()
  // On phones the tab row is replaced by the menu button, as a real user would use it.
  if (isMobile) await page.locator('.tabs-more').click()
  await page.locator('a[href="#/aide"]:visible').first().click()
  await expect(page).toHaveURL(/#\/aide$/)

  if (isMobile) await page.locator('button.exit').click()
  else {
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
  }
  await expect(page).toHaveURL(/\/neutre\.html$/)
  await expect(page).toHaveTitle('Recettes faciles')

  await page.goBack()
  expect(page.url()).not.toMatch(/#\/(danger|aide)/)
})

test('plan, checklist and contacts stay in memory until the user opts in, then can be wiped', async ({ page }) => {
  await setLang(page, 'fr')
  const keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('jl.')).sort())

  await page.goto('/#/demarches')
  await page.locator('.step-item .check').first().click()
  expect(await keys()).toEqual([])
  await page.getByRole('checkbox', { name: /Garder ma liste/ }).check({ force: true })
  expect(await keys()).toEqual(['jl.steps'])
  await page.getByRole('checkbox', { name: /Garder ma liste/ }).uncheck({ force: true })
  expect(await keys()).toEqual([])

  await page.goto('/#/contacts')
  await page.getByRole('button', { name: 'Ajouter un contact' }).click()
  await page.getByLabel(/Surnom/).fill('Tata test')
  await page.getByLabel(/^Numéro/).fill('0600000000')
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await expect(page.locator('.contact-alias')).toHaveText('Tata test')
  expect(await keys()).toEqual([])
  await page.getByRole('checkbox', { name: /Garder mes contacts/ }).check({ force: true })
  expect(await keys()).toEqual(['jl.contacts'])

  // The SOS link only prefills a message; location needs an explicit confirmation.
  await expect(page.getByRole('link', { name: 'Ouvrir dans SMS' })).toHaveAttribute('href', /^sms:\+212600000000\?&body=/)
  await page.getByRole('button', { name: /Ajouter ma position/ }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Annuler' }).click()
  await expect(page.getByRole('link', { name: 'Ouvrir dans SMS' })).not.toHaveAttribute('href', /maps/)

  await page.goto('/#/traces')
  await page.getByRole('button', { name: 'Effacer les données locales de cette application' }).click()
  await page.getByRole('button', { name: /Confirmer/ }).click()
  await page.waitForURL(/#\/$/)
  await expect(page.locator('main h1')).toBeVisible()
  expect(await keys()).toEqual([])
})

test('the journal is encrypted at rest and locks itself after five idle minutes', async ({ page }) => {
  await page.clock.install()
  await setLang(page, 'fr')
  await page.goto('/#/journal')
  const pass = page.locator('input[type=password]')
  await pass.nth(0).fill('synthetic-pass')
  await pass.nth(1).fill('synthetic-pass')
  await page.getByRole('button', { name: 'Créer et ouvrir' }).click()
  await page.locator('textarea').fill('Note synthétique MARQUEUR-TEST')
  await page.getByRole('button', { name: 'Enregistrer la note' }).click()
  await expect(page.getByText('Note enregistrée et chiffrée.')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('jl.vault'))).not.toContain('MARQUEUR-TEST')

  await page.clock.fastForward('05:01')
  await expect(page.getByRole('heading', { name: 'Ouvrir mon journal' })).toBeVisible()
  await expect(page.getByText('MARQUEUR-TEST')).toHaveCount(0)

  await page.locator('input[type=password]').fill('wrong-pass')
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click()
  await expect(page.getByText('Code incorrect.')).toBeVisible()
  await page.locator('input[type=password]').fill('synthetic-pass')
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click()
  await expect(page.getByText('MARQUEUR-TEST').first()).toBeVisible()
})

test('private chat never calls the network; AI mode needs consent and masks personal details', async ({ page }) => {
  await setLang(page, 'fr')
  const sent = []
  await page.route('**/api/chat/status', (r) => r.fulfill({ json: { ai: true } }))
  await page.route('**/api/chat', async (r) => {
    sent.push(r.request().postDataJSON())
    await r.fulfill({ json: { reply: 'Réponse synthétique.' } })
  })
  await page.goto('/#/parler')
  const input = page.locator('#chat-input')
  await input.fill('il va me tuer')
  await input.press('Enter')
  await expect(page.locator('.bubble-bot.is-urgent a[href="tel:19"]')).toBeVisible()
  expect(sent).toEqual([])

  await expect(page.locator('.bubble-bot.is-urgent .speaker-label')).toHaveText('Programme sur ce téléphone')
  await page.getByRole('button', { name: 'Service d’IA extérieur' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.getByRole('button', { name: 'J’ai compris, activer' }).click()
  await input.fill('Mon numéro est 0612345678, mon mail test@example.ma, je suis à 34.02000, -6.84000')
  await input.press('Enter')
  await expect(page.getByText('Réponse synthétique.')).toBeVisible()
  await expect(page.locator('.bubble-bot').last().locator('.speaker-label')).toHaveText('Service d’IA extérieur')
  const body = JSON.stringify(sent.at(-1))
  for (const leak of ['0612345678', 'test@example.ma', '34.02000']) expect(body).not.toContain(leak)

  await page.getByRole('button', { name: 'Revenir au mode privé' }).click()
  await input.fill('comment porter plainte')
  await input.press('Enter')
  await expect(page.locator('.bubble-bot').last()).toContainText('Pour porter plainte')
  expect(sent).toHaveLength(1)
})

test('testimonies are closed: no form and no publication', async ({ page }) => {
  await setLang(page, 'fr')
  await page.goto('/#/temoignages')
  await expect(page.getByRole('heading', { name: 'Pourquoi c’est fermé' })).toBeVisible()
  await expect(page.locator('textarea')).toHaveCount(0)
  const res = await page.request.post('/api/stories', { data: { text: 'x'.repeat(60), consent: true } })
  expect(res.status()).toBe(503)
})

test('offline mode keeps guidance and the private assistant available without network', async ({ page, context }) => {
  await setLang(page, 'fr')
  await page.goto('/#/traces')
  await page.getByRole('checkbox', { name: /Activer le mode hors connexion/ }).click({ force: true })
  await expect(page.getByText(/Activé\./)).toBeVisible({ timeout: 20_000 })
  const urls = await page.evaluate(async () => {
    const names = (await caches.keys()).filter((k) => k.startsWith('jl-'))
    const c = await caches.open(names[0])
    return { caches: names.length, paths: (await c.keys()).map((r) => new URL(r.url).pathname) }
  })
  expect(urls.caches).toBe(1)
  // The offline copy contains app files only, never anything the user typed.
  expect(urls.paths.some((u) => u.startsWith('/api/'))).toBe(false)
  expect(urls.paths).toContain('/neutre.html')

  await context.setOffline(true)
  await page.goto('/#/urgences')
  await expect(page.locator('a[href="tel:8350"]').first()).toBeVisible()
  await expect(page.locator('.status-bar')).toContainText('Hors connexion')
  await page.goto('/#/parler')
  await page.locator('#chat-input').fill('kifach ndir chikaya')
  await page.locator('#chat-input').press('Enter')
  await expect(page.locator('.bubble-bot').last()).toContainText('شكاية')
  await context.setOffline(false)
})

for (const lang of ['fr', 'ar']) {
  test(`key pages have no serious accessibility violations (${lang})`, async ({ page }) => {
    // Measured without the fade-in animation, which otherwise skews colour contrast mid-transition.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await setLang(page, lang)
    for (const route of ['', 'commencer', 'urgences', 'parler', 'danger', 'contacts', 'demarches', 'sante', 'apres', 'mineures', 'proche', 'droits', 'plan', 'numerique', 'aide', 'traces', 'sources', 'impact']) {
      await page.goto(`/#/${route}`)
      await expect(page.locator('main h1')).toBeVisible()
      await page.evaluate(AXE)
      const violations = await page.evaluate(async () => {
        const res = await window.axe.run(document, { resultTypes: ['violations'] })
        return res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)
      })
      expect(violations, `#/${route}`).toEqual([])
    }
  })
}
