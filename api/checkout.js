import { priceBag } from '../src/lib/pricing.js'
import { shop } from '../src/content/site.js'
import { safeLang } from '../src/lib/langs.js'
import { EMAIL_RE, clean, limited, orderNumber, readJson, sameOrigin, send, stripe } from './_stripe.js'

/*
  POST /api/checkout
  Body: { lang, lines: [{ kind, sku, colour, size, qty } | { kind: 'ticket', slug, qty }],
          delivery, contact: { email, phone, news }, address: { first, last, street, extra, zip, city, country } }

  Prices the bag again from the catalogue (the browser never sets a price),
  opens a Stripe PaymentIntent in CHF with the shipping address and the
  order lines in its metadata, and returns { clientSecret, order, total }.
*/
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' })
  if (limited(req, { key: 'checkout', max: 12, minutes: 10 })) return send(res, 429, { error: 'busy' })

  let body
  try {
    body = await readJson(req)
  } catch (e) {
    return send(res, e.status || 400, { error: 'body' })
  }

  const lines = Array.isArray(body.lines) ? body.lines.slice(0, 20) : []
  const delivery = shop.delivery.some((d) => d.id === body.delivery) ? body.delivery : undefined
  const totals = priceBag(lines, delivery)
  if (!totals.lines.length || totals.total <= 0) return send(res, 400, { error: 'empty' })
  if (totals.needsShipping && !delivery) return send(res, 400, { error: 'delivery' })

  const email = clean(body.contact?.email, 200)
  if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'email' })

  const a = body.address || {}
  const name = clean(`${clean(a.first, 60)} ${clean(a.last, 60)}`, 120)
  if (!name) return send(res, 400, { error: 'name' })
  const ships = totals.needsShipping && delivery !== 'pickup'
  const country = shop.countries.includes(a.country) ? a.country : null
  if (ships && (!clean(a.street) || !/^\d{4}$/.test(clean(a.zip, 4)) || !clean(a.city) || !country)) {
    return send(res, 400, { error: 'address' })
  }

  const order = orderNumber()
  // Compact order lines for the metadata (Stripe allows 500 characters per value).
  const summary = totals.lines
    .map((l) => (l.kind === 'ticket' ? `${l.qty}x ticket ${l.item.slug}` : `${l.qty}x ${l.item.sku} ${l.colour} ${l.size}`))
    .join(', ')
    .slice(0, 490)

  try {
    const intent = await stripe('payment_intents', {
      amount: Math.round(totals.total * 100),
      currency: 'chf',
      automatic_payment_methods: { enabled: true },
      receipt_email: email,
      description: `OKYFIT ${order}`,
      shipping: ships
        ? {
            name,
            phone: clean(body.contact?.phone, 30),
            address: { line1: clean(a.street), line2: clean(a.extra), postal_code: clean(a.zip, 4), city: clean(a.city), country },
          }
        : undefined,
      metadata: {
        order,
        lines: summary,
        delivery: delivery || 'none',
        shipping_chf: totals.shipping.toFixed(2),
        name,
        news: body.contact?.news ? 'yes' : 'no',
        lang: safeLang(body.lang),
      },
    })
    return send(res, 200, { clientSecret: intent.client_secret, order, total: totals.total })
  } catch (e) {
    return send(res, e.status || 500, { error: e.message })
  }
}
