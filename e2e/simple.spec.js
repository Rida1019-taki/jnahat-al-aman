import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

// Simple mode (the default): big pictures and voice for people who cannot read.
const require = createRequire(import.meta.url)
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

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

const keys = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('jl.')).sort())

test('a first visit opens simple mode with big choices, writes nothing and makes no external request', async ({ page }) => {
  const problems = guard(page)
  await page.goto('/')
  await expect(page.locator('.s-app')).toBeVisible()
  await expect(page.locator('.s-app')).toHaveAttribute('dir', 'rtl')
  for (const target of ['tel:19', 'tel:8350', 'tel:2511', '#/qrib', '#/khatar', '#/parler', '#/tnffes']) {
    await expect(page.locator(`.s-tile a[href="${target}"]`)).toBeVisible()
  }
  await expect(page.locator('.s-exit')).toBeInViewport()
  const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  expect(await keys(page)).toEqual([])
  expect(problems).toEqual([])
})

test('the danger test asks 13 questions, alerts on a critical answer and stores nothing', async ({ page }) => {
  await page.goto('/#/khatar')
  await expect(page.locator('a[href="tel:19"]').first()).toBeVisible()
  await page.locator('.s-danger-start').click()
  // First question is a critical factor (strangling): "yes" shows the alert at once.
  await page.locator('.s-danger-answer').first().click()
  await expect(page.locator('.s-danger-alert')).toBeVisible()
  await expect(page.locator('.s-danger-alert a[href="tel:19"]')).toBeVisible()
  await expect(page.locator('.s-danger-alert a[href="tel:8350"]')).toBeVisible()
  for (let i = 1; i < 13; i++) {
    await expect(page.locator('.s-danger-dots')).toHaveAttribute('aria-label', `${i + 1} / 13`)
    await page.locator('.s-danger-answer').nth(1).click()
  }
  await expect(page.locator('.s-danger-result-title')).toBeVisible()
  for (const n of ['19', '177', '8350']) await expect(page.locator(`a[href="tel:${n}"]`).first()).toBeVisible()
  await expect(page.locator('.s-tile a[href="#/qrib"]')).toBeVisible()
  expect(await keys(page)).toEqual([])
})

test('help near me lists places with a call button after choosing a city', async ({ page }) => {
  await page.goto('/#/qrib')
  await expect(page.locator('a[href="tel:8350"]').first()).toBeVisible()
  await page.locator('.s-help-city').first().click()
  await expect(page.locator('.s-help-card').first()).toBeVisible()
  await expect(page.locator('.s-help-card a[href^="tel:"]').first()).toBeVisible()
})

test('the language can be switched to French and is remembered', async ({ page }) => {
  await page.goto('/')
  await page.locator('[aria-controls="s-langs"]').click()
  await page.locator('#s-langs button[lang="fr"]').click()
  await expect(page.locator('.s-app')).toHaveAttribute('dir', 'ltr')
  await expect(page.locator('.s-app')).toHaveAttribute('lang', 'fr')
  expect(await page.evaluate(() => localStorage.getItem('jl.slang'))).toBe('fr')
  await page.reload()
  await expect(page.locator('.s-app')).toHaveAttribute('lang', 'fr')
})

test('the full site is one tap away, and the full site leads back to simple mode', async ({ page }) => {
  await page.goto('/')
  await page.locator('.s-home-more').click()
  await expect(page.locator('button.exit')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('jl.mode'))).toBe('full')
  await page.reload()
  await expect(page.locator('button.exit')).toBeVisible()
  await page.locator('.topbar .tools button').first().click()
  await expect(page.locator('.s-app')).toBeVisible()
  expect(await keys(page)).toEqual([])
})

test('each screen has its own calm background scene, and the danger result brings the dawn', async ({ page }) => {
  const sky = () => page.locator('.s-scene').getAttribute('data-time')
  await page.goto('/')
  await expect(page.locator('.s-scene')).toHaveAttribute('aria-hidden', 'true')
  await expect(page.locator('.s-tile a[href="#/aman"]')).toBeVisible()
  for (const [route, time] of [['', 'sunrise'], ['khatar', 'night'], ['qrib', 'dawn'], ['tnffes', 'predawn'], ['aman', 'golden'], ['parler', 'dawn']]) {
    await page.goto(`/#/${route}`)
    await expect(page.locator('.s-scene')).toHaveAttribute('data-time', time)
  }
  await page.goto('/#/khatar')
  await page.locator('.s-danger-start').click()
  for (let i = 0; i < 13; i++) await page.locator('.s-danger-answer').nth(1).click()
  await expect(page.locator('.s-scene')).toHaveAttribute('data-time', 'predawn')
  await expect(page.locator('.s-kintsugi')).toHaveCount(1)
  expect(await sky()).toBe('predawn')
  // The scene never takes a tap meant for a button.
  await expect(page.locator('.s-scene')).toHaveCSS('pointer-events', 'none')
})

test('the red button leaves at once for the neutral page', async ({ page }) => {
  await page.goto('/#/khatar')
  await page.locator('.s-exit').click()
  await expect(page).toHaveURL(/\/neutre\.html$/)
})

test('simple screens have no serious accessibility violations', async ({ page }) => {
  for (const route of ['', 'khatar', 'qrib', 'tnffes', 'aman']) {
    await page.goto(`/#/${route}`)
    await expect(page.locator('.s-app')).toBeVisible()
    await page.evaluate(AXE)
    const violations = await page.evaluate(async () => {
      const res = await window.axe.run(document, { resultTypes: ['violations'] })
      return res.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
    })
    expect(violations, `#/${route}`).toEqual([])
  }
})
