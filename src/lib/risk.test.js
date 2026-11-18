import assert from 'node:assert/strict'
import { test } from 'node:test'
import { riskLevel } from './risk.js'

const yes = (...ids) => Object.fromEntries(ids.map((id) => [id, 'yes']))

test('no "yes" answer means no flagged risk', () => {
  assert.equal(riskLevel({ strangle: 'no', kill: 'unsure' }), 'none')
})

test('a single critical factor is never rated below high', () => {
  assert.equal(riskLevel(yes('strangle')), 'high')
  assert.equal(riskLevel(yes('believe')), 'high')
})

test('non-critical factors escalate with their number', () => {
  assert.equal(riskLevel(yes('control', 'stalk', 'leave')), 'some')
  assert.equal(riskLevel(yes('control', 'stalk', 'leave', 'escalate')), 'high')
})

test('two critical factors, or one with three others, is severe', () => {
  assert.equal(riskLevel(yes('strangle', 'kill')), 'severe')
  assert.equal(riskLevel(yes('weapon', 'leave', 'control', 'stalk')), 'severe')
})
