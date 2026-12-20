import { useState } from 'react'
import { useParams } from 'react-router'
import { ArrowLeft, CalendarPlus, MapPin } from '@phosphor-icons/react'
import { eventBySlug } from '../../content/catalog/community'
import { useArea, useL } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { buildIcs, downloadIcs } from '../../lib/ics'
import { TLink } from '../../lib/transition'
import Button from '../../components/Button'
import Img from '../../components/Img'
import Title from '../../components/Title'
import Reveal from '../../components/Reveal'
import { Price, Qty } from '../../components/shop/parts'
import { DateBlock, EventLine, EventPrice, SpotsBar, eventDate, spanDays, spotsLeft, upcomingEvents, useEventFormat } from '../../components/events/shared'
import Rsvp from '../../components/events/Rsvp'
import NotFound from '../NotFound'

/*
  /events/:slug. A dark photo band with the name, then the story and the
  plan of the day on the left, and on the right a ticket: date, place,
  price, spots left and the action. Paid events put tickets in the bag;
  free events take a short sign up.
  PLACEHOLDER: events are demo content (catalog/community.js).
*/
export default function Event() {
  const { slug } = useParams()
  const event = eventBySlug(slug)
  if (!event) return <NotFound />
  return <EventPage key={slug} event={event} />
}

function EventPage({ event }) {
  const e = useArea('events')
  const d = e.detail
  const L = useL()
  const fmt = useEventFormat()
  const name = L(event.name)
  useDocumentTitle(name)

  const days = spanDays(event)
  const others = upcomingEvents().filter((ev) => ev.slug !== event.slug)

  const addToCalendar = () => {
    const start = eventDate(event.start)
    const end = eventDate(event.end)
    downloadIcs(
      `okyfit-${event.slug}.ics`,
      buildIcs({
        title: `OKYFIT · ${name}`,
        start,
        minutes: Math.max(30, Math.round((end - start) / 60000)),
        location: L(event.place),
        description: L(event.summary),
      }),
    )
  }

  return (
    <>
      <section className="on-dark relative flex min-h-[max(100svh,560px)] flex-col justify-end overflow-hidden bg-[#0a0a0b] text-white" aria-labelledby="event-title">
        <div className="absolute inset-0">
          <Img image={event.image} alt="" eager width={1920} sizes="100vw" className="h-full w-full object-cover" style={{ objectPosition: event.focus }} />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.95),rgb(10_10_11/0.5)_55%,rgb(10_10_11/0.35))]" />
        </div>
        <div className="shell relative pb-10 pt-28 md:pb-14">
          <TLink to="/events" className="t-label group mb-10 inline-flex items-center gap-2.5 text-white/70 transition-colors hover:text-white">
            <ArrowLeft size={13} className="transition-transform duration-500 group-hover:-translate-x-1" aria-hidden="true" />
            {d.back}
          </TLink>
          <p className="t-label mb-5 flex items-center gap-3 text-white/70">
            <span className="text-[#baff00]">{e.type[event.type]}</span>
            <span>{L(event.place)}</span>
          </p>
          <Title as="h1" id="event-title" className="t-display max-w-[16ch] text-[clamp(3.2rem,min(8vw,14svh),8.5rem)] text-white">
            {name}
          </Title>
          <p translate="no" className="t-lead mt-6 text-white/85">
            {fmt.weekdayLong(event.start)}, {fmt.date(event.start)}
            {days > 1 ? ` ${e.until} ${fmt.date(event.end)}` : `, ${fmt.time(event.start)} ${e.until} ${fmt.time(event.end)}`}
          </p>
        </div>
      </section>

      <section className="shell grid gap-14 py-20 md:py-28 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <h2 className="t-label mb-6 text-stone">{d.about}</h2>
          <Reveal>
            <p className="t-h2 text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.15]">{L(event.summary)}</p>
          </Reveal>

          <h2 className="t-label mb-8 mt-20 text-stone">{d.agenda}</h2>
          <ol className="relative">
            {L(event.agenda).map((step, i, all) => (
              <Reveal as="li" key={step} delay={i * 0.05} className="relative grid grid-cols-[4.5rem_1fr] gap-4 pb-9 last:pb-0">
                {i < all.length - 1 && <span className="absolute bottom-0 left-[1.15rem] top-12 w-px bg-ivory/12" aria-hidden="true" />}
                <span className="t-display tabular text-[2.6rem] leading-none text-ivory/30">{String(i + 1).padStart(2, '0')}</span>
                <span className="t-h3 pt-1.5 text-[1.5rem] md:text-[1.8rem]">{step}</span>
              </Reveal>
            ))}
          </ol>

          <h2 className="t-label mb-5 mt-20 text-stone">{d.bring}</h2>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {d.bringList.map((item) => (
              <li key={item} className="flex items-center gap-3 text-[0.98rem]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-gold" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="order-first lg:order-none lg:col-span-5 lg:col-start-8">
          <div className="lg:sticky lg:top-28">
            <Ticket event={event} onCalendar={addToCalendar} />
          </div>
        </div>
      </section>

      {others.length > 0 && (
        <section className="bg-sand" aria-labelledby="more-events">
          <div className="shell py-20 md:py-28">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Title id="more-events" className="t-display text-[clamp(2.6rem,5vw,4.6rem)]">
                {d.more}
              </Title>
              <TLink to="/events" className="t-label border-b border-ivory/30 pb-1 transition-colors hover:border-ivory">
                {d.back}
              </TLink>
            </div>
            <ul className="mt-10">
              {others.map((ev) => (
                <li key={ev.slug} className="border-b border-ivory/10">
                  <EventLine event={ev} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}

/*
  The ticket: facts on top, a torn line with two square notches, then the
  action. Paid: quantity and "add to bag". Free: the sign up form.
*/
function Ticket({ event, onCalendar }) {
  const e = useArea('events')
  const d = e.detail
  const L = useL()
  const fmt = useEventFormat()
  const { add } = useStore()
  const [qty, setQty] = useState(1)
  const left = spotsLeft(event)
  const paid = event.price > 0
  const days = spanDays(event)
  const max = Math.max(1, Math.min(4, left))

  return (
    <div className="relative rounded-[2px] border border-ivory/10 bg-onyx-2">
      <div className="p-6 md:p-8">
        <p className="t-label flex items-center justify-between text-stone">
          <span>OKYFIT · {d.ticket}</span>
          <span className="tabular">{event.slug.slice(0, 3).toUpperCase()}{event.start.slice(5, 10).replace('-', '')}</span>
        </p>
        <DateBlock iso={event.start} className="mt-6" />
        <dl className="mt-8 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-[0.95rem] max-[319px]:grid-cols-1 max-[319px]:gap-y-1">
          <dt className="t-label pt-1 text-stone">{d.when}</dt>
          <dd translate="no">
            {days > 1
              ? `${fmt.short(event.start)} ${e.until} ${fmt.short(event.end)} · ${e.days(days)}`
              : `${fmt.time(event.start)} ${e.until} ${fmt.time(event.end)}`}
          </dd>
          <dt className="t-label pt-1 text-stone">{d.where}</dt>
          <dd className="flex items-start gap-1.5">
            <MapPin size={15} className="mt-1 shrink-0" aria-hidden="true" />
            {L(event.place)}
          </dd>
          <dt className="t-label pt-1 text-stone">{d.price}</dt>
          <dd>
            <EventPrice event={event} />
          </dd>
        </dl>
        <SpotsBar event={event} className="mt-7" />
      </div>

      {/* Tear line with square notches cut into both edges. */}
      <div className="relative h-px" aria-hidden="true">
        <span className="absolute inset-x-6 top-0 border-t border-ivory/15" />
        <span className="absolute -left-px -top-2.5 h-5 w-2.5 border-y border-r border-ivory/10 bg-onyx" />
        <span className="absolute -right-px -top-2.5 h-5 w-2.5 border-y border-l border-ivory/10 bg-onyx" />
      </div>

      <div className="p-6 md:p-8">
        {paid ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Qty value={qty} onChange={(n) => setQty(Math.max(1, Math.min(max, n)))} max={max} labels={{ qty: d.qty, less: d.less, more: d.more }} />
              <p className="text-right">
                <span className="t-label block text-stone">{d.total}</span>
                <Price value={event.price * qty} className="font-serif text-[1.8rem] leading-none" />
              </p>
            </div>
            <Button size="lg" full disabled={left === 0} onClick={() => add({ kind: 'ticket', slug: event.slug, qty })}>
              {left === 0 ? e.soldOut : d.add(qty)}
            </Button>
            <p className="text-[0.82rem] text-stone">{d.ticketNote}</p>
          </div>
        ) : left === 0 ? (
          <p className="t-h3 text-[1.6rem]">{e.soldOut}</p>
        ) : (
          <Rsvp event={event} />
        )}

        <button
          type="button"
          onClick={onCalendar}
          className="t-label mt-6 inline-flex items-center gap-2 text-stone underline-offset-4 transition-colors hover:text-ivory hover:underline"
        >
          <CalendarPlus size={15} aria-hidden="true" /> {d.calendar}
        </button>
      </div>
    </div>
  )
}
