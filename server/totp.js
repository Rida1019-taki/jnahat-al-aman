import { createHmac, randomBytes } from 'node:crypto'

// RFC 6238 time-based one-time passwords (6 digits, 30 s, HMAC-SHA1), as used by authenticator apps.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP_MS = 30_000

export function base32Encode(buf) {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(str) {
  let bits = 0
  let value = 0
  const out = []
  for (const ch of String(str).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = (value << 5) | ALPHABET.indexOf(ch)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

export const newSecret = () => base32Encode(randomBytes(20))
export const currentStep = (now = Date.now()) => Math.floor(now / STEP_MS)

export function totp(secret, step = currentStep()) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hmac = createHmac('sha1', base32Decode(secret)).update(counter).digest()
  const offset = hmac[hmac.length - 1] & 15
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000
  return String(code).padStart(6, '0')
}

/**
 * Returns the matching time step (one step of clock drift allowed either way), or null.
 * Callers store the step and refuse any step not newer than it, so a code cannot be replayed.
 */
export function verifyTotp(secret, code, lastStep = -1, now = Date.now()) {
  const given = String(code ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(given)) return null
  const step = currentStep(now)
  for (const s of [step - 1, step, step + 1]) if (s > lastStep && totp(secret, s) === given) return s
  return null
}

export const otpauthUri = (secret, label, issuer = 'Jnahat Pro') =>
  `otpauth://totp/${encodeURIComponent(`${issuer}:${label}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`
