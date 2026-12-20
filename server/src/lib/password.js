import crypto from 'node:crypto'
import { promisify } from 'node:util'

/*
  Passwords are stored only as scrypt hashes (Node's own crypto, no extra
  package): "scrypt$N$r$p$salt$hash", so the cost can go up later and old
  hashes still check.
*/
const scrypt = promisify(crypto.scrypt)
const N = 16384
const R = 8
const P = 1
const LEN = 64

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export const passwordOk = (pw) => typeof pw === 'string' && pw.length >= PASSWORD_MIN && pw.length <= PASSWORD_MAX

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16)
  const hash = await scrypt(pw, salt, LEN, { N, r: R, p: P })
  return ['scrypt', N, R, P, salt.toString('base64url'), hash.toString('base64url')].join('$')
}

// Checked against when there is no account, so a wrong email takes as long as a wrong password.
const DUMMY = 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$' + 'A'.repeat(86)

export async function checkPassword(pw, stored) {
  const [kind, n, r, p, salt, hash] = String(stored || DUMMY).split('$')
  if (kind !== 'scrypt' || !salt || !hash) return false
  const want = Buffer.from(hash, 'base64url')
  const got = await scrypt(String(pw), Buffer.from(salt, 'base64url'), want.length, { N: Number(n), r: Number(r), p: Number(p) })
  return stored ? crypto.timingSafeEqual(got, want) : false
}
