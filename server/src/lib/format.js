import crypto from 'node:crypto'
import { timeZone } from '../../../src/content/site.js'
import { INTL_LOCALE, safeLang } from '../../../src/lib/langs.js'
import { chf } from '../../../src/lib/pricing.js'
import { wallClock } from '../../../src/lib/live.js'
import { colours } from '../../../src/content/catalog/products.js'
import checkoutCopy from '../../../src/content/copy/areas/checkout.js'
import { contact } from '../../../src/content/site.js'

/* Small helpers the server's emails and pages share. Same formats as the site. */

export const money = (value, lang) => chf(value, safeLang(lang))

/** Colour and country names as the site shows them ("Negro", "Suiza"). */
export const colourName = (id, lang) => colours[id]?.name?.[safeLang(lang)] ?? id
export const countryName = (code, lang) => checkoutCopy[safeLang(lang)].delivery.countries?.[code] ?? code
/** Our address with the country in the reader's language. */
export const ourPlace = (lang) => contact.place.replace('Schweiz', countryName('CH', lang))
/** "CurveLift Leggings, Negro, M" or the ticket's event name. */
export const lineName = (l, lang) => (l.kind === 'ticket' ? l.name : `${l.name}, ${colourName(l.colour, lang)}, ${l.size}`)
export { wallClock }

/** "Thursday, 7 January, 19:00" in Swiss time, in the visitor's language. */
export function when(date, lang, { time = true } = {}) {
  return new Intl.DateTimeFormat(INTL_LOCALE[safeLang(lang)], {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(time ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
  }).format(date)
}

/** "20.12.2026" style date for invoices. */
export const shortDate = (date, lang) => new Intl.DateTimeFormat(INTL_LOCALE[safeLang(lang)], { timeZone, dateStyle: 'medium' }).format(date)

/** Order numbers people can read out on the phone: OKY- and 7 letters or digits, no look-alikes. */
export function orderNumber() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return 'OKY-' + Array.from(crypto.randomBytes(7), (b) => abc[b % abc.length]).join('')
}

/** Trimmed text, at most `max` characters, no control characters. */
export const clean = (v, max = 120) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max)

// Where customers follow a parcel. The number is added at the end.
const TRACK = {
  post: 'https://service.post.ch/ekp-web/ui/entry/search/',
  dhl: 'https://www.dhl.com/ch-en/home/tracking.html?tracking-id=',
  dpd: 'https://tracking.dpd.de/status/en_CH/parcel/',
  ups: 'https://www.ups.com/track?tracknum=',
  planzer: 'https://www.planzer.ch/en/tracking?number=',
}
export const CARRIERS = ['post', 'dhl', 'dpd', 'ups', 'planzer', 'other']
export const trackingUrl = (carrier, number) => (TRACK[carrier] ? TRACK[carrier] + encodeURIComponent(number) : null)

/** Next number in a running series, e.g. invoices: OKY-2026-0001. */
export async function nextNumber(db, series, prefix) {
  const doc = await db.counters.findOneAndUpdate({ _id: series }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' })
  return `${prefix}${String(doc.n).padStart(4, '0')}`
}
