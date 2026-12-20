import { eventBySlug } from '../../../src/content/catalog/community.js'
import { notices } from '../../../src/content/copy/notices.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { CARRIERS, clean, lineName, money, shortDate, when } from '../lib/format.js'
import { esc, htmlPage } from '../lib/html.js'

/*
  {API_URL}/admin: the team's page. Open to signed-in members whose email is
  in ADMIN_EMAILS (sign in on the website first, the cookie is shared).
  Plain HTML forms, no script; every POST passes the same Origin check as the
  rest of the API, and answers with a redirect back (so reloading never
  sends twice).

  Orders: mark shipped with carrier and tracking number (the customer gets the
  tracking email), ready to pick up (email), delivered. Below: upcoming
  appointments, event sign ups, coach applications, newsletter count.
*/
export default async function adminRoutes(app) {
  const { config, db, session, orders } = app

  async function admin(req) {
    const member = await session.member(req)
    return { member, ok: Boolean(member && config.adminEmails.includes(member.email)) }
  }
  const langOf = (req) => safeLang(req.query?.lang || config.team.lang)

  app.get('/admin', async (req, reply) => {
    const lang = langOf(req)
    const n = notices[lang]
    const a = n.admin
    const { member, ok } = await admin(req)
    if (!ok) {
      const msg = member ? a.notAdmin : a.signIn
      return htmlPage(reply.code(member ? 403 : 401), {
        lang,
        title: a.title,
        body: `<h1>${esc(a.title)}</h1><p>${esc(msg)}</p><p><a class="btn" href="${esc(config.siteUrl + prefixRoute('/account', lang))}">${esc(n.page.back)}</a></p>`,
      })
    }

    const list = await db.orders.find({ status: { $ne: 'pending' } }).sort({ createdAt: -1 }).limit(100).toArray()
    const bookings = await db.bookings.find({ active: true, start: { $gte: new Date(Date.now() - 864e5) } }).sort({ start: 1 }).limit(50).toArray()
    const rsvps = await db.rsvps.find().sort({ createdAt: -1 }).limit(100).toArray()
    const applications = await db.applications.find().sort({ createdAt: -1 }).limit(30).toArray()
    const subscribers = await db.newsletter.countDocuments({ status: 'confirmed' })

    const carrierOptions = CARRIERS.map((c) => `<option value="${c}">${esc(a.carriers[c])}</option>`).join('')
    const actions = (o) => {
      const goods = o.lines.some((l) => l.kind === 'product')
      if (!goods || o.status === 'delivered' || o.status === 'failed') return ''
      const base = `${config.apiUrl}/admin/orders/${encodeURIComponent(o.number)}`
      const ship =
        o.delivery !== 'pickup' && ['paid', 'shipped'].includes(o.status)
          ? `<form class="inline" method="post" action="${base}/ship?lang=${lang}"><select name="carrier" aria-label="${esc(a.carrier)}">${carrierOptions}</select><input name="tracking" required maxlength="60" placeholder="${esc(a.tracking)}" aria-label="${esc(a.tracking)}" value="${esc(o.tracking?.number || '')}"><button>${esc(a.ship)}</button></form>`
          : ''
      const ready = o.delivery === 'pickup' && o.status === 'paid' ? `<form class="inline" method="post" action="${base}/status?lang=${lang}"><input type="hidden" name="status" value="ready"><button>${esc(a.ready)}</button></form>` : ''
      const delivered = `<form class="inline" method="post" action="${base}/status?lang=${lang}"><input type="hidden" name="status" value="delivered"><button class="quiet">${esc(a.delivered)}</button></form>`
      return ship + ready + delivered
    }
    const orderRow = (o) => {
      const items = o.lines.map((l) => esc(`${l.qty}× ${l.kind === 'ticket' ? `${n.page.ticket}: ${l.name}` : lineName(l, lang)}`)).join('<br>')
      const addr = o.address ? `${o.address.street}, ${o.address.zip} ${o.address.city}` : o.delivery ? n.page.delivery[o.delivery] : ''
      return `<tr><td><a href="${config.apiUrl}/orders/${esc(o.number)}">${esc(o.number)}</a><br><span class="muted">${esc(shortDate(o.createdAt, lang))}</span></td>
<td>${esc(o.name)}<br><span class="muted">${esc(o.email)}</span><br><span class="muted">${esc(addr)}</span></td>
<td>${items}</td><td class="r">${esc(money(o.total, lang))}</td>
<td><span class="tag">${esc(n.page.status[o.status] ?? o.status)}</span>${o.tracking?.url ? `<br><a href="${esc(o.tracking.url)}" rel="noreferrer">${esc(o.tracking.number)}</a>` : ''}${actions(o)}</td></tr>`
    }
    const table = (head, rows) => (rows.length ? `<div class="wrap"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : `<p class="muted">${esc(a.none)}</p>`)

    const body = `<h1>${esc(a.title)}</h1>
${req.query.saved ? `<p class="note" role="status">${esc(a.saved)}</p>` : ''}
<p class="muted">${esc(member.email)} · ${esc(a.newsletter(subscribers))}</p>
<h2>${esc(a.orders)}</h2>
${table([n.page.orderNo, n.page.billedTo, n.page.item, n.page.total, ''], list.map(orderRow))}
<h2>${esc(a.bookings)}</h2>
${table(
  [n.page.date, a.cols.person, a.cols.what],
  bookings.map((b) => `<tr><td>${esc(when(b.start, lang))}</td><td>${esc(b.name)}<br><span class="muted">${esc(b.email)} ${esc(b.phone || '')}</span></td><td>${esc(n.booking.types[b.type] ?? b.type)}<br><span class="muted">${esc(b.place || '')}</span></td></tr>`),
)}
<h2>${esc(a.rsvps)}</h2>
${table(
  [a.cols.event, a.cols.person, a.cols.people],
  rsvps.map((r) => `<tr><td>${esc(eventBySlug(r.event)?.name[lang] ?? r.event)}</td><td>${esc(r.name)}<br><span class="muted">${esc(r.email)}</span></td><td class="r">${r.people}</td></tr>`),
)}
<h2>${esc(a.applications)}</h2>
${table(
  [n.page.date, a.cols.person, a.cols.message],
  applications.map((x) => `<tr><td>${esc(shortDate(x.createdAt, lang))}</td><td>${esc(x.name)}<br><span class="muted">${esc(x.email)} ${esc(x.phone)}<br>${esc(x.city)}</span></td><td>${esc(x.motivation.slice(0, 400))}</td></tr>`),
)}`
    return htmlPage(reply, { lang, title: a.title, body })
  })

  const done = (reply, lang) => reply.redirect(`${config.apiUrl}/admin?lang=${lang}&saved=1`, 303)

  app.post('/admin/orders/:number/ship', async (req, reply) => {
    if (!(await admin(req)).ok) return reply.code(403).send({ error: 'admin' })
    const carrier = CARRIERS.includes(req.body?.carrier) ? req.body.carrier : 'other'
    const tracking = clean(req.body?.tracking, 60)
    if (!tracking) return reply.code(400).send({ error: 'tracking' })
    const order = await orders.ship(String(req.params.number), carrier, tracking)
    if (!order) return reply.code(409).send({ error: 'status' })
    return done(reply, langOf(req))
  })

  app.post('/admin/orders/:number/status', async (req, reply) => {
    if (!(await admin(req)).ok) return reply.code(403).send({ error: 'admin' })
    const status = ['ready', 'delivered'].includes(req.body?.status) ? req.body.status : null
    if (!status) return reply.code(400).send({ error: 'status' })
    const order = await orders.setStatus(String(req.params.number), status)
    if (!order) return reply.code(409).send({ error: 'status' })
    return done(reply, langOf(req))
  })
}
