/*
  Small helpers shared by the serverless functions. Stripe is called over
  its HTTPS API directly, so no extra package is needed.

  Environment (Vercel project settings, never in the browser bundle):
    STRIPE_SECRET_KEY       sk_test_... or sk_live_...
    STRIPE_WEBHOOK_SECRET   whsec_... (api/stripe-webhook.js)
    STRIPE_PRICE_IGNITE, STRIPE_PRICE_ELEVATE, STRIPE_PRICE_PEAK   price ids for the plans
    SITE_URL                https://www.okyfit.com
    RESEND_API_KEY, ORDER_EMAIL_FROM, ORDER_EMAIL_TO   optional order emails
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

export async function stripe(path, params) {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    const err = new Error('not_configured')
    err.status = 503
    throw err
  }
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: encode(params),
  })
  const data = await res.json()
  if (!res.ok) {
    const err = new Error(data?.error?.code || 'stripe_error')
    err.status = 502
    throw err
  }
  return data
}

export function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

/** Reads a JSON body (Vercel may or may not have parsed it already), max 32 KB. */
export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body
  const raw = await readRaw(req, 32 * 1024)
  return JSON.parse(raw || '{}')
}

export async function readRaw(req, limit = 256 * 1024) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error('too_large'), { status: 413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/** Only requests from our own site may open payments. */
export function sameOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return true
  const site = process.env.SITE_URL
  const host = req.headers['x-forwarded-host'] || req.headers.host
  return (site && origin === site) || origin === `https://${host}` || origin === `http://${host}`
}

export const clean = (v, max = 120) => String(v ?? '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max)
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function orderNumber() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5)
  const rand = Math.random().toString(36).slice(2, 4).toUpperCase()
  return `OKY-${stamp}${rand}`
}
