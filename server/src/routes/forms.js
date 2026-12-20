import { eventBySlug } from '../../../src/content/catalog/community.js'
import { availability, sessionTypes } from '../../../src/content/site.js'
import { notices } from '../../../src/content/copy/notices.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { addDays, dateKey, parseKey, slotsOn } from '../../../src/lib/booking.js'
import { clubDateParts, googleCalendarUrl } from '../../../src/lib/ics.js'
import { clean, wallClock, when } from '../lib/format.js'
import { esc, htmlPage } from '../lib/html.js'
import { EMAIL_RE, hashToken, newToken, normEmail } from '../lib/tokens.js'

/*
  The site's forms, saved in Mongo, confirmed to the person by email and sent
  to the team (TEAM_EMAIL). Every POST has a rate limit and a honeypot
  (`website`); a filled honeypot answers ok and keeps nothing.

  POST /forms/rsvp          { event, name, email, people, lang }  free events.
                            Full: 409. The same person twice: updated, no second email.
  POST /forms/apply         the coach application (pages/coaches/Apply.jsx).
  POST /forms/newsletter    { email, lang, tag }  double opt-in: an email with a
                            confirm link; nothing is sent until it is pressed.
  GET  /newsletter/confirm?key       confirms.  GET|POST /newsletter/unsubscribe?key  ends it.
  GET  /booking/slots?type&from&to   free start times per date (Swiss time).
  POST /booking/bookings    books a slot. Taken meanwhile: 409.
*/
const formLimit = { rateLimit: { max: 6, timeWindow: '10 minutes' } }
const text = (v, max) => clean(v, max)
const bodyOf = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {})

export default async function formRoutes(app, opts) {
  const { config, db, mailer } = app
  const now = opts.now ?? (() => new Date())
  const site = (route, lang) => `${config.siteUrl}${prefixRoute(route, lang)}`
  const t = () => notices[config.team.lang]
  const quietly = async (log, what, fn) => {
    try {
      await fn()
    } catch (err) {
      log.error({ err }, `${what} email failed`)
    }
  }

  /* ---------- free events ---------- */
  app.post('/forms/rsvp', { config: formLimit }, async (req, reply) => {
    const b = bodyOf(req)
    if (b.website) return { ok: true }
    const event = eventBySlug(String(b.event || ''))
    const email = normEmail(text(b.email, 254))
    const name = text(b.name, 100)
    const people = Math.max(1, Math.min(6, Math.floor(Number(b.people) || 1)))
    const lang = safeLang(b.lang)
    if (!event || event.price > 0) return reply.code(400).send({ error: 'event' })
    if (!EMAIL_RE.test(email) || !name) return reply.code(400).send({ error: 'fields' })
    const start = wallClock(event.start)
    if (start < now()) return reply.code(410).send({ error: 'past' })

    const existing = await db.rsvps.findOne({ event: event.slug, email })
    const others = await db.rsvps.aggregate([{ $match: { event: event.slug, email: { $ne: email } } }, { $group: { _id: null, n: { $sum: '$people' } } }]).toArray()
    if ((event.taken || 0) + (others[0]?.n || 0) + people > event.capacity) return reply.code(409).send({ error: 'full' })
    await db.rsvps.updateOne(
      { event: event.slug, email },
      { $set: { name, people, lang, updatedAt: new Date() }, $setOnInsert: { event: event.slug, email, createdAt: new Date() } },
      { upsert: true },
    )
    if (existing) return { ok: true }

    const n = notices[lang]
    const eventName = event.name[lang]
    await quietly(req.log, 'rsvp', () =>
      mailer.deliver({
        to: email,
        lang,
        subject: n.rsvp.subject(eventName),
        hello: n.hello(name.split(' ')[0]),
        paragraphs: [n.rsvp.text(eventName, when(start, lang), people), event.place[lang]],
        button: {
          label: n.rsvp.calendar,
          url: googleCalendarUrl({ title: eventName, start, minutes: event.end ? Math.round((wallClock(event.end) - start) / 60000) : 90, location: event.place[lang], description: site(`/events/${event.slug}`, lang) }),
        },
        sign: n.sign,
      }),
    )
    await quietly(req.log, 'team rsvp', () => mailer.team({ subject: t().team.rsvp(eventName, people), paragraphs: [`${name}, ${email}`] }))
    return { ok: true }
  })

  /* ---------- coach applications ---------- */
  app.post('/forms/apply', { config: formLimit, bodyLimit: 32 * 1024 }, async (req, reply) => {
    const b = bodyOf(req)
    if (b.website) return { ok: true }
    const list = (v) => (Array.isArray(v) ? v.slice(0, 12).map((x) => text(x, 40)).filter(Boolean) : [])
    const doc = {
      name: text(b.name, 100),
      email: normEmail(text(b.email, 254)),
      phone: text(b.phone, 30),
      city: text(b.city, 80),
      certifications: text(b.certifications, 1000),
      specialities: list(b.specialities),
      languages: list(b.languages),
      link: text(b.link, 300),
      motivation: text(b.motivation, 3000),
      lang: safeLang(b.lang),
      createdAt: new Date(),
    }
    if (!doc.name || !EMAIL_RE.test(doc.email) || !b.consent || doc.motivation.length < 20) return reply.code(400).send({ error: 'fields' })
    await db.applications.insertOne(doc)
    const n = notices[doc.lang]
    await quietly(req.log, 'apply', () =>
      mailer.deliver({ to: doc.email, lang: doc.lang, subject: n.apply.subject, hello: n.hello(doc.name.split(' ')[0]), paragraphs: [n.apply.text], sign: n.sign }),
    )
    await quietly(req.log, 'team apply', () =>
      mailer.team({
        subject: t().team.apply(doc.name),
        replyTo: doc.email,
        paragraphs: [doc.motivation],
        rows: [
          [t().team.fields.email, doc.email],
          [t().team.fields.phone, doc.phone],
          [t().team.fields.city, doc.city],
          [t().team.fields.certifications, doc.certifications],
          [t().team.fields.specialities, doc.specialities.join(', ')],
          [t().team.fields.languages, doc.languages.join(', ')],
          [t().team.fields.link, doc.link],
        ],
        button: { label: t().team.open, url: `${config.apiUrl}/admin` },
      }),
    )
    return { ok: true }
  })

  /* ---------- newsletter, double opt-in ---------- */
  app.post('/forms/newsletter', { config: formLimit }, async (req, reply) => {
    const b = bodyOf(req)
    if (b.website) return { ok: true }
    const email = normEmail(text(b.email, 254))
    if (!EMAIL_RE.test(email)) return reply.code(400).send({ error: 'email' })
    const lang = safeLang(b.lang)
    const tag = text(b.tag, 60)
    const current = await db.newsletter.findOne({ email })
    if (current?.status === 'confirmed') {
      if (tag) await db.newsletter.updateOne({ email }, { $addToSet: { tags: tag } })
      return { ok: true }
    }
    // At most one confirm email per address every 10 minutes.
    if (current?.sentAt > new Date(Date.now() - 10 * 60000)) return { ok: true }
    const key = newToken()
    await db.newsletter.updateOne(
      { email },
      { $set: { status: 'pending', lang, keyHash: hashToken(key), sentAt: new Date() }, $setOnInsert: { email, createdAt: new Date() }, ...(tag ? { $addToSet: { tags: tag } } : {}) },
      { upsert: true },
    )
    const n = notices[lang].newsletter
    const unsubscribe = `${config.apiUrl}/newsletter/unsubscribe?key=${key}`
    await mailer.deliver({
      to: email,
      lang,
      // One click unsubscribe in mail apps (RFC 8058).
      headers: { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      subject: n.subject,
      hello: notices[lang].hello(),
      paragraphs: [n.text],
      button: { label: n.button, url: `${config.apiUrl}/newsletter/confirm?key=${key}` },
      sign: notices[lang].sign,
      footer: { label: n.unsubscribe, url: unsubscribe },
    })
    return { ok: true }
  })

  const newsletterPage = (reply, lang, which) => {
    const n = notices[lang].newsletter
    return htmlPage(reply, { lang, title: n[which].title, body: `<h1>${esc(n[which].title)}</h1><p>${esc(n[which].text)}</p><p><a class="btn" href="${esc(site('/', lang))}">${esc(n.back)}</a></p>` })
  }
  const byKey = (key) => db.newsletter.findOne({ keyHash: hashToken(String(key || '').slice(0, 100)) })

  app.get('/newsletter/confirm', async (req, reply) => {
    const sub = req.query.key ? await byKey(req.query.key) : null
    if (!sub) return newsletterPage(reply.code(404), safeLang(req.query.lang), 'unsubscribed')
    await db.newsletter.updateOne({ _id: sub._id }, { $set: { status: 'confirmed', confirmedAt: new Date() } })
    return newsletterPage(reply, safeLang(sub.lang), 'confirmed')
  })

  // GET for the link, POST for mail apps' one-click unsubscribe (RFC 8058).
  const unsubscribe = async (req, reply) => {
    const key = req.query.key
    const sub = key ? await byKey(key) : null
    if (sub) await db.newsletter.updateOne({ _id: sub._id }, { $set: { status: 'unsubscribed', unsubscribedAt: new Date() } })
    return newsletterPage(reply, safeLang(sub?.lang || req.query.lang), 'unsubscribed')
  }
  app.get('/newsletter/unsubscribe', unsubscribe)
  app.post('/newsletter/unsubscribe', unsubscribe)

  /* ---------- free call and meetings ---------- */
  const typeById = (id) => sessionTypes.find((s) => s.id === id)
  const KEY_RE = /^\d{4}-\d{2}-\d{2}$/

  /** Free start times per date between two keys, leaving out anything that overlaps a booking. */
  async function freeSlots(type, fromKey, toKey) {
    const at = now()
    const first = dateKey(clubDateParts(at))
    const last = dateKey(addDays(clubDateParts(at), availability.daysAhead))
    const from = fromKey < first ? first : fromKey
    const to = toKey > last ? last : toKey
    const out = {}
    if (from > to) return out
    const booked = await db.bookings
      .find({ active: true, start: { $gte: new Date(at.getTime() - 864e5), $lte: new Date(wallClock(`${to}T23:59`).getTime() + 864e5) } })
      .project({ start: 1, end: 1 })
      .toArray()
    for (let cur = parseKey(from); dateKey(cur) <= to; cur = addDays(cur, 1)) {
      const key = dateKey(cur)
      const slots = slotsOn(type, key, at, new Set()).filter((s) => {
        const start = new Date(s.start).getTime()
        const end = start + type.duration * 60000
        return !booked.some((b) => b.start.getTime() < end && b.end.getTime() > start)
      })
      if (slots.length) out[key] = slots
    }
    return out
  }

  app.get('/booking/slots', { config: { rateLimit: { max: 60, timeWindow: '10 minutes' } } }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const type = typeById(String(req.query.type || ''))
    const { from, to } = req.query
    if (!type || !KEY_RE.test(from) || !KEY_RE.test(to)) return reply.code(400).send({ error: 'query' })
    return freeSlots(type, from, to)
  })

  app.post('/booking/bookings', { config: formLimit }, async (req, reply) => {
    const b = bodyOf(req)
    if (b.website) return { ok: true }
    const type = typeById(String(b.type || ''))
    const email = normEmail(text(b.email, 254))
    const name = text(b.name, 100)
    const date = String(b.date || '')
    if (!type || !KEY_RE.test(date) || !EMAIL_RE.test(email) || !name || !b.consent) return reply.code(400).send({ error: 'fields' })
    const free = (await freeSlots(type, date, date))[date] || []
    const slot = free.find((s) => s.start === String(b.start))
    if (!slot) return reply.code(409).send({ error: 'taken' })

    const start = new Date(slot.start)
    const lang = safeLang(b.lang)
    const doc = {
      type: type.id,
      start,
      end: new Date(start.getTime() + type.duration * 60000),
      status: type.confirm ? 'requested' : 'confirmed',
      active: true,
      name,
      email,
      phone: text(b.phone, 30),
      place: text(typeof b.place === 'object' ? b.place?.[lang] : b.place, 80),
      goal: text(b.goal, 80),
      goals: text(b.goals, 1000),
      lang,
      createdAt: new Date(),
    }
    try {
      await db.bookings.insertOne(doc)
    } catch (err) {
      if (err.code === 11000) return reply.code(409).send({ error: 'taken' })
      throw err
    }
    const n = notices[lang]
    const typeName = n.booking.types[type.id] ?? type.id
    await quietly(req.log, 'booking', () =>
      mailer.deliver({
        to: email,
        lang,
        subject: n.booking.subject,
        hello: n.hello(name.split(' ')[0]),
        paragraphs: [n.booking.text(typeName, when(start, lang)), ...(doc.place ? [doc.place] : []), ...(type.confirm ? [n.booking.pending] : [])],
        button: { label: n.booking.calendar, url: googleCalendarUrl({ title: `OKYFIT: ${typeName}`, start, minutes: type.duration, location: doc.place }) },
        sign: n.sign,
      }),
    )
    const tn = t()
    await quietly(req.log, 'team booking', () =>
      mailer.team({
        subject: tn.team.booking(tn.booking.types[type.id] ?? type.id, when(start, config.team.lang)),
        replyTo: email,
        paragraphs: [`${name}, ${email}${doc.phone ? `, ${doc.phone}` : ''}`, ...(doc.place ? [doc.place] : []), ...(doc.goals ? [doc.goals] : [])],
        button: { label: tn.team.open, url: `${config.apiUrl}/admin` },
      }),
    )
    return { ok: true, id: doc._id.toString(), status: doc.status }
  })
}
