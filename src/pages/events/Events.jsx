import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TLink } from '../../lib/transition'
import PillarHero from '../../components/PillarHero'
import Button from '../../components/Button'
import Img from '../../components/Img'
import Title from '../../components/Title'
import Reveal from '../../components/Reveal'
import { DateBlock, EventPrice, SpotsBar, spanDays, upcomingEvents, useEventFormat } from '../../components/events/shared'

const TYPES = ['all', 'challenge', 'meetup', 'event']

/*
  /events: OKYFIT EVENTS.
  The list is a calendar ledger: one wide row per event, grouped by month,
  with a big date, the spots left as a thin bar and the price. On a desktop
  a framed photo on the right follows the row you point at; phones show the
  photo inside each row.
  PLACEHOLDER: the events come from catalog/community.js and are demo content.
*/
export default function Events() {
  const e = useArea('events')
  const { t, media } = useContent()
  const L = useL()
  const fmt = useEventFormat()
  useDocumentTitle(t.routes.events)

  const all = useMemo(() => upcomingEvents(), [])
  const [type, setType] = useState('all')
  const list = type === 'all' ? all : all.filter((ev) => ev.type === type)
  const [active, setActive] = useState(all[0]?.slug)
  const shown = list.find((ev) => ev.slug === active) ?? list[0]

  // Rows grouped under their month ("Januar 2027").
  const months = []
  list.forEach((ev) => {
    const key = ev.start.slice(0, 7)
    const last = months[months.length - 1]
    if (last?.key === key) last.items.push(ev)
    else months.push({ key, label: fmt.monthLong(ev.start), items: [ev] })
  })

  const counts = Object.fromEntries(TYPES.map((k) => [k, k === 'all' ? all.length : all.filter((ev) => ev.type === k).length]))
  const next = all[0]

  return (
    <>
      <PillarHero pillar="events" title={e.title} lead={e.lead} image={media.classDance} focus="50% 30%">
        {next && (
          <Button to={`/events/${next.slug}`} size="lg">
            {e.ctaNext}
          </Button>
        )}
        <Button to="/team" variant="ghost" size="lg">
          {e.ctaTeam}
        </Button>
      </PillarHero>

      <section className="shell py-16 md:py-24" aria-labelledby="events-list">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Title id="events-list" className="t-display text-[clamp(3rem,6vw,6rem)]">
              {e.listTitle}
            </Title>
            <p className="t-label tabular mt-4 text-stone">{e.count(list.length)}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 lg:col-span-5 lg:justify-end" role="group" aria-label={e.filter}>
            {TYPES.map((k) => {
              const on = type === k
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  disabled={counts[k] === 0}
                  onClick={() => setType(k)}
                  className={`t-label inline-flex h-10 items-center gap-1.5 rounded-[2px] border px-4 transition-colors duration-300 disabled:opacity-35 ${
                    on ? 'border-ivory bg-ivory text-onyx' : 'border-ivory/15 hover:border-ivory/50'
                  }`}
                >
                  {e.chips[k]}
                  <sup className="tabular text-[0.6rem] opacity-60">{counts[k]}</sup>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            {list.length === 0 && <p className="t-lead text-stone">{e.empty}</p>}
            {months.map((m) => (
              <div key={m.key} className="mb-10 last:mb-0">
                <h3 translate="no" className="t-label mb-2 text-stone">
                  <span className="capitalize">{m.label}</span>
                </h3>
                <ul>
                  {m.items.map((ev) => (
                    <Reveal as="li" key={ev.slug} className="border-b border-ivory/10">
                      <EventRow event={ev} active={shown?.slug === ev.slug} onActive={() => setActive(ev.slug)} />
                    </Reveal>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* The framed photo that follows the row you point at (desktop only). */}
          <aside className="hidden lg:col-span-4 lg:block" aria-hidden="true">
            <div className="sticky top-32">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-graphite">
                <AnimatePresence initial={false}>
                  {shown && (
                    <motion.div
                      key={shown.slug}
                      className="absolute inset-0"
                      initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
                      animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                      exit={{ opacity: 0, transition: { duration: 0.6, delay: 0.3 } }}
                      transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
                    >
                      <Img image={shown.image} alt="" width={900} sizes="30vw" className="h-full w-full object-cover" style={{ objectPosition: shown.focus }} />
                    </motion.div>
                  )}
                </AnimatePresence>
                {shown && (
                  <span translate="no" className="t-label tabular absolute bottom-4 left-4 z-10 max-w-[calc(100%-2rem)] truncate rounded-[2px] bg-white/85 px-2 py-1 text-ink backdrop-blur-sm">
                    {fmt.short(shown.start)} · {shown.city}
                  </span>
                )}
              </div>
              {shown && <p className="t-h3 mt-4 text-[1.4rem]">{L(shown.name)}</p>}
            </div>
          </aside>
        </div>
      </section>

      {/* Host an event with OKYFIT: a request, not a listing. */}
      <section className="bg-sand" aria-labelledby="events-host">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[360px] overflow-hidden lg:min-h-[480px]">
            <Img image={media.igGroupDance} alt="" width={1400} sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
          </div>
          <div className="shell flex flex-col justify-center py-14 lg:px-16 xl:px-24">
            <Title id="events-host" className="t-display text-[clamp(2.8rem,5vw,5rem)]">
              {e.host.title}
            </Title>
            <p className="t-lead mt-6 max-w-[40ch] text-stone">{e.host.text}</p>
            <TLink
              to="/contact"
              className="t-label group mt-10 inline-flex items-center gap-3 self-start border-b border-ivory/30 pb-2 transition-colors hover:border-ivory"
            >
              {e.host.cta}
              <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1" aria-hidden="true" />
            </TLink>
          </div>
        </div>
      </section>
    </>
  )
}

function EventRow({ event, active, onActive }) {
  const e = useArea('events')
  const L = useL()
  const fmt = useEventFormat()
  const days = spanDays(event)
  const when = days > 1 ? `${e.until} ${fmt.short(event.end)} · ${e.days(days)}` : `${fmt.time(event.start)} ${e.until} ${fmt.time(event.end)}`

  return (
    <TLink
      to={`/events/${event.slug}`}
      onPointerEnter={onActive}
      onFocus={onActive}
      className={`group grid gap-5 py-8 transition-colors duration-500 md:grid-cols-[8.5rem_1fr] md:gap-8 lg:grid-cols-[9rem_1fr_10rem] lg:py-10 ${active ? 'lg:bg-ivory/[0.025]' : ''}`}
    >
      {/* Phones and tablets: the photo sits inside the row. */}
      <div className="relative aspect-[16/9] overflow-hidden rounded-[2px] bg-graphite md:col-span-2 lg:hidden">
        <Img image={event.image} alt="" width={900} sizes="100vw" className="h-full w-full object-cover" style={{ objectPosition: event.focus }} />
      </div>

      <div className="lg:pl-3">
        <DateBlock iso={event.start} />
        <p translate="no" className="t-label mt-3 text-stone">{when}</p>
      </div>

      <div className="min-w-0">
        <p className="t-label flex items-center gap-2 text-stone">
          <span className={`inline-block h-1.5 w-1.5 rounded-[1px] ${event.price > 0 ? 'bg-ivory' : 'bg-gold'}`} aria-hidden="true" />
          {e.type[event.type]} · {L(event.place)}
        </p>
        <h4 className="t-h2 mt-3 text-[clamp(1.9rem,3.2vw,2.8rem)] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:translate-x-1.5">
          {L(event.name)}
        </h4>
        <p className="mt-3 max-w-[52ch] text-[0.95rem] text-stone">{L(event.summary)}</p>
        <SpotsBar event={event} className="mt-6 max-w-[320px] lg:hidden" />
      </div>

      <div className="flex items-end justify-between gap-6 md:col-start-2 lg:col-start-auto lg:flex-col lg:items-end lg:justify-between lg:pr-3">
        <EventPrice event={event} note={false} className="font-serif text-[1.7rem] leading-none" />
        <SpotsBar event={event} className="hidden w-full lg:block" />
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[2px] bg-ivory/[0.06] transition-colors duration-300 group-hover:bg-gold">
          <ArrowUpRight size={17} aria-hidden="true" />
        </span>
      </div>
    </TLink>
  )
}
