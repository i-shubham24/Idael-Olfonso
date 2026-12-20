import { shop } from '../../../src/content/site.js'
import { notices } from '../../../src/content/copy/notices.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { countryName, lineName, money, nextNumber, trackingUrl } from './format.js'
import { hashToken, newToken } from './tokens.js'

/*
  What happens to an order after the payment page: paid (invoice number,
  emails to the customer and the team), shipped (tracking email), ready to
  pick up, delivered. Used by the Stripe webhook and the admin page.
*/
export function orderActions({ config, db, mailer, log }) {
  const site = (route, lang) => `${config.siteUrl}${prefixRoute(route, lang)}`

  /*
    The link to the order page. A fresh key is made for each email (only its
    hash is kept, next to the earlier ones), so links in older emails keep working.
  */
  async function orderLink(order) {
    const key = newToken()
    await db.orders.updateOne({ _id: order._id }, { $addToSet: { keyHashes: hashToken(key) } })
    return `${config.apiUrl}/orders/${order.number}?key=${encodeURIComponent(key)}`
  }

  const rowsFor = (order, n, lang = order.lang) => [
    ...order.lines.map((l) => [`${l.qty} × ${l.kind === 'ticket' ? `${n.page.ticket}: ${l.name}` : lineName(l, lang)}`, money(l.total, lang)]),
    ...(order.delivery ? [[`${n.page.shipping} (${n.page.delivery[order.delivery]})`, money(order.shipping, lang)]] : []),
    [n.page.total, money(order.total, lang), true],
  ]

  /** Stripe says the payment went through. Runs once per order, whatever Stripe retries. */
  async function markPaid(number, paidAt = new Date()) {
    const year = paidAt.getUTCFullYear()
    const order = await db.orders.findOneAndUpdate(
      { number, status: { $in: ['pending', 'failed'] } },
      { $set: { status: 'paid', paidAt } },
      { returnDocument: 'after' },
    )
    if (!order) return null
    const invoiceNumber = await nextNumber(db, `invoice-${year}`, `OKY-${year}-`)
    await db.orders.updateOne({ _id: order._id }, { $set: { invoiceNumber } })
    order.invoiceNumber = invoiceNumber

    const lang = safeLang(order.lang)
    const n = notices[lang]
    const goods = order.lines.some((l) => l.kind === 'product')
    const tickets = order.lines.some((l) => l.kind === 'ticket')
    const method = shop.delivery.find((d) => d.id === order.delivery)
    const paragraphs = [n.order.text]
    // "1" or "2-3" working days, from the delivery method.
    const days = method ? (method.days[0] === method.days[1] ? `${method.days[0]}` : `${method.days[0]}-${method.days[1]}`) : '2-3'
    if (goods) paragraphs.push(order.delivery === 'pickup' ? n.order.pickup : n.order.ship(days))
    if (tickets) paragraphs.push(n.order.tickets)

    try {
      await mailer.deliver({
        to: order.email,
        lang,
        subject: n.order.subject(order.number),
        hello: n.hello(order.name.split(' ')[0]),
        paragraphs,
        rows: rowsFor(order, n),
        button: { label: n.order.button, url: await orderLink(order) },
        sign: n.sign,
      })
    } catch (err) {
      log.error({ err, order: number }, 'order email failed')
    }
    const t = notices[config.team.lang]
    try {
      const where = order.address ? `${order.address.street}${order.address.extra ? `, ${order.address.extra}` : ''}, ${order.address.zip} ${order.address.city}, ${countryName(order.address.country, config.team.lang)}` : null
      await mailer.team({
        subject: t.team.order(order.number, money(order.total, config.team.lang)),
        paragraphs: [`${order.name}, ${order.email}${order.phone ? `, ${order.phone}` : ''}`, ...(where ? [where] : [])],
        rows: rowsFor(order, t, config.team.lang),
        button: { label: t.team.open, url: `${config.apiUrl}/admin` },
      })
    } catch (err) {
      log.error({ err, order: number }, 'team email failed')
    }
    return order
  }

  /** The payment failed or was cancelled at the bank: only a pending order changes. */
  const markFailed = (number) => db.orders.updateOne({ number, status: 'pending' }, { $set: { status: 'failed' } })

  /** Shipped with a carrier: save tracking, email the customer the tracking link. */
  async function ship(number, carrier, trackingNumber) {
    const url = trackingUrl(carrier, trackingNumber)
    const order = await db.orders.findOneAndUpdate(
      { number, status: { $in: ['paid', 'shipped'] } },
      { $set: { status: 'shipped', shippedAt: new Date(), tracking: { carrier, number: trackingNumber, url } } },
      { returnDocument: 'after' },
    )
    if (!order) return null
    const n = notices[safeLang(order.lang)]
    const carrierName = n.admin.carriers[carrier] ?? carrier
    await mailer.deliver({
      to: order.email,
      lang: order.lang,
      subject: n.shipped.subject(order.number),
      hello: n.hello(order.name.split(' ')[0]),
      paragraphs: [n.shipped.text(carrierName)],
      rows: [[n.shipped.number, trackingNumber]],
      button: url ? { label: n.shipped.button, url } : { label: n.order.button, url: await orderLink(order) },
      sign: n.sign,
    })
    return order
  }

  /** Ready to pick up (emails the customer) or delivered (quietly). */
  async function setStatus(number, status) {
    const from = status === 'ready' ? ['paid'] : ['paid', 'shipped', 'ready']
    const order = await db.orders.findOneAndUpdate({ number, status: { $in: from } }, { $set: { status, [`${status}At`]: new Date() } }, { returnDocument: 'after' })
    if (order && status === 'ready') {
      const n = notices[safeLang(order.lang)]
      await mailer.deliver({
        to: order.email,
        lang: order.lang,
        subject: n.ready.subject(order.number),
        hello: n.hello(order.name.split(' ')[0]),
        paragraphs: [n.ready.text],
        rows: rowsFor(order, n),
        button: { label: n.order.button, url: await orderLink(order) },
        sign: n.sign,
      })
    }
    return order
  }

  return { markPaid, markFailed, ship, setStatus, orderLink, site }
}
