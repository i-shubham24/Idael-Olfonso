import { notices } from '../../../src/content/copy/notices.js'
import { planById } from '../../../src/content/catalog/training.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { planForPrice } from '../lib/plans.js'
import { normEmail } from '../lib/tokens.js'
import { verifyStripeSignature } from '../lib/stripe.js'

/*
  POST /stripe/webhook   Stripe tells us when a plan starts, changes, renews or
                         ends. The signature is checked against the raw body
                         before anything is read. The member's plan in Mongo is
                         a copy of Stripe; Stripe stays the source of truth.
  POST /billing/portal   { url } of Stripe's customer portal, where members
                         change their card, switch plan or cancel.

  It also marks shop orders paid (emails to the customer and the team, see
  lib/orders.js), welcomes new plan members, and keeps each plan invoice so
  members find them in their area.

  In the Stripe dashboard, send these events to {API_URL}/stripe/webhook:
    checkout.session.completed
    customer.subscription.created, customer.subscription.updated, customer.subscription.deleted
    payment_intent.succeeded, payment_intent.payment_failed
    invoice.paid
*/
export default async function stripeRoutes(app) {
  const { config, db, stripe, session, mailer, orders } = app

  // The webhook needs the body exactly as sent, for the signature.
  app.removeContentTypeParser('application/json')
  app.addContentTypeParser('application/json', { parseAs: 'string', bodyLimit: 512 * 1024 }, (req, body, done) => done(null, body))

  app.post('/stripe/webhook', { config: { rateLimit: false } }, async (req, reply) => {
    const raw = req.body
    if (!verifyStripeSignature(raw, req.headers['stripe-signature'], config.stripe.webhookSecret)) {
      return reply.code(400).send({ error: 'signature' })
    }
    let event
    try {
      event = JSON.parse(raw)
    } catch {
      return reply.code(400).send({ error: 'body' })
    }

    // Stripe retries until it gets a 2xx: handle each event once.
    try {
      await db.stripeEvents.insertOne({ _id: event.id, type: event.type, at: new Date() })
    } catch (err) {
      if (err.code === 11000) return { received: true, duplicate: true }
      throw err
    }

    try {
      const obj = event.data?.object || {}
      if (event.type === 'checkout.session.completed' && obj.mode === 'subscription' && obj.subscription) {
        const email = normEmail(obj.customer_details?.email || obj.customer_email)
        const sub = await stripe(`subscriptions/${obj.subscription}`, {}, { method: 'GET' })
        await syncSubscription(sub, event.created, email)
        await welcomePlan(email, obj.metadata?.plan || sub.metadata?.plan, obj.metadata?.lang, req.log)
      } else if (/^customer\.subscription\.(created|updated|deleted)$/.test(event.type)) {
        await syncSubscription(obj, event.created)
      } else if (event.type === 'payment_intent.succeeded' && obj.metadata?.order) {
        await orders.markPaid(obj.metadata.order, new Date(event.created * 1000))
      } else if (event.type === 'payment_intent.payment_failed' && obj.metadata?.order) {
        await orders.markFailed(obj.metadata.order)
      } else if (event.type === 'invoice.paid') {
        await keepInvoice(obj)
      }
    } catch (err) {
      // Let Stripe retry later: forget that we saw it.
      await db.stripeEvents.deleteOne({ _id: event.id })
      throw err
    }
    return { received: true }
  })

  /* Copies a Stripe subscription onto the member, never letting an older event overwrite a newer one. */
  async function syncSubscription(sub, eventCreated, knownEmail) {
    const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id
    const item = sub.items?.data?.[0]
    const plan = planForPrice(config, item?.price?.id, sub.metadata?.plan)
    const periodEnd = sub.current_period_end || item?.current_period_end
    const state = {
      id: sub.id,
      status: sub.status,
      plan,
      currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
      cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
      eventCreated,
      updatedAt: new Date(),
    }

    let email = knownEmail
    if (!email) {
      const existing = await db.members.findOne({ stripeCustomerId: customerId }, { projection: { email: 1 } })
      email = existing?.email
    }
    if (!email) {
      const customer = await stripe(`customers/${customerId}`, {}, { method: 'GET' })
      email = normEmail(customer.email)
    }
    if (!email) throw new Error('subscription_without_email')

    const now = new Date()
    await db.members.updateOne(
      { email },
      { $setOnInsert: { email, createdAt: now }, $set: { stripeCustomerId: customerId } },
      { upsert: true },
    )
    // Only newer news wins (Stripe does not promise the order of events).
    await db.members.updateOne(
      {
        email,
        $or: [{ 'subscription.eventCreated': { $exists: false } }, { 'subscription.eventCreated': { $lte: eventCreated } }],
      },
      { $set: { subscription: state } },
    )
  }

  /* A new plan: a welcome email to the member, a note to the team. Email problems never make Stripe retry. */
  async function welcomePlan(email, planId, lang, log) {
    const plan = planById(planId)
    if (!email || !plan) return
    const l = safeLang(lang)
    const n = notices[l]
    try {
      await mailer.deliver({
        to: email,
        lang: l,
        subject: n.plan.subject(plan.name),
        hello: n.hello(),
        paragraphs: [n.plan.text],
        button: { label: n.plan.button, url: `${config.siteUrl}${prefixRoute('/account', l)}` },
        sign: n.sign,
      })
      await mailer.team({ subject: notices[config.team.lang].team.plan(plan.name, email), paragraphs: [email] })
    } catch (err) {
      log.error({ err }, 'plan welcome email failed')
    }
  }

  /* A paid plan invoice: kept so the member can open Stripe's PDF from the members area. */
  async function keepInvoice(inv) {
    if (!inv.id || inv.amount_paid <= 0) return
    const email = normEmail(inv.customer_email)
    await db.invoices.updateOne(
      { stripeId: inv.id },
      {
        $set: {
          stripeId: inv.id,
          email,
          number: inv.number,
          total: inv.amount_paid / 100,
          currency: String(inv.currency || 'chf').toUpperCase(),
          hostedUrl: inv.hosted_invoice_url,
          pdfUrl: inv.invoice_pdf,
          paidAt: new Date((inv.status_transitions?.paid_at || inv.created) * 1000),
        },
      },
      { upsert: true },
    )
  }

  app.post('/billing/portal', async (req, reply) => {
    const member = await session.member(req)
    if (!member) return reply.code(401).send({ error: 'signed_out' })
    if (!member.stripeCustomerId) return reply.code(409).send({ error: 'no_customer' })
    const portal = await stripe('billing_portal/sessions', {
      customer: member.stripeCustomerId,
      return_url: `${config.siteUrl}${prefixRoute('/members', member.lang)}#plan`,
    })
    return { url: portal.url }
  })
}
