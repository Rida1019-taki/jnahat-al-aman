import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

// Minimal localStorage for Node: the vault only needs get/set/remove.
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}

const { createVault, destroyVault, hasVault, openVault, saveVault } = await import('./vault.js')

beforeEach(() => store.clear())

const SECRET = 'Synthetic note: he took the ID card on 2026-01-02'

test('notes round-trip with the right passphrase and are never stored in clear', async () => {
  const vault = await createVault('correct horse battery')
  await saveVault(vault, [{ id: '1', what: SECRET }])
  const raw = localStorage.getItem('jl.vault')
  assert.ok(!raw.includes('ID card'), 'plaintext must not reach storage')
  const sealed = JSON.parse(raw)
  assert.equal(sealed.v, 1)
  const { entries } = await openVault('correct horse battery')
  assert.deepEqual(entries, [{ id: '1', what: SECRET }])
})

test('a wrong passphrase is rejected (AES-GCM authentication)', async () => {
  await createVault('correct horse battery')
  await assert.rejects(() => openVault('wrong passphrase'))
})

test('every save uses a fresh 96-bit nonce', async () => {
  const vault = await createVault('correct horse battery')
  const ivs = new Set()
  for (let i = 0; i < 5; i++) {
    await saveVault(vault, [{ id: String(i) }])
    const { iv } = JSON.parse(localStorage.getItem('jl.vault'))
    assert.equal(Buffer.from(iv, 'base64').length, 12)
    ivs.add(iv)
  }
  assert.equal(ivs.size, 5)
})

test('the derived key cannot be exported', async () => {
  const vault = await createVault('correct horse battery')
  assert.equal(vault.key.extractable, false)
  assert.deepEqual(vault.key.algorithm, { name: 'AES-GCM', length: 256 })
})

test('destroying the vault removes it from storage', async () => {
  await createVault('correct horse battery')
  assert.ok(hasVault())
  destroyVault()
  assert.equal(hasVault(), false)
})

test('separate stores (journal, safety plan) do not share data or passphrase', async () => {
  const journal = await createVault('journal passphrase')
  await saveVault(journal, [{ id: 'j' }])
  const plan = await createVault('plan passphrase', 'jl.planvault', { people: [{ alias: 'Sara' }] })
  await saveVault(plan, { people: [{ alias: 'Sara' }], places: [] })
  assert.ok(!localStorage.getItem('jl.planvault').includes('Sara'))
  assert.deepEqual((await openVault('journal passphrase')).entries, [{ id: 'j' }])
  assert.deepEqual((await openVault('plan passphrase', 'jl.planvault')).entries, { people: [{ alias: 'Sara' }], places: [] })
  await assert.rejects(() => openVault('journal passphrase', 'jl.planvault'))
  destroyVault('jl.planvault')
  assert.ok(hasVault() && !hasVault('jl.planvault'))
})
