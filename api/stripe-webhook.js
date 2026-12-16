import crypto from 'node:crypto'
import { readRaw, send } from './_stripe.js'

/*
  POST /api/stripe-webhook
  Stripe calls this when a payment succeeds or a plan starts. The signature
  is checked against STRIPE_WEBHOOK_SECRET before anything is trusted.
  If RESEND_API_KEY is set, the OKYFIT team gets an email for every order
  (ORDER_EMAIL_TO, from ORDER_EMAIL_FROM). Customers get Stripe's own
  receipt (receipt_email in api/checkout.js).
*/
export const config = { api: { bodyParser: false } }

function verify(raw, header, secret) {
  if (!header || !secret) return false
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=')))
  const t = Number(parts.t)
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')
  const given = header
    .split(',')
    .filter((p) => p.startsWith('v1='))
    .map((p) => p.slice(3))
  return given.some((sig) => sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
}

const seen = new Set()

async function notify(subject, text) {
  const key = process.env.RESEND_API_KEY
  if (!key || !process.env.ORDER_EMAIL_TO) return
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.ORDER_EMAIL_FROM || 'OKYFIT <orders@okyfit.com>', to: process.env.ORDER_EMAIL_TO, subject, text }),
    signal: AbortSignal.timeout(8000),
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  let raw
  try {
    raw = await readRaw(req)
  } catch (e) {
    return send(res, e.status || 400, { error: 'body' })
  }
  if (!verify(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) return send(res, 400, { error: 'signature' })

  const event = JSON.parse(raw)
  // Stripe may deliver the same event twice: handle each one once.
  if (seen.has(event.id)) return send(res, 200, { received: true, duplicate: true })
  seen.add(event.id)
  if (seen.size > 2000) seen.clear()
  const o = event.data?.object || {}
  try {
    if (event.type === 'payment_intent.succeeded') {
      const m = o.metadata || {}
      const ship = o.shipping?.address
      await notify(
        `Neue Bestellung ${m.order} · CHF ${(o.amount / 100).toFixed(2)}`,
        [
          `Bestellung: ${m.order}`,
          `Name: ${m.name}`,
          `E-Mail: ${o.receipt_email}`,
          `Artikel: ${m.lines}`,
          `Versand: ${m.delivery} (CHF ${m.shipping_chf})`,
          ship ? `Adresse: ${ship.line1}${ship.line2 ? `, ${ship.line2}` : ''}, ${ship.postal_code} ${ship.city}, ${ship.country}` : 'Adresse: keine (Tickets oder Abholung)',
          `Newsletter: ${m.news}`,
        ].join('\n'),
      )
    }
    if (event.type === 'checkout.session.completed' && o.mode === 'subscription') {
      await notify(`Neuer Plan: ${o.metadata?.plan || ''}`, `E-Mail: ${o.customer_details?.email || o.customer_email}\nAbo: ${o.subscription}`)
    }
  } catch {
    // An email problem must not make Stripe retry a paid order forever.
  }
  return send(res, 200, { received: true })
}
