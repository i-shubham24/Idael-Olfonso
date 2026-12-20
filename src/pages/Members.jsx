import { useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { ArrowRight, ArrowUpRight, CalendarBlank, Lock, Play, VideoCamera } from '@phosphor-icons/react'
import { timeZone } from '../content/site'
import { plans, programs } from '../content/catalog/training'
import { MEMBERS_DEMO, access, setDemoMember, signOutDemo, useMember } from '../lib/member'
import { liveState } from '../lib/live'
import { intlLocale, useArea, useContent, useL } from '../lib/i18n'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { chf } from '../lib/pricing'
import PillarHero from '../components/PillarHero'
import Button from '../components/Button'
import Img from '../components/Img'
import Title from '../components/Title'
import Player from '../components/training/Player'

/*
  /members: the members area. PLACEHOLDER: demo until Task C (see lib/member.js).
  1. Full screen hero: the plan and how many workouts are open.
  2. Demo strip: switch plans to preview what each one unlocks.
  3. My workouts: every workout as a card. The plan's workouts play, the
     others are locked and offer the plan that includes them.
  4. The plan, live with Idael and personal coaching, each open or locked.

  Signed out, the same page shows everything locked, with the way to log in.
  Locks here are only the face: the real check is on the server, which only
  hands out video links for workouts in the member's plan.
*/
export default function Members() {
  const w = useArea('members')
  const { media } = useContent()
  const { status, member } = useMember()
  const [playing, setPlaying] = useState(null)
  useDocumentTitle(w.title)

  const signedIn = status === 'in'
  const a = access(signedIn ? member.plan : null)
  const open = programs.filter((p) => a.programs.has(p.slug))
  // The member's own workouts first, then the locked ones.
  const ordered = [...open, ...programs.filter((p) => !a.programs.has(p.slug))]

  const lead = !signedIn ? w.out.lead : a.plan ? w.hero.lead(a.plan.name, open.length, programs.length) : w.hero.noPlan

  return (
    <>
      <PillarHero pillar="training" id="members-title" kicker={w.kicker} title={signedIn ? w.hero.title : w.out.title} lead={lead} image={media.idaelYellow} focus="50% 6%">
        {signedIn ? (
          <>
            <Button href="#workouts" size="lg">
              {w.hero.workouts}
            </Button>
            <Button to="/live" variant="ghost" size="lg">
              {w.hero.live}
            </Button>
          </>
        ) : (
          <>
            <Button to="/account" size="lg">
              {w.out.login}
            </Button>
            <Button to="/training#plans" variant="ghost" size="lg">
              {w.out.plans}
            </Button>
          </>
        )}
      </PillarHero>

      {MEMBERS_DEMO && <DemoStrip w={w} current={signedIn ? member.plan : undefined} signedIn={signedIn} />}

      <section id="workouts" className="shell scroll-mt-20 py-12 md:py-16" aria-labelledby="workouts-title">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-[#0a0a0b]/10 pb-5">
          <Title id="workouts-title" className="t-display text-[clamp(2.4rem,5vw,4.2rem)]">
            {w.workouts.title}
          </Title>
          <p className="t-label text-[#0a0a0b]/55">{w.workouts.count(open.length, programs.length)}</p>
        </div>
        <ul className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {ordered.map((p) => (
            <WorkoutCard key={p.slug} program={p} unlocked={a.programs.has(p.slug)} current={a.plan} w={w} onPlay={() => setPlaying(p)} />
          ))}
        </ul>
      </section>

      <section id="plan" className="shell scroll-mt-24 pb-14 md:pb-20" aria-label={w.plan.label}>
        <div className="grid gap-5 md:grid-cols-3">
          <PlanCard w={w} plan={a.plan} signedIn={signedIn} />
          <LiveCard w={w} unlocked={a.live} current={a.plan} />
          <CoachingCard w={w} unlocked={a.coaching > 0} />
        </div>
      </section>

      <AnimatePresence>{playing && <Player key={playing.slug} program={playing} onClose={() => setPlaying(null)} />}</AnimatePresence>
    </>
  )
}

/* Demo only: pick the plan to preview, or sign out. */
function DemoStrip({ w, current, signedIn }) {
  const options = [...plans.map((p) => ({ id: p.id, label: p.name })), { id: null, label: w.demo.none }]
  return (
    <div className="border-b border-[#0a0a0b]/10 bg-sand">
      <div className="shell flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
        <p className="flex min-w-0 flex-1 basis-[16rem] items-baseline gap-3 text-[0.85rem] text-[#0a0a0b]/70">
          <span className="t-label shrink-0 bg-[#baff00] px-2 py-1 text-[#0a0a0b]">{w.demo.label}</span>
          <span>{w.demo.text}</span>
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={w.demo.label}>
          {options.map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={signedIn && current === o.id}
              onClick={() => setDemoMember(o.id)}
              className="t-label h-9 rounded-[2px] px-3 text-[#0a0a0b] transition-colors hover:bg-[#0a0a0b]/10 aria-pressed:bg-[#0a0a0b] aria-pressed:text-white"
            >
              {o.label}
            </button>
          ))}
          {signedIn && (
            <button type="button" onClick={signOutDemo} className="t-label h-9 rounded-[2px] px-3 text-[#0a0a0b]/60 underline underline-offset-4 hover:text-[#0a0a0b]">
              {w.demo.out}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* One workout: its photo, name and length. Open: a play button. Locked: greyed, with the plan that includes it. */
function WorkoutCard({ program, unlocked, current, w, onPlay }) {
  const L = useL()
  const including = plans.filter((p) => p.programs.includes(program.slug))
  // The next plan up that includes it (plans are ordered from small to large).
  const rank = (p) => plans.findIndex((x) => x.id === p.id)
  const target = including.find((p) => !current || rank(p) > rank(current)) ?? including[0]

  return (
    <li className="min-w-0">
      <div className="group relative aspect-[4/3] overflow-hidden rounded-[2px] bg-[#0a0a0b]">
        <Img
          image={program.image}
          alt=""
          width={1280}
          sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 92vw"
          className={`h-full w-full object-cover transition-[transform,opacity] duration-700 ${unlocked ? 'group-hover:scale-[1.03]' : 'opacity-40'}`}
          style={{ objectPosition: program.focus }}
        />
        {unlocked ? (
          <button
            type="button"
            onClick={onPlay}
            className="absolute inset-0 grid place-items-center bg-[linear-gradient(to_top,rgb(10_10_11/0.55),transparent_60%)]"
            aria-label={`${w.workouts.play}: ${program.name}`}
          >
            <span className="grid h-10 w-10 place-items-center rounded-[2px] bg-[#baff00] text-[#0a0a0b] transition-transform duration-500 group-hover:scale-110 md:h-12 md:w-12">
              <Play size={15} weight="fill" aria-hidden="true" className="md:h-[17px] md:w-[17px]" />
            </span>
          </button>
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <span className="t-label inline-flex items-center gap-2 rounded-[2px] bg-white px-3 py-2 text-[#0a0a0b]">
              <Lock size={14} weight="bold" aria-hidden="true" /> {w.workouts.locked}
            </span>
          </div>
        )}
        <span className="t-label tabular absolute left-3 top-3 rounded-[2px] bg-[#0a0a0b]/70 px-2 py-1 text-white">
          {program.minutes} {w.workouts.min}
        </span>
      </div>
      <h3 className={`mt-4 font-serif text-[1.55rem] leading-tight ${unlocked ? '' : 'text-[#0a0a0b]/55'}`}>{program.name}</h3>
      <p className="mt-1 text-[0.9rem] text-[#0a0a0b]/60">{L(program.summary)}</p>
      {!unlocked && target && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-[0.85rem] text-[#0a0a0b]/55">{w.workouts.includedIn(including.map((p) => p.name).join(', '))}</span>
          <Button to={`/checkout/plan/${target.id}`} variant="ghost-ink" size="sm">
            {w.workouts.upgrade(target.name)} <ArrowRight size={13} aria-hidden="true" />
          </Button>
        </div>
      )}
    </li>
  )
}

const card = 'flex min-w-0 flex-col rounded-[2px] bg-sand p-6 md:p-7'

function PlanCard({ w, plan, signedIn }) {
  const { lang } = useContent()
  const L = useL()
  return (
    <div className={card}>
      <p className="t-label text-[#0a0a0b]/55">{w.plan.label}</p>
      {plan ? (
        <>
          <p className="t-display mt-3 text-[2.6rem] leading-none">{plan.name}</p>
          <p className="tabular mt-2 text-[#0a0a0b]/70">
            {chf(plan.price, lang)} {w.plan.perMonth}
          </p>
          <p className="mt-3 text-[0.9rem] text-[#0a0a0b]/60">{L(plan.tagline)}</p>
          <div className="mt-auto pt-6">
            <Button variant="ghost-ink" size="md" full disabled={MEMBERS_DEMO}>
              {w.plan.manage}
            </Button>
            {MEMBERS_DEMO && <p className="mt-2 text-[0.78rem] text-[#0a0a0b]/50">{w.plan.demoManage}</p>}
          </div>
        </>
      ) : (
        <>
          <p className="t-display mt-3 text-[2.2rem] leading-none text-[#0a0a0b]/55">{w.plan.none}</p>
          <div className="mt-auto pt-6">
            <Button to={signedIn ? '/training#plans' : '/account'} size="md" full>
              {signedIn ? w.plan.choose : w.out.login}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function LiveCard({ w, unlocked, current }) {
  const { lang } = useContent()
  const { open, next } = liveState(new Date())
  const session = open ?? next
  const when =
    session &&
    new Intl.DateTimeFormat(intlLocale(lang), { timeZone, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(session.startDate)
  const elevate = plans.find((p) => p.live && (!current || plans.indexOf(p) > plans.indexOf(current)))
  return (
    <div className={card}>
      <p className="t-label inline-flex items-center gap-2 text-[#0a0a0b]/55">
        <VideoCamera size={15} aria-hidden="true" /> {w.live.title}
      </p>
      {unlocked ? (
        <>
          <p className="t-label mt-4 text-[#0a0a0b]/55">{w.live.next}</p>
          <p className="mt-1 font-serif text-[1.45rem] leading-snug first-letter:uppercase">{when ?? w.live.none}</p>
          <div className="mt-auto pt-6">
            <Button to="/live" size="md" full>
              {w.live.open} <ArrowUpRight size={13} aria-hidden="true" />
            </Button>
          </div>
        </>
      ) : (
        <Locked text={w.live.locked} to={elevate && `/checkout/plan/${elevate.id}`} label={elevate && w.workouts.upgrade(elevate.name)} />
      )}
    </div>
  )
}

function CoachingCard({ w, unlocked }) {
  const peak = plans.find((p) => p.coaching > 0)
  return (
    <div className={card}>
      <p className="t-label inline-flex items-center gap-2 text-[#0a0a0b]/55">
        <CalendarBlank size={15} aria-hidden="true" /> {w.coaching.title}
      </p>
      {unlocked ? (
        <>
          <p className="mt-4 font-serif text-[1.45rem] leading-snug">{w.coaching.text}</p>
          <div className="mt-auto pt-6">
            <Button to="/contact#book" size="md" full>
              {w.coaching.book}
            </Button>
          </div>
        </>
      ) : (
        <Locked text={w.coaching.locked} to={peak && `/checkout/plan/${peak.id}`} label={peak && w.workouts.upgrade(peak.name)} />
      )}
    </div>
  )
}

function Locked({ text, to, label }) {
  return (
    <>
      <p className="mt-4 inline-flex items-start gap-2 text-[#0a0a0b]/60">
        <Lock size={16} weight="bold" className="mt-[0.2em] shrink-0" aria-hidden="true" /> {text}
      </p>
      {to && (
        <div className="mt-auto pt-6">
          <Button to={to} variant="ghost-ink" size="md" full>
            {label}
          </Button>
        </div>
      )}
    </>
  )
}
