import { events } from '../../../src/content/catalog/community.js'
import live from '../../../src/content/copy/areas/live.js'
import { notices } from '../../../src/content/copy/notices.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { liveState } from '../../../src/lib/live.js'
import { when, wallClock } from './format.js'

/*
  Reminder emails, checked every few minutes (REMINDERS, on in production):
    live sessions   the day before and 15 minutes before, to members whose
                    active plan includes the session.
    events          the day before, to ticket buyers and free sign ups.
    appointments    the day before, to whoever booked a call or a meeting.
  Each reminder is written to `reminders` before it is sent, under a unique
  key (kind, session, email), so a restart or a second server never sends it twice.
*/
const DAY = 24 * 3600e3

export function reminderJob({ config, db, mailer, log, now = () => new Date() }) {
  const site = (route, lang) => `${config.siteUrl}${prefixRoute(route, lang)}`

  /** Claims the reminder; false when it was already sent. */
  async function claim(key) {
    try {
      await db.reminders.insertOne({ key, at: new Date() })
      return true
    } catch (err) {
      if (err.code === 11000) return false
      throw err
    }
  }

  async function send(key, to, lang, build) {
    if (!(await claim(key))) return 0
    try {
      await mailer.deliver({ to, lang, ...build(notices[lang]) })
      return 1
    } catch (err) {
      // Free the claim so the next run tries again.
      await db.reminders.deleteOne({ key })
      log.error({ err, key }, 'reminder failed')
      return 0
    }
  }

  async function run() {
    const at = now()
    let sent = 0
    const { upcoming } = liveState(at)
    for (const s of upcoming) {
      const left = s.startDate - at
      const kind = left <= 20 * 60e3 && left > 0 ? 'liveSoon' : left <= DAY && left > 20 * 60e3 ? 'liveDay' : null
      if (!kind) continue
      const members = await db.members
        .find({ 'subscription.status': { $in: ['trialing', 'active'] }, 'subscription.plan': { $in: s.plans } })
        .project({ email: 1, lang: 1 })
        .toArray()
      for (const m of members) {
        const lang = safeLang(m.lang)
        sent += await send(`${kind}:${s.id}:${m.email}`, m.email, lang, (n) => ({
          subject: n.reminder[kind].subject(typeName(s, lang)),
          hello: n.hello(),
          paragraphs: [kind === 'liveDay' ? n.reminder.liveDay.text(when(s.startDate, lang)) : n.reminder.liveSoon.text],
          button: { label: n.reminder.liveButton, url: site('/live', lang) },
          sign: n.sign,
        }))
      }
    }

    for (const e of events) {
      const start = wallClock(e.start)
      const left = start - at
      if (left <= 0 || left > DAY) continue
      const people = new Map()
      for (const r of await db.rsvps.find({ event: e.slug }).toArray()) people.set(r.email, { lang: r.lang, name: r.name })
      for (const o of await db.orders.find({ status: { $in: ['paid', 'shipped', 'ready', 'delivered'] }, 'lines.slug': e.slug }).toArray()) people.set(o.email, { lang: o.lang, name: o.name })
      for (const [email, p] of people) {
        const lang = safeLang(p.lang)
        sent += await send(`eventDay:${e.slug}:${email}`, email, lang, (n) => ({
          subject: n.reminder.eventDay.subject(e.name[lang]),
          hello: n.hello(String(p.name || '').split(' ')[0]),
          paragraphs: [n.reminder.eventDay.text(when(start, lang), e.place[lang])],
          button: { label: n.reminder.eventButton, url: site(`/events/${e.slug}`, lang) },
          sign: n.sign,
        }))
      }
    }
    const bookings = await db.bookings.find({ active: true, start: { $gt: at, $lte: new Date(at.getTime() + DAY) } }).toArray()
    for (const b of bookings) {
      const lang = safeLang(b.lang)
      sent += await send(`bookingDay:${b._id}`, b.email, lang, (n) => ({
        subject: n.reminder.bookingDay.subject,
        hello: n.hello(String(b.name || '').split(' ')[0]),
        paragraphs: [n.reminder.bookingDay.text(n.booking.types[b.type] ?? b.type, when(b.start, lang)), ...(b.place ? [b.place] : []), n.reminder.bookingDay.change],
        sign: n.sign,
      }))
    }
    return sent
  }

  let timer = null
  return {
    run,
    start(everyMs = 5 * 60e3) {
      const tick = () => run().catch((err) => log.error({ err }, 'reminder run failed'))
      timer = setInterval(tick, everyMs)
      timer.unref?.()
      tick()
    },
    stop() {
      clearInterval(timer)
    },
  }
}

// Session titles, as on the Live page: the session's own title or its type.
function typeName(s, lang) {
  return s.title?.[lang] ?? live[lang].types[s.type] ?? s.type
}
