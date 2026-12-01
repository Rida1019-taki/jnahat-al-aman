// Private messages between a woman and a verified organisation or expert (server/messages.js).
// Shared by the server, the public site and the partner portal (jnahat-pro).
import { PARTNER_LANGUAGES } from './partners.js'

/** A conversation is deleted this many days after its last message, whoever wrote it. */
export const MESSAGE_RETENTION_DAYS = 7
export const MESSAGE_LANGUAGES = PARTNER_LANGUAGES
export const MESSAGE_LIMITS = { text: 2000, messages: 200 }

/** Day the conversation will be deleted if nobody writes again ('YYYY-MM-DD'). */
export const expiresOn = (lastAt) => new Date(new Date(lastAt).getTime() + MESSAGE_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
