import { planById, trialDays } from '../../../src/content/catalog/training.js'
import { shop } from '../../../src/content/site.js'
import { STRIPE_LOCALE, prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { priceBag } from '../../../src/lib/pricing.js'
import { clean, orderNumber } from '../lib/format.js'
import { EMAIL_RE, hashToken, newToken, normEmail } from '../lib/tokens.js'

/*
  Paying, moved here from the Vercel functions (api/checkout.js, api/subscribe.js).

  POST /checkout   { lang, lines, delivery, contact: { email, phone, news }, address }
                   Prices the bag again from the catalogue (the browser never
                   sets a price), saves the order as "pending", opens a Stripe
                   PaymentIntent in CHF and answers { clientSecret, order, total }.
                   The webhook marks it paid and sends the emails (routes/stripe.js).
  POST /subscribe  { plan, email, lang }  a Stripe Checkout page for a monthly plan,
                   with the free week once per person. Answers { url }.
*/
export default async function checkoutRoutes(app) {
  const { config, db, stripe, session } = app
  const site = (route, lang) => `${config.siteUrl}${prefixRoute(route, lang)}`

  app.post('/checkout', { config: { rateLimit: { max: 12, timeWindow: '10 minutes' } }, bodyLimit: 16 * 1024 }, async (req, reply) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const lang = safeLang(body.lang)
    // A line is a product unless it says it is a ticket (shipping depends on it).
    const lines = Array.isArray(body.lines)
      ? body.lines.slice(0, 20).map((l) => (l && typeof l === 'object' ? { ...l, kind: l.kind === 'ticket' ? 'ticket' : 'product' } : null))
      : []
    const delivery = shop.delivery.some((d) => d.id === body.delivery) ? body.delivery : undefined
    const totals = priceBag(lines, delivery)
    if (!totals.lines.length || totals.total <= 0) return reply.code(400).send({ error: 'empty' })
    if (totals.needsShipping && !delivery) return reply.code(400).send({ error: 'delivery' })

    const email = normEmail(clean(body.contact?.email, 200))
    if (!EMAIL_RE.test(email)) return reply.code(400).send({ error: 'email' })
    const a = body.address && typeof body.address === 'object' ? body.address : {}
    const name = clean(`${clean(a.first, 60)} ${clean(a.last, 60)}`, 120)
    if (!name) return reply.code(400).send({ error: 'name' })
    const ships = totals.needsShipping && delivery !== 'pickup'
    const country = shop.countries.includes(a.country) ? a.country : null
    const address = ships ? { street: clean(a.street), extra: clean(a.extra), zip: clean(a.zip, 4), city: clean(a.city), country } : null
    if (ships && (!address.street || !/^\d{4}$/.test(address.zip) || !address.city || !country)) return reply.code(400).send({ error: 'address' })
    if (!config.stripe.secretKey) return reply.code(503).send({ error: 'not_configured' })

    const number = orderNumber()
    const key = newToken()
    const member = await session.member(req)
    const order = {
      number,
      status: 'pending',
      email,
      name,
      phone: clean(body.contact?.phone, 30),
      news: Boolean(body.contact?.news),
      lang,
      memberId: member?._id.toString() ?? null,
      lines: totals.lines.map((l) =>
        l.kind === 'ticket'
          ? { kind: 'ticket', slug: l.slug, name: l.item.name?.[lang] ?? l.slug, qty: l.qty, unit: l.unit, total: l.total }
          : { kind: 'product', sku: l.sku, name: l.item.name, colour: l.colour, size: l.size, qty: l.qty, unit: l.unit, total: l.total },
      ),
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      total: totals.total,
      vatRate: shop.vatRate,
      vat: totals.vat,
      delivery: totals.needsShipping ? delivery : null,
      address,
      keyHashes: [hashToken(key)],
      createdAt: new Date(),
    }

    // Compact lines for Stripe's dashboard (500 characters per metadata value).
    const summary = order.lines.map((l) => (l.kind === 'ticket' ? `${l.qty}x ticket ${l.slug}` : `${l.qty}x ${l.sku} ${l.colour} ${l.size}`)).join(', ').slice(0, 490)
    try {
      const intent = await stripe('payment_intents', {
        amount: Math.round(totals.total * 100),
        currency: 'chf',
        automatic_payment_methods: { enabled: true },
        receipt_email: email,
        description: `OKYFIT ${number}`,
        shipping: ships
          ? { name, phone: order.phone, address: { line1: address.street, line2: address.extra, postal_code: address.zip, city: address.city, country } }
          : undefined,
        metadata: { order: number, lines: summary, delivery: delivery || 'none', shipping_chf: totals.shipping.toFixed(2), name, news: order.news ? 'yes' : 'no', lang },
      })
      order.paymentIntentId = intent.id
      await db.orders.insertOne(order)
      // The order page key goes to the browser once, for the confirmation page link.
      return { clientSecret: intent.client_secret, order: number, total: totals.total, key }
    } catch (err) {
      req.log.error({ err }, 'checkout failed')
      return reply.code(502).send({ error: 'payment' })
    }
  })

  app.post('/subscribe', { config: { rateLimit: { max: 6, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const plan = planById(body.plan)
    if (!plan) return reply.code(400).send({ error: 'plan' })
    const price = config.stripe.prices[plan.id] || plan.stripePrice
    if (!price || !config.stripe.secretKey) return reply.code(503).send({ error: 'not_configured' })
    const email = normEmail(clean(body.email, 200))
    if (!EMAIL_RE.test(email)) return reply.code(400).send({ error: 'email' })
    const lang = safeLang(body.lang)

    try {
      // One free week per person: an email that ever had an OKYFIT plan starts paying at once.
      let trial = trialDays
      const found = await stripe('customers', { email, limit: 1 }, { method: 'GET' })
      const customer = found.data?.[0]?.id
      if (customer) {
        const subs = await stripe('subscriptions', { customer, status: 'all', limit: 1 }, { method: 'GET' })
        if (subs.data?.length) trial = 0
      }
      const checkout = await stripe('checkout/sessions', {
        mode: 'subscription',
        ...(customer ? { customer } : { customer_email: email }),
        locale: STRIPE_LOCALE[lang],
        line_items: [{ price, quantity: 1 }],
        subscription_data: { trial_period_days: trial || undefined, metadata: { plan: plan.id, lang } },
        metadata: { plan: plan.id, lang },
        success_url: `${site('/members', lang)}?welcome=${plan.id}`,
        cancel_url: site(`/checkout/plan/${plan.id}`, lang),
        allow_promotion_codes: 'true',
      })
      return { url: checkout.url }
    } catch (err) {
      req.log.error({ err }, 'subscribe failed')
      return reply.code(502).send({ error: 'payment' })
    }
  })
}
