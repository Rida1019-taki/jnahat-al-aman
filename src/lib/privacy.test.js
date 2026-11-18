import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isPhone, smsHref, toInternational, whatsappHref } from './phone.js'
import { redact } from './redact.js'

test('redact masks phones, e-mails, links, coordinates and ID card numbers', () => {
  const out = redact('Appelle 06 12 34 56 78, a.b@mail.ma, https://x.ma/p, je suis à 34.02000, -6.84000, CIN AB123456')
  assert.equal(out, 'Appelle [•••], [•••], [•••], je suis à [•••], CIN [•••]')
})

test('redact keeps ages, years and short emergency numbers', () => {
  assert.equal(redact('J’ai 17 ans, depuis 2015, appelle le 19 ou le 8350.'), 'J’ai 17 ans, depuis 2015, appelle le 19 ou le 8350.')
})

test('Moroccan numbers are converted to international format', () => {
  assert.equal(toInternational('06 12-34 56 78'), '+212612345678')
  assert.equal(toInternational('00212 612345678'), '+212612345678')
  assert.equal(toInternational('+33 6 12 34 56 78'), '+33612345678')
  assert.equal(isPhone('0612'), false)
  assert.equal(isPhone('0612345678'), true)
})

test('message links only prefill the message; nothing is sent automatically', () => {
  assert.equal(smsHref('0612345678', 'Tu as pensé au pain ?'), 'sms:+212612345678?&body=Tu%20as%20pens%C3%A9%20au%20pain%20%3F')
  assert.equal(whatsappHref('0612345678', 'ok'), 'https://wa.me/212612345678?text=ok')
})
