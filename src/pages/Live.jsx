import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { ArrowUpRight, EnvelopeSimple, VideoCamera } from '@phosphor-icons/react'
import CalendarLink from '../components/CalendarLink'
import { timeZone } from '../content/site'
import { planById } from '../content/catalog/training'
import { countdown, liveState, mockNow } from '../lib/live'
import { MEMBERS_DEMO, api, useMember } from '../lib/member'
import { intlLocale, useArea, useContent, useL } from '../lib/i18n'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import PillarHero from '../components/PillarHero'
import Button from '../components/Button'
import Title from '../components/Title'
import Reveal from '../components/Reveal'
import Faq from '../components/training/Faq'

/*
  /live: the dates when Idael trains live on Webex.
  1. A full screen hero.
  2. The state right now: the volt "Join on Webex" button is live from
     15 minutes before a session until it ends; otherwise the next session
     with a countdown and a calendar file.
  3. Every upcoming session, in Swiss time.
  4. How joining works, and which plans include live.

  The schedule is src/content/catalog/live.js, the room link contact.webexRoom
  in site.js. Webex opens in a new tab: nothing of Webex runs on this page.
  In development, /live?now=2027-01-07T19:10 shows the page at that Swiss time.
*/

/** Date and time words for one session in the current language, in Swiss time. */
function useSessionFormat() {
  const { lang } = useContent()
  const to = useArea('live').list.to
  return useMemo(() => {
    const f = (opts) => new Intl.DateTimeFormat(intlLocale(lang), { timeZone, ...opts })
    const day = f({ weekday: 'long', day: 'numeric', month: 'long' })
    const dayNum = f({ day: 'numeric' })
    const month = f({ month: 'short' })
    const weekday = f({ weekday: 'short' })
    const time = f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    return {
      day: (d) => day.format(d),
      dayNum: (d) => dayNum.format(d),
      month: (d) => month.format(d).replace('.', ''),
      weekday: (d) => weekday.format(d).replace('.', ''),
      time: (d) => time.format(d),
      range: (s) => `${time.format(s.startDate)} ${to} ${time.format(s.endDate)}`,
    }
  }, [lang, to])
}

/** The real time, moved on every 20 seconds; or a fixed pretend time in development. */
function useNow() {
  const { search } = useLocation()
  const fixed = useMemo(() => mockNow(search), [search])
  const [now, setNow] = useState(() => fixed ?? new Date())
  useEffect(() => {
    if (fixed) return setNow(fixed)
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 20000)
    return () => clearInterval(id)
  }, [fixed])
  return now
}

export default function Live() {
  const l = useArea('live')
  const { media, contact } = useContent()
  const L = useL()
  const fmt = useSessionFormat()
  const now = useNow()
  useDocumentTitle(l.title)
  const { open, next, upcoming } = liveState(now)
  const typeName = (s) => (s.title ? L(s.title) : l.types[s.type])

  // Calendar entries point to this page, never to the Webex room: the join link stays with members.
  const liveUrl = typeof window === 'undefined' ? '' : window.location.origin + window.location.pathname
  const entry = (s) => ({
    title: `OKYFIT Live: ${typeName(s)}`,
    start: s.startDate,
    minutes: s.minutes,
    location: l.ics.location,
    description: l.ics.description(liveUrl),
  })

  return (
    <>
      <PillarHero
        pillar="training"
        id="live-title"
        kicker={l.kicker}
        title={l.hero.title}
        lead={l.hero.lead}
        image={media.idaelMat}
        focus="50% 18%"
      >
        <Button href="#now" size="lg">
          {open ? l.status.join : l.hero.next}
        </Button>
        <Button href="#how" variant="ghost" size="lg">
          {l.hero.how}
        </Button>
      </PillarHero>

      <Now
        id="now"
        l={l}
        fmt={fmt}
        now={now}
        open={open}
        next={next}
        room={contact.webexRoom}
        typeName={typeName}
        entry={entry}
      />

      {upcoming.length > 0 && (
        <section className="shell pb-14 md:pb-20" aria-labelledby="sessions-title">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-[#0a0a0b]/10 pb-5">
            <Title id="sessions-title" className="t-display text-[clamp(2.4rem,5vw,4.2rem)]">
              {l.list.title}
            </Title>
            <p className="t-label text-[#0a0a0b]/55">{l.list.zone}</p>
          </div>
          <ul>
            {upcoming.map((s) => {
              const isOpen = open?.id === s.id
              return (
                <li
                  key={s.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 border-b border-[#0a0a0b]/10 py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto] md:gap-x-8"
                >
                  <div className="flex items-end gap-2.5" translate="no">
                    <span className="t-display tabular text-[2.8rem] leading-[0.8]">{fmt.dayNum(s.startDate)}</span>
                    <span className="t-label flex flex-col gap-1 pb-[0.15em] leading-none">
                      <span>{fmt.month(s.startDate)}</span>
                      <span className="text-[#0a0a0b]/50">{fmt.weekday(s.startDate)}</span>
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-[1.35rem] leading-tight md:text-[1.6rem]">
                      {isOpen && (
                        <span
                          className="mr-2 inline-block h-2.5 w-2.5 translate-y-[-0.15em] bg-[#baff00] align-middle"
                          aria-hidden="true"
                        />
                      )}
                      {typeName(s)}
                    </p>
                    <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.9rem] text-[#0a0a0b]/60">
                      <span className="tabular">
                        {fmt.range(s)} · {s.minutes} {l.list.minutes}
                      </span>
                      <span>
                        {l.forPlans} {s.plans.map((id) => planById(id)?.name ?? id).join(', ')}
                      </span>
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    {isOpen ? (
                      <JoinButton session={s} room={contact.webexRoom} l={l} size="sm">
                        {l.status.join} <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                      </JoinButton>
                    ) : (
                      <CalendarLink entry={entry(s)} className="text-[#0a0a0b]/70 hover:text-[#0a0a0b]">
                        {l.list.addCal}
                      </CalendarLink>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section id="how" className="bg-sand py-14 md:py-20" aria-labelledby="how-title">
        <div className="shell">
          <Title id="how-title" className="t-display text-[clamp(2.4rem,5vw,4.2rem)]">
            {l.how.title}
          </Title>
          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {l.how.steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={(i % 4) * 0.06} className="border-t border-[#0a0a0b]/15 pt-5">
                <span className="t-display tabular block text-[2.6rem] leading-none">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="t-h3 mt-4 text-[1.45rem]">{step.title}</h3>
                <p className="mt-2 max-w-[34ch] text-[#0a0a0b]/70">{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <Faq title={l.faq.title} items={l.faq.items} />

      <section className="shell py-14 md:py-20" aria-labelledby="live-plans">
        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <h2 id="live-plans" className="t-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[1.02]">
              {l.plans.title}
            </h2>
            <p className="mt-4 max-w-[56ch] text-[#0a0a0b]/70">{l.plans.text}</p>
          </div>
          <div className="md:col-span-4 md:flex md:justify-end">
            <Button to="/training#plans" variant="ink" size="lg">
              {l.plans.cta}
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}

/* The state right now: the open room with the join button, the next session with a countdown, or nothing planned. */
function Now({ id, l, fmt, now, open, next, room, typeName, entry }) {
  const s = l.status
  const session = open ?? next

  return (
    <section id={id} className="shell scroll-mt-20 py-10 md:py-14" aria-labelledby="now-title">
      <div
        className={`grid gap-8 rounded-[2px] bg-sand p-6 sm:p-8 md:grid-cols-12 md:items-center md:p-10 ${open ? 'outline outline-2 outline-[#baff00]' : ''}`}
      >
        {session ? (
          <>
            <div className="min-w-0 md:col-span-7">
              <p className="t-label inline-flex items-center gap-2.5">
                {open ? (
                  <>
                    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                      <span className="absolute inset-0 animate-ping bg-[#baff00]" />
                      <span className="relative h-2.5 w-2.5 bg-[#0a0a0b]" />
                    </span>
                    {s.live}
                  </>
                ) : (
                  s.next
                )}
              </p>
              <h2 id="now-title" className="t-display mt-4 text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1.02]">
                {typeName(session)}
              </h2>
              <p className="mt-3 text-[1.05rem] text-[#0a0a0b]/75">
                <span className="first-letter:uppercase inline-block">{fmt.day(session.startDate)}</span>
                <span className="tabular">, {fmt.range(session)}</span>
              </p>
              {open && <p className="mt-4 max-w-[46ch] text-[#0a0a0b]/80">{s.open}</p>}
            </div>

            <div className="min-w-0 md:col-span-5">
              {open ? (
                <JoinButton session={open} room={room} l={l} size="xl" full className="min-h-20 md:min-h-24">
                  <VideoCamera size={20} weight="fill" aria-hidden="true" /> {s.join}
                </JoinButton>
              ) : (
                <>
                  <Countdown to={session.startDate} now={now} s={s} />
                  <Button
                    size="xl"
                    full
                    disabled
                    aria-disabled="true"
                    className="mt-5 min-h-20 md:min-h-24"
                    magnetic={false}
                  >
                    <VideoCamera size={20} weight="fill" aria-hidden="true" /> {s.join}
                  </Button>
                  <p className="mt-3 text-[0.85rem] text-[#0a0a0b]/60">{s.opensAt(fmt.time(session.opensDate))}</p>
                  <p className="mt-5 flex items-start gap-2.5 rounded-[2px] bg-sand p-3 text-[0.85rem] text-[#0a0a0b]/75">
                    <EnvelopeSimple size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {s.remind}
                  </p>
                  <CalendarLink entry={entry(session)} className="mt-4 text-[#0a0a0b]/70 hover:text-[#0a0a0b]">
                    {s.addCal}
                  </CalendarLink>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="md:col-span-12">
            <h2 id="now-title" className="t-display text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1.02]">
              {s.none}
            </h2>
            <p className="mt-3 max-w-[50ch] text-[#0a0a0b]/70">{s.noneText}</p>
          </div>
        )}
      </div>
    </section>
  )
}

/*
  The way into an open session. Demo: the room link from site.js. With the
  members API: signed out, a sign-in button; a plan without this session, the
  plans that include it; otherwise the room link, asked from the server
  (it only answers members whose plan includes the session).
*/
function useRoom(session, demoRoom) {
  const { status, member } = useMember()
  const allowed = status === 'in' && session.plans.includes(member?.plan)
  const [room, setRoom] = useState({ state: 'loading', url: null })
  useEffect(() => {
    if (MEMBERS_DEMO || !allowed) return
    let live = true
    api('/live/room').then(
      ({ status: code, data }) =>
        live && setRoom(code === 200 && data?.url ? { state: 'ready', url: data.url } : { state: 'failed', url: null }),
    )
    return () => {
      live = false
    }
  }, [allowed, session.id])
  if (MEMBERS_DEMO) return { state: 'ready', url: demoRoom }
  if (status === 'loading') return { state: 'loading' }
  if (status === 'out') return { state: 'signIn' }
  if (!allowed) return { state: 'upgrade' }
  return room
}

function JoinButton({ session, room, l, children, ...size }) {
  const r = useRoom(session, room)
  const s = l.status
  if (r.state === 'ready') {
    return (
      <Button href={r.url} target="_blank" rel="noreferrer" {...size}>
        {children}
      </Button>
    )
  }
  if (r.state === 'signIn') {
    return (
      <Button to="/account" {...size}>
        {s.signIn}
      </Button>
    )
  }
  if (r.state === 'upgrade') {
    const names = session.plans.map((id) => planById(id)?.name ?? id).join(' / ')
    return (
      <Button to="/training#plans" variant="ghost-ink" {...size}>
        {s.upgrade(names)}
      </Button>
    )
  }
  return (
    <div>
      <Button disabled aria-disabled="true" magnetic={false} {...size}>
        {r.state === 'failed' ? children : s.opening}
      </Button>
      {r.state === 'failed' && (
        <p role="alert" className="mt-2 text-[0.85rem] text-[#c0392b]">
          {s.failed}
        </p>
      )}
    </div>
  )
}

/* Days, hours and minutes until the start, as three big numbers. */
function Countdown({ to, now, s }) {
  const c = countdown(to, now)
  const parts = [
    [c.days, s.units.days],
    [c.hours, s.units.hours],
    [c.minutes, s.units.minutes],
  ]
  return (
    <div>
      <p className="t-label text-[#0a0a0b]/60">{s.startsIn}</p>
      <p className="mt-2 flex flex-wrap items-end gap-x-5 gap-y-2" role="timer" aria-live="off">
        {parts.map(([n, unit]) => (
          <span key={unit} className="inline-flex items-end gap-1.5">
            <span className="t-display tabular text-[clamp(2.6rem,5vw,3.6rem)] leading-[0.85]">
              {String(n).padStart(2, '0')}
            </span>
            <span className="t-label pb-1 text-[#0a0a0b]/60">{unit}</span>
          </span>
        ))}
      </p>
    </div>
  )
}
