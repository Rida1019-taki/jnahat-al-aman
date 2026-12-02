import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

// Stories & Solutions, against the second test server (sharing open, synthetic admin key).
// Every name, text and account here is fictional.
const require = createRequire(import.meta.url)
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const ADMIN_KEY = 'synthetic-e2e-admin-key'

test.use({ baseURL: 'http://localhost:4320' })
test.describe.configure({ mode: 'serial' })

async function setLang(page, lang) {
  await page.goto('/')
  await page.evaluate((l) => {
    localStorage.clear()
    sessionStorage.clear()
    if (l !== 'fr') localStorage.setItem('jl.lang', l)
  }, lang)
  await page.reload()
}

async function moderate(page) {
  await page.goto('/#/moderation')
  if (await page.getByRole('button', { name: 'Se déconnecter' }).isVisible()) return
  await page.getByRole('button', { name: 'Utiliser la clé d’administration' }).click()
  await page.getByLabel('Clé d’administration').fill(ADMIN_KEY)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
}

async function checkAll(item) {
  // `.all()` does not wait: without this, a list still loading would leave every box unticked.
  await expect(item.getByRole('checkbox').first()).toBeVisible()
  for (const box of await item.getByRole('checkbox').all()) {
    // Click the visible label, as a person would.
    await box.locator('xpath=..').click()
    await expect(box).toBeChecked()
  }
  for (const box of await item.getByRole('checkbox').all()) await expect(box).toBeChecked()
}

test('share → review → expert answer → report → withdraw, with nothing published early', async ({ page }, info) => {
  const tag = `${info.project.name}${info.repeatEachIndex || ''}`
  const title = `<img src=x onerror=alert(1)> Titre fictif ${tag}`
  const dialogs = []
  page.on('dialog', (d) => {
    dialogs.push(d.message())
    d.dismiss()
  })
  await setLang(page, 'fr')

  // 1. Anonymous submission, with a phone number that must be masked.
  await page.goto('/#/partager')
  await expect(page.getByText('Ne partagez aucune information permettant de vous identifier ou de vous mettre en danger. Si vous êtes en danger immédiat, utilisez la page Urgences.')).toBeVisible()
  await page.getByRole('radio', { name: /Je cherche une solution/ }).check({ force: true })
  await page.getByLabel('Type de violence').selectOption('harassment')
  await page.getByLabel('Titre (facultatif)').fill(title)
  await page.getByLabel(/^Mon histoire/).fill('Récit fictif de démonstration : il m’envoie des messages toute la journée, mon numéro est 0612345678.')
  await page.getByRole('button', { name: 'Prévisualiser' }).click()
  await expect(page.getByText('Cochez la case de consentement pour envoyer.')).toBeVisible()
  await page.getByRole('checkbox', { name: /J’accepte que ce texte/ }).check({ force: true })
  await page.getByRole('button', { name: 'Prévisualiser' }).click()
  await expect(page.getByRole('heading', { name: 'Aperçu avant envoi' })).toBeVisible()
  await expect(page.locator('.hub-code')).toHaveCount(0)
  await page.getByRole('button', { name: 'Envoyer pour relecture et recevoir mon code' }).click()
  await expect(page.getByRole('heading', { name: 'Votre code de suivi' })).toBeFocused()
  const code = (await page.locator('.hub-code').textContent()).trim()
  expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){2}$/)
  await expect(page.getByRole('status')).toContainText('En attente de relecture')
  await expect(page.locator('.recovery-words')).toHaveCount(0)
  await page.getByText('Préparer un moyen de récupération (facultatif)', { exact: true }).click()
  await page.getByRole('button', { name: 'Créer mes mots de récupération' }).click()
  const phrase = (await page.locator('.recovery-words').innerText()).trim()
  expect(phrase.split(' ')).toHaveLength(9)
  await page.getByRole('button', { name: 'J’ai noté les mots' }).click()
  await expect(page.locator('.recovery-words')).toHaveCount(0)

  // 2. Nothing is public before review.
  const reviewer = await page.context().newPage()
  await reviewer.goto('/#/histoires')
  await expect(reviewer.locator('.feed')).toBeVisible()
  await expect(reviewer.getByText(`Titre fictif ${tag}`)).toHaveCount(0)
  expect((await page.request.get('/api/admin/stories')).status()).toBe(401)

  // 3. Moderation: the phone number is already masked; publishing needs the three checks.
  await moderate(reviewer)
  const item = reviewer.locator('.mod-story').first()
  await expect(item.getByLabel(/^Mon histoire/)).not.toHaveValue(/0612345678/)
  await expect(item.getByRole('button', { name: 'Publier' })).toBeDisabled()
  await checkAll(item)
  await item.getByRole('button', { name: 'Publier' }).click()
  await expect(reviewer.getByText('Rien à traiter.')).toBeVisible()
  await reviewer.close()

  // The receipt reuses its server-issued code without another submission or a code entry field.
  await expect(page.locator('#track-code')).toHaveCount(0)
  await page.getByRole('button', { name: 'Voir l’état' }).click()
  await expect(page.getByRole('status')).toContainText('Publié')
  await expect(page.locator('.hub-code')).toHaveText(code)
  await page.getByRole('button', { name: 'J’ai noté mon code' }).click()
  await expect(page.locator('.hub-code')).toHaveCount(0)

  // 4. Published as plain text, with badges and "no solution yet".
  await page.goto('/#/histoires')
  const card = page.locator('.hub-story').filter({ hasText: `Titre fictif ${tag}` })
  await expect(card.getByText(title)).toBeVisible()
  await expect(card.getByText('Relue par la modération')).toBeVisible()
  await expect(card.getByText('Aucune solution publiée pour le moment')).toBeVisible()
  await card.getByRole('link').click()
  const ref = page.url().split('histoire/')[1]
  await expect(page.locator('main img[src="x"]')).toHaveCount(0)

  // 5. An expert registers; she cannot publish before verification.
  await page.goto('/#/espace-pro')
  await page.getByRole('button', { name: 'Créer un compte professionnel' }).click()
  await page.getByLabel(/^Identifiant/).fill(`expert.${tag}`)
  await page.getByLabel(/^Mot de passe/).fill('synthetic-password-e2e')
  await page.getByLabel('Nom affiché publiquement').fill(`Dr Fictive ${tag}`)
  await page.getByLabel('Profession').selectOption('psychologist')
  await page.getByLabel(/^Informations de vérification/).fill('Numéro d’ordre fictif 0000')
  await page.getByRole('button', { name: 'Créer un compte professionnel' }).click()
  await expect(page.getByText(/Demande envoyée/)).toBeVisible()
  await page.getByLabel(/^Mot de passe/).fill('synthetic-password-e2e')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.locator('.caution').getByText(/en cours de vérification/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nouvelle contribution' })).toHaveCount(0)

  // 6. Verification by the administration.
  await moderate(page)
  await page.getByRole('button', { name: 'Experts', exact: true }).click()
  const expert = page.locator('.mod-story').filter({ hasText: `Dr Fictive ${tag}` })
  await expect(expert.getByText('Numéro d’ordre fictif 0000')).toBeVisible()
  await expert.getByRole('button', { name: 'Vérifier l’expert' }).click()
  await expect(expert).toHaveCount(0)

  // 7. She answers the story; it waits for review.
  await page.goto('/#/espace-pro')
  await page.getByRole('button', { name: 'Nouvelle contribution' }).click()
  await page.getByLabel('Titre', { exact: true }).fill(`Solution fictive ${tag}`)
  await page.getByLabel('Contenu').fill('Conseil général fictif : garder une trace des messages et en parler à une association.')
  await page.getByLabel(/^Références/).fill('OMS | https://www.who.int/')
  await page.getByLabel(/^Histoires concernées/).fill(ref)
  await page.getByRole('button', { name: 'Envoyer à la relecture' }).click()
  await expect(page.getByText(/Envoyé\. La contribution sera relue/)).toBeVisible()
  await page.goto(`/#/histoire/${ref}`)
  await expect(page.getByText(`Solution fictive ${tag}`)).toHaveCount(0)

  // 8. Approved by moderation → linked to the story.
  await moderate(page)
  await page.getByRole('button', { name: 'Contributions', exact: true }).click()
  const contribution = page.locator('.mod-story').filter({ hasText: `Solution fictive ${tag}` })
  await checkAll(contribution)
  await contribution.getByRole('button', { name: 'Publier' }).click()
  await expect(contribution).toHaveCount(0)
  await page.goto(`/#/histoire/${ref}`)
  await expect(page.getByRole('link', { name: `Solution fictive ${tag}` })).toBeVisible()
  await expect(page.locator('.hub-card').getByText('Contribution d’un expert vérifié')).toBeVisible()

  // 9. Anyone can report; moderators see it.
  await page.getByRole('button', { name: 'Signaler', exact: true }).click()
  await page.getByRole('radio', { name: /permettant d’identifier/ }).check({ force: true })
  await page.getByRole('button', { name: 'Envoyer le signalement' }).click()
  await expect(page.getByText(/Merci\. La modération/)).toBeVisible()
  await moderate(page)
  await page.getByRole('button', { name: 'Signalements' }).click()
  await expect(page.locator('.mod-story').filter({ hasText: `Titre fictif ${tag}` })).toBeVisible()

  // 10. Recover in a later visit, save the replacement, then withdraw with it.
  await page.goto('/#/partager')
  await page.getByRole('button', { name: 'J’ai perdu mon code de suivi' }).click()
  const answer = page.getByLabel('Quels mots de récupération la plateforme vous a-t-elle donnés ?')
  await answer.fill('une réponse personnelle')
  await page.getByRole('button', { name: 'Obtenir un nouveau code' }).click()
  await expect(page.getByRole('alert')).toHaveText('Entrez les neuf mots dans l’ordre.')
  await answer.fill(phrase)
  await expect(answer).toHaveAttribute('type', 'password')
  const reveal = page.getByRole('button', { name: 'Afficher les mots saisis' })
  await reveal.click()
  await expect(answer).toHaveAttribute('type', 'text')
  await reveal.click()
  await expect(answer).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Obtenir un nouveau code' }).click()
  await expect(page.getByRole('heading', { name: 'Votre nouveau code' })).toBeFocused()
  const replacement = (await page.locator('.hub-code').innerText()).trim()
  expect(replacement === code).toBe(false)
  await page.getByRole('button', { name: 'J’ai noté le code : l’activer' }).click()
  await expect(page.getByRole('heading', { name: 'Votre code de suivi' })).toBeFocused()
  await expect(page.getByRole('status')).toContainText('Publié')
  expect(await page.evaluate(() => [location.href, JSON.stringify(localStorage), JSON.stringify(sessionStorage)].join(' '))).not.toContain(phrase)
  await page.getByRole('button', { name: 'J’ai noté mon code' }).click()
  await page.getByText('J’ai déjà envoyé une histoire et j’ai mon code', { exact: true }).click()
  const field = page.getByLabel('Code de suivi')
  await field.fill('123456')
  await page.getByRole('button', { name: 'Voir l’état' }).click()
  await expect(field).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('Entrez le code reçu en entier')
  await field.fill(code)
  await page.getByRole('button', { name: 'Voir l’état' }).click()
  await expect(page.getByText(/Code inconnu/)).toBeVisible()
  await field.fill(replacement.toLowerCase().replace(/-/g, ' '))
  await page.getByRole('button', { name: 'Voir l’état' }).click()
  await expect(page.getByText('Publié', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Retirer définitivement' }).click()
  await page.getByRole('button', { name: 'Confirmer la suppression définitive' }).click()
  await expect(page.getByText(/Votre histoire a été supprimée/)).toBeVisible()
  await page.goto(`/#/histoire/${ref}`)
  await expect(page.getByText('Ce contenu n’existe pas ou n’est plus publié.')).toBeVisible()

  expect(dialogs, 'no script ever ran from user text').toEqual([])
})

test('a published video training loads nothing from YouTube until she presses play', async ({ page }, info) => {
  const tag = `${info.project.name}${info.repeatEachIndex || ''}`
  const admin = { Authorization: `Bearer ${ADMIN_KEY}` }
  const username = 'video.e2e'
  // One account for both projects: registrations are rate limited (3 per day).
  await page.request.post('/api/experts/register', { data: { username, password: 'synthetic-password-e2e', displayName: 'Vidéaste fictive', category: 'cyber', bio: 'Profil fictif.', areas: ['En ligne'], verification: 'Fictif 0000' } })
  const { experts } = await (await page.request.get('/api/admin/experts?status=pending', { headers: admin })).json()
  const account = experts.find((e) => e.username === username)
  // Already verified when the other project ran first.
  if (account) await page.request.post(`/api/admin/experts/${account.id}`, { headers: admin, data: { action: 'verify' } })
  const { token } = await (await page.request.post('/api/auth/login', { data: { username, password: 'synthetic-password-e2e' } })).json()
  const title = `Formation fictive ${tag}`
  const created = await page.request.post('/api/pro/contributions', {
    headers: { Authorization: `Bearer ${token}` },
    data: { type: 'video', video: 'https://youtu.be/dQw4w9WgXcQ', title, summary: 'Résumé fictif.', references: [{ title: 'OMS', url: 'https://www.who.int/' }], categories: ['cyber'] },
  })
  expect(created.status()).toBe(201)
  const { contributions } = await (await page.request.get('/api/admin/contributions', { headers: admin })).json()
  await page.request.post(`/api/admin/contributions/${contributions.find((c) => c.title === title).id}`, { headers: admin, data: { action: 'approve', checks: { general: true, references: true, safety: true } } })

  const external = []
  page.on('request', (r) => !new URL(r.url()).hostname.match(/^(localhost|127\.0\.0\.1)$/) && external.push(r.url()))
  // The player itself is never fetched in tests.
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<p>player</p>' }))
  await setLang(page, 'fr')
  await page.goto('/#/formations')
  const card = page.locator('.hub-card').filter({ hasText: title })
  await expect(card.getByRole('button', { name: `Lancer la vidéo : ${title}` })).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  expect(external, 'nothing leaves the site before play').toEqual([])

  await card.getByRole('button', { name: /Lancer la vidéo/ }).click()
  await expect(card.locator('iframe')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0')
  await expect(card.frameLocator('iframe').getByText('player')).toBeVisible()
  await card.getByRole('button', { name: 'Fermer la vidéo' }).click()
  await expect(card.locator('iframe')).toHaveCount(0)
})

for (const lang of ['fr', 'ar']) {
  test(`stories pages are accessible and fit the screen (${lang})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await setLang(page, lang)
    for (const route of ['histoires', 'partager', 'solutions', 'formations', 'espace-pro', 'moderation']) {
      await page.goto(`/#/${route}`)
      await expect(page.locator('main h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)
      expect(overflow, `horizontal overflow on #/${route}`).toBeLessThanOrEqual(1)
      await page.evaluate(AXE)
      const violations = await page.evaluate(async () => {
        const res = await window.axe.run(document, { resultTypes: ['violations'] })
        return res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0].target}`)
      })
      expect(violations, `#/${route}`).toEqual([])
    }
  })
}
