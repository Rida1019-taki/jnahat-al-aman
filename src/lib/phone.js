/** "06 12-34 56 78" → "+212612345678"; numbers already in international format are kept. */
export function toInternational(raw) {
  const digits = String(raw ?? '').replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return `+${digits.slice(1).replace(/\+/g, '')}`
  if (digits.startsWith('00')) return `+${digits.slice(2)}`
  if (digits.startsWith('0')) return `+212${digits.slice(1)}`
  return digits ? `+${digits}` : ''
}

/** A phone number needs at least 9 digits once separators are removed. */
export const isPhone = (raw) => String(raw ?? '').replace(/\D/g, '').length >= 9

export const smsHref = (phone, body) => `sms:${toInternational(phone)}?&body=${encodeURIComponent(body)}`

export const whatsappHref = (phone, body) => `https://wa.me/${toInternational(phone).replace('+', '')}?text=${encodeURIComponent(body)}`
