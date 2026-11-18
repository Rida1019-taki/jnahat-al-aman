// Removes details that could identify someone before text leaves the device
// (AI mode) or is published (testimonies). Shared by the browser and the server.

const MASK = '[•••]'

const PATTERNS = [
  // Links (trailing punctuation stays in the sentence)
  /(?:https?:\/\/|www\.)\S+?(?=[.,;:!?)\]]*(?:\s|$))/gi,
  // E-mail addresses
  /[\w.+-]+@[\w-]+(\.[\w-]+)+/g,
  // GPS coordinates such as "34.02000, -6.84000"
  /-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}/g,
  // Phone numbers: 8+ digits with optional separators
  /\+?\d(?:[\s.\-/]?\d){7,}/g,
  // Moroccan national ID card numbers (CIN): one or two letters then digits
  /\b[A-Za-z]{1,2}\d{5,7}\b/g,
]

export function redact(text) {
  return PATTERNS.reduce((out, re) => out.replace(re, MASK), String(text ?? ''))
}
