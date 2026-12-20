import crypto from 'node:crypto'

/** A random token for a link or a cookie (256 bits, URL safe). */
export const newToken = () => crypto.randomBytes(32).toString('base64url')

/** What the database stores instead of the token itself. */
export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex')

/** Emails are compared lower case and trimmed. */
export const normEmail = (email) => String(email || '').trim().toLowerCase()

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/
