import { brand, contact } from '../../../src/content/site.js'
import { notices } from '../../../src/content/copy/notices.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { esc, htmlPage } from '../lib/html.js'
import { countryName, lineName, money, ourPlace, shortDate } from '../lib/format.js'
import { hashToken } from '../lib/tokens.js'

/*
  GET /orders/:number?key   The order page: status, tracking and the invoice,
                            printable ("save as PDF"). Opens with the key from
                            the order emails, or for the signed-in member who
                            ordered with that email.
  GET /me/orders            For the members area: { orders, invoices }. Orders
                            are matched by email, so orders placed before
                            signing up show too. Invoices are the plan
                            invoices from Stripe.
*/
export default async function orderRoutes(app) {
  const { config, db, session } = app

  app.get('/orders/:number', { config: { rateLimit: { max: 60, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const number = String(req.params.number).slice(0, 20)
    const key = String(req.query.key || '').slice(0, 100)
    let order = key ? await db.orders.findOne({ number, keyHashes: hashToken(key) }) : null
    if (!order) {
      const member = await session.member(req)
      if (member) order = await db.orders.findOne({ number, email: member.email })
    }
    const lang = safeLang(order?.lang || req.query.lang)
    const p = notices[lang].page
    if (!order || order.status === 'pending') {
      return htmlPage(reply.code(404), {
        lang,
        title: p.order,
        body: `<h1>${esc(p.order)}</h1><p>${esc(p.notFound)}</p><p><a class="btn" href="${esc(config.siteUrl + prefixRoute('/', lang))}">${esc(p.back)}</a></p>`,
      })
    }
    return htmlPage(reply, { lang, title: `${p.order} ${order.number}`, body: orderBody(order, lang, config) })
  })

  app.get('/me/orders', async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const member = await session.member(req)
    if (!member) return reply.code(401).send({ error: 'signed_out' })
    const orders = await db.orders.find({ email: member.email, status: { $ne: 'pending' } }).sort({ createdAt: -1 }).limit(50).toArray()
    const invoices = await db.invoices.find({ email: member.email }).sort({ paidAt: -1 }).limit(50).toArray()
    return {
      orders: orders.map((o) => ({
        number: o.number,
        status: o.status,
        total: o.total,
        createdAt: o.createdAt,
        items: o.lines.reduce((n, l) => n + l.qty, 0),
        tracking: o.tracking?.url ?? null,
        url: `${config.apiUrl}/orders/${o.number}`,
      })),
      invoices: invoices.map((i) => ({ number: i.number, total: i.total, currency: i.currency, paidAt: i.paidAt, url: i.hostedUrl, pdf: i.pdfUrl })),
    }
  })
}

function orderBody(order, lang, config) {
  const p = notices[lang].page
  const m = (v) => esc(money(v, lang))
  const line = (l) =>
    `<tr><td>${esc(l.kind === 'ticket' ? `${p.ticket}: ${l.name}` : lineName(l, lang))}</td><td class="r">${l.qty}</td><td class="r">${m(l.unit)}</td><td class="r">${m(l.total)}</td></tr>`
  const addr = order.address
  const billed = [order.name, order.email, ...(addr ? [addr.street, addr.extra, `${addr.zip} ${addr.city}`, countryName(addr.country, lang)] : [])].filter(Boolean)
  const seller = [brand.legalName || brand.name, ourPlace(lang), contact.email].filter(Boolean)
  const tracking = order.tracking?.url
    ? `<p><a class="btn" href="${esc(order.tracking.url)}" rel="noreferrer">${esc(p.track)}</a> <span class="muted">${esc(order.tracking.number)}</span></p>`
    : order.tracking?.number
      ? `<p class="muted">${esc(order.tracking.number)}</p>`
      : ''
  return `
<h1>${esc(p.order)} ${esc(order.number)}</h1>
<p><span class="tag">${esc(p.status[order.status] ?? order.status)}</span></p>
${tracking}
<h2>${esc(p.invoice)}</h2>
<div class="cols">
  <p><span class="muted">${esc(p.invoiceNo)}</span><br>${esc(order.invoiceNumber || order.number)}</p>
  <p><span class="muted">${esc(p.orderNo)}</span><br>${esc(order.number)}</p>
  <p><span class="muted">${esc(p.date)}</span><br>${esc(shortDate(order.paidAt || order.createdAt, lang))}</p>
</div>
<div class="cols">
  <p><span class="muted">${esc(p.from)}</span><br>${seller.map(esc).join('<br>')}</p>
  <p><span class="muted">${esc(p.billedTo)}</span><br>${billed.map(esc).join('<br>')}</p>
</div>
<div class="wrap"><table>
<thead><tr><th>${esc(p.item)}</th><th class="r">${esc(p.qty)}</th><th class="r">${esc(p.unit)}</th><th class="r">${esc(p.amount)}</th></tr></thead>
<tbody>${order.lines.map(line).join('')}
<tr><td colspan="3">${esc(p.subtotal)}</td><td class="r">${m(order.subtotal)}</td></tr>
${order.delivery ? `<tr><td colspan="3">${esc(p.shipping)}: ${esc(p.delivery[order.delivery] ?? order.delivery)}</td><td class="r">${m(order.shipping)}</td></tr>` : ''}
<tr class="total"><td colspan="3">${esc(p.total)}</td><td class="r">${m(order.total)}</td></tr>
</tbody></table></div>
<p class="muted">${esc(order.vatRate ? `${p.vat(order.vatRate)}: ${money(order.vat, lang)}` : p.noVat)}</p>
${order.paidAt ? `<p class="muted">${esc(p.paid(shortDate(order.paidAt, lang)))}</p>` : ''}
<p class="noprint"><a class="btn" href="${esc(config.siteUrl + prefixRoute('/', lang))}">${esc(p.back)}</a></p>
<p class="noprint muted">${esc(p.print)}</p>`
}
