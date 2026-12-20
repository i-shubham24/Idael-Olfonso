import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { buildApp } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { connectDb } from '../src/db.js'
import { createMailer } from '../src/lib/mail.js'
import { signStripePayload } from '../src/lib/stripe.js'
import { reminderJob } from '../src/lib/reminders.js'
import { wallClock } from '../src/lib/format.js'
import { liveState } from '../../src/lib/live.js'

/*
  Orders, invoices, tracking, the admin page, the forms, bookings and the
  reminders, against a real Mongo, with mail in an outbox and Stripe faked.
*/
const SITE = 'http://localhost:5174'
const API = 'http://localhost:8787'
const TEAM = 'team@okyfit.test'
const ADMIN = 'idael@okyfit.test'
const config = loadConfig({
  SITE_URL: SITE,
  API_URL: API,
  MONGODB_URI: process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27018',
  MONGODB_DB: `okyfit_test_${crypto.randomBytes(4).toString('hex')}`,
  STRIPE_SECRET_KEY: 'sk_test_fake',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  STRIPE_PRICE_ELEVATE: 'price_elevate',
  STRIPE_PRICE_IGNITE: 'price_ignite',
  TRUST_PROXY: 'true',
  TEAM_EMAIL: TEAM,
  TEAM_LANG: 'de',
  ADMIN_EMAILS: ADMIN,
})

// Fake Stripe: records each call and answers like Stripe would.
const stripeCalls = []
let intents = 0
let pastCustomer = false
const fakeStripe = async (path, params, opts = {}) => {
  stripeCalls.push({ path, params, method: opts.method || 'POST' })
  if (path === 'payment_intents') {
    intents += 1
    return { id: `pi_${intents}`, client_secret: `pi_${intents}_secret_x` }
  }
  if (path === 'customers' && opts.method === 'GET') return { data: pastCustomer ? [{ id: 'cus_old' }] : [] }
  if (path === 'subscriptions' && opts.method === 'GET') return { data: pastCustomer ? [{ id: 'sub_old' }] : [] }
  if (path === 'checkout/sessions') return { url: 'https://checkout.stripe.com/c/pay/cs_test' }
  if (path.startsWith('subscriptions/')) {
    return { id: 'sub_9', customer: 'cus_9', status: 'trialing', metadata: { plan: 'elevate' }, items: { data: [{ price: { id: 'price_elevate' }, current_period_end: 2e9 }] } }
  }
  throw new Error(`unexpected stripe call ${path}`)
}

let app, db, mailer
let clock = new Date('2026-12-21T09:00:00Z')
let ip = 0
const headers = () => ({ origin: SITE, 'x-forwarded-for': `10.2.${Math.floor(++ip / 250)}.${ip % 250}` })
const post = (url, payload, extra = {}) => app.inject({ method: 'POST', url, headers: { ...headers(), ...extra }, payload })
const mailTo = (to) => mailer.outbox.filter((m) => m.to === to)
const lastTo = (to) => mailTo(to).at(-1)
const linkIn = (mail, start) => mail.text.match(new RegExp(`${start.replace(/[/.?]/g, '\\$&')}\\S*`))?.[0]

before(async () => {
  db = await connectDb(config)
  mailer = createMailer(config, { info() {} })
  app = await buildApp({ config, db, mailer, stripe: fakeStripe, now: () => clock, logger: false })
})
after(async () => {
  await app?.close()
  await db?.db.dropDatabase()
  await db?.client.close()
})

function webhook(event) {
  const raw = JSON.stringify(event)
  return app.inject({
    method: 'POST',
    url: '/stripe/webhook',
    headers: { 'content-type': 'application/json', 'stripe-signature': signStripePayload(raw, 'whsec_test') },
    payload: raw,
  })
}

async function signIn(email) {
  await db.loginTokens.deleteMany({ email })
  await post('/auth/link', { email, lang: 'en' })
  const token = new URL(lastTo(email).text.match(/https?:\/\/\S+/)[0]).searchParams.get('token')
  const res = await app.inject({ method: 'POST', url: '/auth/verify', headers: { origin: API }, payload: { token, lang: 'en' } })
  return String(res.headers['set-cookie']).split(';')[0]
}

const bag = {
  lang: 'en',
  lines: [{ kind: 'product', sku: '1001', colour: 'black', size: 'M', qty: 2 }],
  delivery: 'economy',
  contact: { email: 'Buyer@Example.com', phone: '+41 79 123 45 67', news: true },
  address: { first: 'Mia', last: 'Keller', street: 'Seestrasse 1', zip: '8134', city: 'Adliswil', country: 'CH' },
}

describe('checkout', () => {
  test('prices come from the catalogue, never from the browser', async () => {
    const res = await post('/checkout', { ...bag, lines: [{ ...bag.lines[0], price: 1, unit: 1, total: 1 }] })
    assert.equal(res.statusCode, 200)
    const body = res.json()
    // 2 x CHF 70, economy shipping is free from the free-shipping amount or CHF 7.
    const order = await db.orders.findOne({ number: body.order })
    assert.equal(order.subtotal, 140)
    assert.equal(body.total, order.total)
    assert.equal(order.status, 'pending')
    assert.equal(order.email, 'buyer@example.com')
    const call = stripeCalls.findLast((c) => c.path === 'payment_intents')
    assert.equal(call.params.amount, Math.round(order.total * 100))
    assert.equal(call.params.currency, 'chf')
    assert.equal(call.params.metadata.order, body.order)
    assert.match(body.clientSecret, /^pi_\d+_secret/)
    // Only the hash of the order page key is stored.
    assert.ok(body.key && !JSON.stringify(order).includes(body.key))
  })

  test('refuses an empty bag, a bad email, a missing address, a bad postcode', async () => {
    assert.equal((await post('/checkout', { ...bag, lines: [] })).statusCode, 400)
    assert.equal((await post('/checkout', { ...bag, lines: [{ sku: 'nope', qty: 1 }] })).statusCode, 400)
    assert.equal((await post('/checkout', { ...bag, contact: { email: 'x' } })).statusCode, 400)
    assert.equal((await post('/checkout', { ...bag, delivery: undefined })).statusCode, 400)
    assert.equal((await post('/checkout', { ...bag, address: { ...bag.address, zip: '12' } })).statusCode, 400)
    assert.equal((await post('/checkout', { ...bag, address: { ...bag.address, country: 'DE' } })).statusCode, 400)
  })

  test('pickup and tickets need no address', async () => {
    const pickup = await post('/checkout', { ...bag, delivery: 'pickup', address: { first: 'Mia', last: 'Keller' } })
    assert.equal(pickup.statusCode, 200)
    const tickets = await post('/checkout', { ...bag, lines: [{ kind: 'ticket', slug: 'latin-dance-night', qty: 2 }], delivery: undefined, address: { first: 'Mia', last: 'Keller' } })
    assert.equal(tickets.statusCode, 200)
    const order = await db.orders.findOne({ number: tickets.json().order })
    assert.equal(order.total, 50)
    assert.equal(order.delivery, null)
    assert.equal(order.address, null)
  })

  test('free events cannot be bought as tickets', async () => {
    const res = await post('/checkout', { ...bag, lines: [{ kind: 'ticket', slug: 'saturday-outdoor-hiit', qty: 1 }], delivery: undefined })
    assert.equal(res.statusCode, 400)
  })

  test('requests from other sites are refused', async () => {
    const res = await app.inject({ method: 'POST', url: '/checkout', headers: { origin: 'https://evil.example' }, payload: bag })
    assert.equal(res.statusCode, 403)
  })
})

describe('paid orders', () => {
  let number, key
  before(async () => {
    const res = (await post('/checkout', bag)).json()
    number = res.order
    key = res.key
  })
  const paid = (id, n = number, created = Math.floor(clock / 1000)) => ({ id, type: 'payment_intent.succeeded', created, data: { object: { id: 'pi_x', metadata: { order: n } } } })

  test('the order page is not shown before the payment', async () => {
    const res = await app.inject(`/orders/${number}?key=${key}`)
    assert.equal(res.statusCode, 404)
  })

  test('payment: order paid, invoice number, email to the buyer and the team', async () => {
    const beforeBuyer = mailTo('buyer@example.com').length
    const res = await webhook(paid('evt_pay_1'))
    assert.equal(res.statusCode, 200)
    const order = await db.orders.findOne({ number })
    assert.equal(order.status, 'paid')
    assert.match(order.invoiceNumber, /^OKY-2026-\d{4}$/)
    assert.equal(mailTo('buyer@example.com').length, beforeBuyer + 1)
    const mail = lastTo('buyer@example.com')
    assert.match(mail.subject, new RegExp(number))
    assert.match(mail.text, /CurveLift Leggings/)
    assert.match(mail.html, /CurveLift Leggings/)
    const team = lastTo(TEAM)
    assert.match(team.subject, new RegExp(number))
    assert.match(team.text, /Seestrasse 1/)
  })

  test('Stripe sending it again changes nothing and sends nothing', async () => {
    const count = mailer.outbox.length
    const first = (await db.orders.findOne({ number })).invoiceNumber
    await webhook(paid('evt_pay_1'))
    await webhook(paid('evt_pay_2'))
    assert.equal(mailer.outbox.length, count)
    assert.equal((await db.orders.findOne({ number })).invoiceNumber, first)
  })

  test('invoice numbers run on, one per paid order', async () => {
    const other = (await post('/checkout', bag)).json().order
    await webhook(paid('evt_pay_3', other))
    const a = Number((await db.orders.findOne({ number })).invoiceNumber.slice(-4))
    const b = Number((await db.orders.findOne({ number: other })).invoiceNumber.slice(-4))
    assert.equal(b, a + 1)
  })

  test('order page: with the key from checkout or the email; wrong key 404', async () => {
    const res = await app.inject(`/orders/${number}?key=${key}`)
    assert.equal(res.statusCode, 200)
    assert.match(res.body, new RegExp(number))
    assert.match(res.body, /Seestrasse 1/)
    assert.match(res.headers['content-security-policy'], /default-src 'none'/)
    const fromMail = linkIn(lastTo('buyer@example.com'), `${API}/orders/`)
    assert.equal((await app.inject(fromMail.replace(API, ''))).statusCode, 200)
    assert.equal((await app.inject(`/orders/${number}?key=wrong`)).statusCode, 404)
    assert.equal((await app.inject(`/orders/${number}`)).statusCode, 404)
  })

  test('order page: the signed-in buyer needs no key, another member gets 404', async () => {
    const buyer = await signIn('buyer@example.com')
    assert.equal((await app.inject({ url: `/orders/${number}`, headers: { cookie: buyer } })).statusCode, 200)
    const other = await signIn('someone@example.com')
    assert.equal((await app.inject({ url: `/orders/${number}`, headers: { cookie: other } })).statusCode, 404)
  })

  test('names with HTML are shown as text', async () => {
    const res = (await post('/checkout', { ...bag, address: { ...bag.address, first: '<script>alert(1)</script>' } })).json()
    await webhook(paid('evt_pay_xss', res.order))
    const page = await app.inject(`/orders/${res.order}?key=${res.key}`)
    assert.ok(!page.body.includes('<script>alert(1)'))
    assert.ok(page.body.includes('&#60;script&#62;'))
  })

  test('a failed payment marks only a pending order', async () => {
    const res = (await post('/checkout', bag)).json()
    await webhook({ id: 'evt_fail_1', type: 'payment_intent.payment_failed', created: 1, data: { object: { metadata: { order: res.order } } } })
    assert.equal((await db.orders.findOne({ number: res.order })).status, 'failed')
    await webhook({ id: 'evt_fail_2', type: 'payment_intent.payment_failed', created: 1, data: { object: { metadata: { order: number } } } })
    assert.equal((await db.orders.findOne({ number })).status, 'paid')
  })

  test('/me/orders lists the member orders by email, never pending ones', async () => {
    assert.equal((await app.inject('/me/orders')).statusCode, 401)
    const buyer = await signIn('buyer@example.com')
    const res = await app.inject({ url: '/me/orders', headers: { cookie: buyer } })
    assert.equal(res.statusCode, 200)
    const { orders } = res.json()
    assert.ok(orders.some((o) => o.number === number && o.status === 'paid' && o.items === 2))
    assert.ok(orders.every((o) => o.status !== 'pending'))
  })
})

describe('admin: shipping and pickup', () => {
  let number, pickup, admin
  before(async () => {
    number = (await post('/checkout', bag)).json().order
    pickup = (await post('/checkout', { ...bag, delivery: 'pickup', address: { first: 'Mia', last: 'Keller' } })).json().order
    await webhook({ id: 'evt_adm_1', type: 'payment_intent.succeeded', created: 1, data: { object: { metadata: { order: number } } } })
    await webhook({ id: 'evt_adm_2', type: 'payment_intent.succeeded', created: 1, data: { object: { metadata: { order: pickup } } } })
    admin = await signIn(ADMIN)
  })

  test('signed out 401, a member who is not on the list 403', async () => {
    assert.equal((await app.inject('/admin')).statusCode, 401)
    const other = await signIn('someone@example.com')
    assert.equal((await app.inject({ url: '/admin', headers: { cookie: other } })).statusCode, 403)
    const ship = await app.inject({ method: 'POST', url: `/admin/orders/${number}/ship`, headers: { ...headers(), cookie: other }, payload: { carrier: 'post', tracking: '99' } })
    assert.equal(ship.statusCode, 403)
  })

  test('the admin page lists paid orders', async () => {
    const res = await app.inject({ url: '/admin', headers: { cookie: admin } })
    assert.equal(res.statusCode, 200)
    assert.match(res.body, new RegExp(number))
    assert.match(res.headers['content-security-policy'], /form-action 'self'/)
  })

  test('ship: tracking saved, buyer gets the carrier link', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/admin/orders/${number}/ship`,
      headers: { ...headers(), origin: API, cookie: admin, 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'carrier=post&tracking=99.00.123456.78901234',
    })
    assert.equal(res.statusCode, 303)
    const order = await db.orders.findOne({ number })
    assert.equal(order.status, 'shipped')
    assert.equal(order.tracking.number, '99.00.123456.78901234')
    assert.match(order.tracking.url, /^https:\/\/service\.post\.ch\//)
    const mail = lastTo('buyer@example.com')
    assert.match(mail.subject, new RegExp(number))
    assert.ok(mail.text.includes(order.tracking.url))
  })

  test('ship needs a tracking number and a paid order; posts from other sites are refused', async () => {
    const empty = await app.inject({ method: 'POST', url: `/admin/orders/${number}/ship`, headers: { ...headers(), cookie: admin }, payload: { carrier: 'post', tracking: '' } })
    assert.equal(empty.statusCode, 400)
    const pending = (await post('/checkout', bag)).json().order
    const early = await app.inject({ method: 'POST', url: `/admin/orders/${pending}/ship`, headers: { ...headers(), cookie: admin }, payload: { carrier: 'dhl', tracking: '1' } })
    assert.equal(early.statusCode, 409)
    const csrf = await app.inject({ method: 'POST', url: `/admin/orders/${number}/ship`, headers: { origin: 'https://evil.example', cookie: admin }, payload: { carrier: 'dhl', tracking: '1' } })
    assert.equal(csrf.statusCode, 403)
  })

  test('pickup: ready emails the buyer, delivered closes it', async () => {
    const before = mailTo('buyer@example.com').length
    const ready = await app.inject({ method: 'POST', url: `/admin/orders/${pickup}/status`, headers: { ...headers(), cookie: admin }, payload: { status: 'ready' } })
    assert.equal(ready.statusCode, 303)
    assert.equal((await db.orders.findOne({ number: pickup })).status, 'ready')
    assert.equal(mailTo('buyer@example.com').length, before + 1)
    const done = await app.inject({ method: 'POST', url: `/admin/orders/${pickup}/status`, headers: { ...headers(), cookie: admin }, payload: { status: 'delivered' } })
    assert.equal(done.statusCode, 303)
    assert.equal((await db.orders.findOne({ number: pickup })).status, 'delivered')
    assert.equal(mailTo('buyer@example.com').length, before + 1)
    const bad = await app.inject({ method: 'POST', url: `/admin/orders/${pickup}/status`, headers: { ...headers(), cookie: admin }, payload: { status: 'paid' } })
    assert.equal(bad.statusCode, 400)
  })
})

describe('plans', () => {
  test('subscribe: a Stripe Checkout page with the free week for a new person', async () => {
    pastCustomer = false
    const res = await post('/subscribe', { plan: 'elevate', email: 'new@example.com', lang: 'es' })
    assert.equal(res.statusCode, 200)
    assert.equal(res.json().url, 'https://checkout.stripe.com/c/pay/cs_test')
    const call = stripeCalls.findLast((c) => c.path === 'checkout/sessions')
    assert.ok(call.params.subscription_data.trial_period_days > 0)
    assert.equal(call.params.success_url, `${SITE}/members?welcome=elevate`)
    assert.equal(call.params.locale, 'es')
  })

  test('subscribe: no second free week; bad plan or email 400', async () => {
    pastCustomer = true
    await post('/subscribe', { plan: 'elevate', email: 'old@example.com', lang: 'en' })
    const call = stripeCalls.findLast((c) => c.path === 'checkout/sessions')
    assert.equal(call.params.subscription_data.trial_period_days, undefined)
    assert.equal(call.params.customer, 'cus_old')
    assert.equal((await post('/subscribe', { plan: 'gold', email: 'a@b.ch' })).statusCode, 400)
    assert.equal((await post('/subscribe', { plan: 'elevate', email: 'nope' })).statusCode, 400)
  })

  test('a new plan: welcome email to the member, note to the team', async () => {
    const res = await webhook({
      id: 'evt_plan_1',
      type: 'checkout.session.completed',
      created: 10,
      data: { object: { mode: 'subscription', subscription: 'sub_9', customer_details: { email: 'Plan@Example.com' }, metadata: { plan: 'elevate', lang: 'es' } } },
    })
    assert.equal(res.statusCode, 200)
    assert.equal((await db.members.findOne({ email: 'plan@example.com' })).subscription.plan, 'elevate')
    assert.match(lastTo('plan@example.com').subject, /Elevate/)
    assert.match(lastTo(TEAM).subject, /plan@example\.com/)
  })

  test('plan invoices are kept and listed for the member', async () => {
    const inv = { id: 'in_1', number: 'A1B2-0001', amount_paid: 9900, currency: 'chf', customer_email: 'plan@example.com', hosted_invoice_url: 'https://invoice.stripe.com/i/1', invoice_pdf: 'https://pay.stripe.com/invoice/1/pdf', created: 1700000000, status_transitions: { paid_at: 1700000000 } }
    await webhook({ id: 'evt_inv_1', type: 'invoice.paid', created: 11, data: { object: inv } })
    await webhook({ id: 'evt_inv_2', type: 'invoice.paid', created: 12, data: { object: inv } })
    await webhook({ id: 'evt_inv_3', type: 'invoice.paid', created: 13, data: { object: { ...inv, id: 'in_0', amount_paid: 0 } } })
    assert.equal(await db.invoices.countDocuments({ email: 'plan@example.com' }), 1)
    const cookie = await signIn('plan@example.com')
    const { invoices } = (await app.inject({ url: '/me/orders', headers: { cookie } })).json()
    assert.deepEqual(invoices.map((i) => [i.number, i.total, i.pdf]), [['A1B2-0001', 99, 'https://pay.stripe.com/invoice/1/pdf']])
  })
})

describe('forms', () => {
  test('rsvp: saved, confirmed by email with a calendar link, team told once', async () => {
    const team = mailTo(TEAM).length
    const res = await post('/forms/rsvp', { event: 'saturday-outdoor-hiit', name: 'Lea Frei', email: 'Lea@Example.com', people: 2, lang: 'de' })
    assert.equal(res.statusCode, 200)
    assert.equal((await db.rsvps.findOne({ email: 'lea@example.com' })).people, 2)
    assert.match(lastTo('lea@example.com').text, /calendar\.google\.com/)
    assert.equal(mailTo(TEAM).length, team + 1)
    // The same person again: updated, no new emails.
    const count = mailer.outbox.length
    await post('/forms/rsvp', { event: 'saturday-outdoor-hiit', name: 'Lea Frei', email: 'lea@example.com', people: 3, lang: 'de' })
    assert.equal(mailer.outbox.length, count)
    assert.equal((await db.rsvps.findOne({ email: 'lea@example.com' })).people, 3)
  })

  test('rsvp: paid events, unknown events and a full event are refused', async () => {
    assert.equal((await post('/forms/rsvp', { event: 'latin-dance-night', name: 'A B', email: 'a@b.ch' })).statusCode, 400)
    assert.equal((await post('/forms/rsvp', { event: 'nope', name: 'A B', email: 'a@b.ch' })).statusCode, 400)
    // Capacity 30, 12 taken on the site, 3 from Lea: 15 places left, 6 per sign up.
    for (const n of [1, 2]) assert.equal((await post('/forms/rsvp', { event: 'saturday-outdoor-hiit', name: 'A B', email: `full${n}@b.ch`, people: 6 })).statusCode, 200)
    assert.equal((await post('/forms/rsvp', { event: 'saturday-outdoor-hiit', name: 'A B', email: 'full3@b.ch', people: 6 })).statusCode, 409)
  })

  test('honeypot on every form: ok, nothing kept, nothing sent', async () => {
    const count = mailer.outbox.length
    for (const url of ['/forms/rsvp', '/forms/apply', '/forms/newsletter', '/booking/bookings']) {
      assert.equal((await post(url, { email: 'bot@spam.ch', website: 'x' })).statusCode, 200)
    }
    assert.equal(mailer.outbox.length, count)
    assert.equal(await db.newsletter.countDocuments({ email: 'bot@spam.ch' }), 0)
  })

  test('coach application: saved, thanked, sent to the team with reply-to', async () => {
    const form = { name: 'Nora Coach', email: 'nora@example.com', phone: '+41 79 000 00 01', city: 'Zug', certifications: 'B-Lizenz', specialities: ['hiit'], languages: ['de'], link: 'https://x.ch', motivation: 'I love training people in groups.', consent: true, lang: 'en' }
    assert.equal((await post('/forms/apply', { ...form, consent: false })).statusCode, 400)
    assert.equal((await post('/forms/apply', form)).statusCode, 200)
    assert.equal(await db.applications.countDocuments({ email: 'nora@example.com' }), 1)
    assert.ok(lastTo('nora@example.com'))
    assert.equal(lastTo(TEAM).replyTo, 'nora@example.com')
  })

  test('newsletter: confirm link first, then confirmed; unsubscribe ends it', async () => {
    assert.equal((await post('/forms/newsletter', { email: 'News@Example.com', lang: 'es' })).statusCode, 200)
    assert.equal((await db.newsletter.findOne({ email: 'news@example.com' })).status, 'pending')
    const mail = lastTo('news@example.com')
    const confirm = linkIn(mail, `${API}/newsletter/confirm`)
    const res = await app.inject(confirm.replace(API, ''))
    assert.equal(res.statusCode, 200)
    assert.equal((await db.newsletter.findOne({ email: 'news@example.com' })).status, 'confirmed')
    // Asking again once confirmed sends nothing.
    const count = mailer.outbox.length
    await post('/forms/newsletter', { email: 'news@example.com', lang: 'es', tag: 'notify-x' })
    assert.equal(mailer.outbox.length, count)
    assert.deepEqual((await db.newsletter.findOne({ email: 'news@example.com' })).tags, ['notify-x'])
    const out = linkIn(mail, `${API}/newsletter/unsubscribe`)
    assert.match(mail.headers['List-Unsubscribe'], /newsletter\/unsubscribe/)
    // Mail apps post the one-click unsubscribe with no Origin header.
    await app.inject({ method: 'POST', url: out.replace(API, ''), payload: 'List-Unsubscribe=One-Click', headers: { 'content-type': 'application/x-www-form-urlencoded' } })
    assert.equal((await db.newsletter.findOne({ email: 'news@example.com' })).status, 'unsubscribed')
    assert.equal((await app.inject('/newsletter/confirm?key=wrong')).statusCode, 404)
  })
})

describe('bookings', () => {
  // Monday 21 December 2026, 10:00 in Zurich: the first slot is 12 hours later.
  const day = '2026-12-22'
  test('slots: real free times only, never in the past or beyond the booking window', async () => {
    const res = await app.inject(`/booking/slots?type=consultation&from=2026-12-01&to=${day}`)
    assert.equal(res.statusCode, 200)
    const slots = res.json()
    assert.ok(!slots['2026-12-01'])
    assert.ok(slots[day].length > 5)
    assert.ok(slots[day].every((s) => new Date(s.start) > clock))
    const far = (await app.inject('/booking/slots?type=consultation&from=2027-06-01&to=2027-06-07')).json()
    assert.deepEqual(far, {})
    assert.equal((await app.inject('/booking/slots?type=nope&from=2026-12-01&to=2026-12-02')).statusCode, 400)
    assert.equal((await app.inject('/booking/slots?type=consultation&from=x&to=y')).statusCode, 400)
  })

  test('book a slot: emails both, the slot and overlapping ones are gone, twice is 409', async () => {
    const slots = (await app.inject(`/booking/slots?type=meeting&from=${day}&to=${day}`)).json()[day]
    const slot = slots[0]
    const form = { type: 'meeting', date: day, time: slot.time, start: slot.start, name: 'Tom Berg', email: 'tom@example.com', phone: '+41 79 1', place: 'Studio', goals: 'Get strong', consent: true, lang: 'en' }
    const res = await post('/booking/bookings', form)
    assert.equal(res.statusCode, 200)
    assert.equal(res.json().status, 'requested')
    assert.match(lastTo('tom@example.com').text, /calendar\.google\.com/)
    assert.equal(lastTo(TEAM).replyTo, 'tom@example.com')
    assert.equal((await post('/booking/bookings', { ...form, email: 'other@example.com' })).statusCode, 409)
    // A 20 minute call can no longer start inside the 45 minute meeting.
    const after = (await app.inject(`/booking/slots?type=consultation&from=${day}&to=${day}`)).json()[day].map((s) => s.start)
    const start = new Date(slot.start).getTime()
    assert.ok(after.every((s) => new Date(s).getTime() >= start + 45 * 60000 || new Date(s).getTime() + 20 * 60000 <= start))
  })

  test('made up start times and missing consent are refused', async () => {
    const form = { type: 'consultation', date: day, start: `${day}T03:17:00.000Z`, name: 'A B', email: 'a@b.ch', consent: true }
    assert.equal((await post('/booking/bookings', form)).statusCode, 409)
    assert.equal((await post('/booking/bookings', { ...form, consent: false })).statusCode, 400)
  })
})

describe('reminders', () => {
  test('live: the day before and 15 minutes before, once each, only to members of the plans', async () => {
    const next = liveState(clock).upcoming[0]
    assert.ok(next, 'there is an upcoming live session')
    await db.members.insertMany([
      { email: 'in@example.com', lang: 'en', subscription: { status: 'active', plan: next.plans[0] } },
      { email: 'gone@example.com', lang: 'en', subscription: { status: 'canceled', plan: next.plans[0] } },
    ])
    const job = reminderJob({ config, db, mailer, log: { error() {} }, now: () => clock })
    const saved = clock
    clock = new Date(next.startDate.getTime() - 3 * 3600e3)
    const first = await job.run()
    assert.ok(first >= 1)
    assert.ok(lastTo('in@example.com'))
    assert.equal(mailTo('gone@example.com').length, 0)
    assert.equal(await job.run(), 0)
    clock = new Date(next.startDate.getTime() - 10 * 60e3)
    const soon = mailTo('in@example.com').length
    await job.run()
    assert.equal(mailTo('in@example.com').length, soon + 1)
    assert.equal(await job.run(), 0)
    clock = saved
  })

  test('appointments: the day before, once', async () => {
    const b = await db.bookings.findOne({ email: 'tom@example.com' })
    const job = reminderJob({ config, db, mailer, log: { error() {} }, now: () => new Date(b.start.getTime() - 20 * 3600e3) })
    const before = mailTo('tom@example.com').length
    await job.run()
    await job.run()
    assert.equal(mailTo('tom@example.com').length, before + 1)
    assert.match(lastTo('tom@example.com').subject, /appointment/)
  })

  test('events: the day before, to sign ups and ticket buyers', async () => {
    const start = wallClock('2027-01-23T19:00')
    const res = (await post('/checkout', { ...bag, lines: [{ kind: 'ticket', slug: 'latin-dance-night', qty: 1 }], delivery: undefined, contact: { email: 'dancer@example.com' } })).json()
    await webhook({ id: 'evt_dance', type: 'payment_intent.succeeded', created: 1, data: { object: { metadata: { order: res.order } } } })
    const job = reminderJob({ config, db, mailer, log: { error() {} }, now: () => new Date(start.getTime() - 5 * 3600e3) })
    const before = mailTo('dancer@example.com').length
    await job.run()
    assert.equal(mailTo('dancer@example.com').length, before + 1)
    assert.match(lastTo('dancer@example.com').subject, /Latin/)
    await job.run()
    assert.equal(mailTo('dancer@example.com').length, before + 1)
  })
})
