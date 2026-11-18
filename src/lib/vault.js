// Encrypted journal storage. Entries are sealed with AES-GCM using a key derived
// from the user's passphrase (PBKDF2-SHA-256). Only ciphertext touches localStorage,
// and nothing ever leaves the device.

const STORAGE_KEY = 'jl.vault'
const ITERATIONS = 310_000
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

async function deriveKey(passphrase, salt) {
  const base = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ])
}

export const isSupported = () => Boolean(globalThis.isSecureContext && globalThis.crypto?.subtle)

// Each sealed store (journal, safety plan) has its own key name, salt and passphrase.
export function hasVault(storageKey = STORAGE_KEY) {
  try {
    return localStorage.getItem(storageKey) !== null
  } catch {
    return false
  }
}

export async function saveVault(vault, entries) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vault.key, encoder.encode(JSON.stringify(entries)))
  localStorage.setItem(vault.storageKey ?? STORAGE_KEY, JSON.stringify({ v: 1, salt: toBase64(vault.salt), iv: toBase64(iv), data: toBase64(data) }))
}

export async function createVault(passphrase, storageKey = STORAGE_KEY, initial = []) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const vault = { salt, key: await deriveKey(passphrase, salt), storageKey }
  await saveVault(vault, initial)
  return vault
}

/** Rejects when the passphrase is wrong (AES-GCM authentication fails). */
export async function openVault(passphrase, storageKey = STORAGE_KEY) {
  const sealed = JSON.parse(localStorage.getItem(storageKey))
  const salt = fromBase64(sealed.salt)
  const key = await deriveKey(passphrase, salt)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(sealed.iv) }, key, fromBase64(sealed.data))
  return { vault: { salt, key, storageKey }, entries: JSON.parse(decoder.decode(plain)) }
}

export const destroyVault = (storageKey = STORAGE_KEY) => localStorage.removeItem(storageKey)
