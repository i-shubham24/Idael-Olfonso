import { ArrowUpRight } from '@phosphor-icons/react'
import { timeZone } from '../../content/site'
import { events } from '../../content/catalog/community'
import { clubTimeToDate } from '../../lib/ics'
import { useArea, useContent, useL } from '../../lib/i18n'
import { TLink } from '../../lib/transition'
import { Price } from '../shop/parts'

/*
  Shared pieces for the events pages and the team teaser.
  Event times in the catalogue are Swiss wall clock times ("2027-01-23T19:00").
  PLACEHOLDER: the events themselves are demo content until the client sends real ones.
*/

/** Swiss wall clock ISO ("2027-01-23T19:00") to a real Date. */
export function eventDate(iso) {
  const [date, time = '00:00'] = iso.split('T')
  const [y, m, d] = date.split('-').map(Number)
  return clubTimeToDate({ y, m, d }, time)
}

/** Upcoming events (not yet ended), soonest first. */
export function upcomingEvents(now = new Date()) {
  return events
    .filter((e) => eventDate(e.end) >= now)
    .sort((a, b) => eventDate(a.start) - eventDate(b.start))
}

export const spotsLeft = (e) => Math.max(0, e.capacity - e.taken)

/** Date formatting in Swiss time for the current language. */
export function useEventFormat() {
  const { lang } = useContent()
  const locale = lang === 'de' ? 'de-CH' : 'en-GB'
  const f = (opts) => new Intl.DateTimeFormat(locale, { timeZone, ...opts })
  return {
    day: (iso) => f({ day: 'numeric' }).format(eventDate(iso)),
    month: (iso) => f({ month: 'short' }).format(eventDate(iso)).replace('.', ''),
    monthLong: (iso) => f({ month: 'long', year: 'numeric' }).format(eventDate(iso)),
    weekday: (iso) => f({ weekday: 'short' }).format(eventDate(iso)).replace('.', ''),
    weekdayLong: (iso) => f({ weekday: 'long' }).format(eventDate(iso)),
    date: (iso) => f({ day: 'numeric', month: 'long', year: 'numeric' }).format(eventDate(iso)),
    short: (iso) => f({ day: 'numeric', month: 'short' }).format(eventDate(iso)),
    time: (iso) => f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(eventDate(iso)),
  }
}

/** Calendar days an event spans (1 for a single evening). */
export function spanDays(e) {
  const a = e.start.slice(0, 10)
  const b = e.end.slice(0, 10)
  return Math.round((Date.parse(`${b}T00:00Z`) - Date.parse(`${a}T00:00Z`)) / 864e5) + 1
}

/* The big date: day number in serif, month and weekday as small capitals. */
export function DateBlock({ iso, size = 'lg', className = '' }) {
  const fmt = useEventFormat()
  const big = size === 'lg' ? 'text-[clamp(3.6rem,6vw,5.5rem)]' : size === 'md' ? 'text-[3rem]' : 'text-[2.2rem]'
  return (
    <div className={`flex items-end gap-3 ${className}`} translate="no">
      <span className={`t-display tabular leading-[0.8] ${big}`}>{fmt.day(iso)}</span>
      <span className="t-label flex flex-col gap-1 pb-[0.2em] leading-none">
        <span>{fmt.month(iso)}</span>
        <span className="text-stone">{fmt.weekday(iso)}</span>
      </span>
    </div>
  )
}

/* Spots left as a thin bar: the taken share filled, the words beside it. */
export function SpotsBar({ event, className = '', tone = 'light' }) {
  const e = useArea('events')
  const left = spotsLeft(event)
  const share = Math.min(1, event.taken / event.capacity)
  const few = left > 0 && left / event.capacity <= 0.25
  const label = left === 0 ? e.soldOut : few ? e.fewLeft(left) : e.spotsLeft(left)
  const track = tone === 'dark' ? 'bg-white/15' : 'bg-ivory/12'
  const fill = tone === 'dark' ? 'bg-white' : 'bg-ivory'
  return (
    <div className={className}>
      <p
        className={`t-label mb-2 ${
          few || left === 0 ? (tone === 'dark' ? 'text-[#baff00]' : 'text-gold') : tone === 'dark' ? 'text-white/70' : 'text-stone'
        }`}
      >
        {label}
      </p>
      <div className={`relative h-[3px] w-full overflow-hidden rounded-[1px] ${track}`} aria-hidden="true">
        <span className={`absolute inset-y-0 left-0 ${few ? 'bg-gold' : fill}`} style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  )
}

/* Price or "Free", plus "per person" when it costs something. */
export function EventPrice({ event, className = '', note = true }) {
  const e = useArea('events')
  if (!(event.price > 0)) return <span className={className}>{e.free}</span>
  return (
    <span className={className}>
      <Price value={event.price} />
      {note && <span className="t-label ml-2 text-stone">{e.perPerson}</span>}
    </span>
  )
}

/* A compact line for teasers and "more events": date, type, name, arrow. */
export function EventLine({ event }) {
  const e = useArea('events')
  const L = useL()
  return (
    <TLink
      to={`/events/${event.slug}`}
      className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 rounded-[2px] py-5 transition-colors duration-300 md:gap-8"
    >
      <DateBlock iso={event.start} size="sm" className="w-[5.5rem]" />
      <span className="min-w-0">
        <span className="t-label text-stone">
          {e.type[event.type]} · {event.city}
        </span>
        <span className="t-h3 mt-1 block truncate text-[1.45rem] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1 md:text-[1.75rem]">
          {L(event.name)}
        </span>
      </span>
      <span className="grid h-10 w-10 place-items-center rounded-[2px] bg-ivory/[0.06] transition-colors duration-300 group-hover:bg-gold">
        <ArrowUpRight size={16} aria-hidden="true" />
      </span>
    </TLink>
  )
}
