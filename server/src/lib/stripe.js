import crypto from 'node:crypto'

/*
  Stripe over its HTTPS API, no SDK needed (same as the site's api/ functions).
*/

/** Flattens { a: { b: 1 }, c: [x] } into Stripe's form encoding a[b]=1&c[0]=x. */
function encode(obj, prefix, out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (typeof v === 'object') encode(v, key, out)
    else out.append(key, String(v))
  }
  return out
}

export function stripeClient(config, fetchImpl = fetch) {
  return async function stripe(path, params = {}, { method = 'POST' } = {}) {
    if (!config.stripe.secretKey) {
      const err = new Error('stripe_not_configured')
      err.statusCode = 503
      throw err
    }
    const get = method === 'GET'
    const res = await fetchImpl(`https://api.stripe.com/v1/${path}${get ? `?${encode(params)}` : ''}`, {
      method,
      headers: { Authorization: `Bearer ${config.stripe.secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: get ? undefined : encode(params),
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()
    if (!res.ok) {
      const err = new Error(data?.error?.code || 'stripe_error')
      err.statusCode = 502
      throw err
    }
    return data
  }
}

/** Checks the Stripe-Signature header against the raw body. Five minutes of clock tolerance. */
export function verifyStripeSignature(raw, header, secret, now = Date.now()) {
  if (!header || !secret) return false
  const parts = String(header).split(',')
  const t = Number(parts.find((p) => p.startsWith('t='))?.slice(2))
  if (!t || Math.abs(now / 1000 - t) > 300) return false
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')
  return parts
    .filter((p) => p.startsWith('v1='))
    .map((p) => p.slice(3))
    .some((sig) => sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
}

/** Signs a payload like Stripe does (for tests and local trials with fake events). */
export function signStripePayload(raw, secret, t = Math.floor(Date.now() / 1000)) {
  const sig = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')
  return `t=${t},v1=${sig}`
}
