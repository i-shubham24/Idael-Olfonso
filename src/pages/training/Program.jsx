import { useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { useParams } from 'react-router'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, Play } from '@phosphor-icons/react'
import { plans, programBySlug, programs } from '../../content/catalog/training'
import { useArea, useContent, useL } from '../../lib/i18n'
import { usePlan } from '../../lib/member'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TLink } from '../../lib/transition'
import PillarHero from '../../components/PillarHero'
import Button from '../../components/Button'
import Img from '../../components/Img'
import Title from '../../components/Title'
import Reveal from '../../components/Reveal'
import ProgramMedia from '../../components/training/ProgramMedia'
import Player from '../../components/training/Player'
import { PlanAction, YourPlanBadge, planFor } from '../../components/training/PlanButtons'
import { Price } from '../../components/shop/parts'
import NotFound from '../NotFound'

/*
  One workout style: the film, four fact tiles, what it is next to a photo,
  who it suits, the session as a timeline that fills while you scroll, the
  plans that include it as cards, and the other styles to keep exploring.
*/
export default function Program() {
  const { slug } = useParams()
  const program = programBySlug(slug)
  if (!program) return <NotFound />
  return <ProgramPage key={program.slug} program={program} />
}

function ProgramPage({ program }) {
  const t = useArea('training')
  const L = useL()
  const pg = t.program
  const d = t.details[program.slug]
  useDocumentTitle(program.name)

  const including = plans.filter((plan) => plan.programs.includes(program.slug))
  const others = programs.filter((p) => p.slug !== program.slug)
  // Members: play it here when their plan has it, otherwise the plan that adds it.
  const { t: shell } = useContent()
  const { plan: mine } = usePlan()
  const owned = Boolean(mine?.programs.includes(program.slug))
  const upgrade = mine && !owned ? planFor(program.slug, mine) : null
  const [playing, setPlaying] = useState(false)

  return (
    <>
      <PillarHero
        pillar="training"
        title={program.name}
        lead={L(program.summary)}
        image={program.image}
        video={program.video}
        focus={program.focus}
        tall={false}
      >
        {owned ? (
          <Button size="lg" onClick={() => setPlaying(true)}>
            <Play size={14} weight="fill" aria-hidden="true" /> {shell.member.watch}
          </Button>
        ) : upgrade ? (
          <Button to={`/checkout/plan/${upgrade.id}`} size="lg">
            {shell.member.switchTo(upgrade.name)}
          </Button>
        ) : (
          <Button to="/training#plans" size="lg">
            {pg.start}
          </Button>
        )}
        <Button to="/training#programs" variant="ghost" size="lg">
          {pg.back}
        </Button>
      </PillarHero>

      <Facts program={program} need={d.need} />

      {/* The workout in words, next to a photo, then who it suits. */}
      <section className="shell grid gap-12 pb-20 pt-16 md:pb-28 md:pt-24 lg:grid-cols-12 lg:gap-10" aria-labelledby="about-title">
        <div className="lg:col-span-5">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-sand lg:sticky lg:top-24">
            <Img
              image={program.photo || program.image}
              alt=""
              width={1100}
              sizes="(min-width: 1024px) 40vw, 100vw"
              parallax={6}
              className="h-full w-full object-cover"
              style={{ objectPosition: program.focus }}
            />
            <span className="t-label absolute left-4 top-4 rounded-[2px] bg-[#baff00] px-2.5 py-1.5 text-[#0a0a0b]">
              {program.family}
            </span>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7 lg:pt-6">
          <p className="t-label text-stone">
            <span id="about-title">{pg.about}</span>
          </p>
          <Reveal>
            <p className="mt-8 font-serif text-[clamp(1.7rem,2.8vw,2.6rem)] leading-[1.22]">{d.text}</p>
          </Reveal>
          <h2 className="t-label mt-14 text-stone md:mt-20">{pg.suits}</h2>
          <ol className="mt-4">
            {d.suits.map((s, i) => (
              <li key={s} className="group grid grid-cols-[3.5rem_1fr] items-baseline gap-4 border-t border-ivory/10 py-5 last:border-b md:grid-cols-[5rem_1fr]">
                <span className="t-display tabular text-[2.2rem] leading-none text-ivory/25 transition-colors duration-300 group-hover:text-ivory md:text-[2.8rem]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[1.15rem] leading-snug md:text-[1.3rem]">
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Session program={program} names={d.blocks} />

      {/* The plans that include this programme, as cards; the main plan in volt. */}
      <section className="shell py-20 md:py-28" aria-labelledby="included-title">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Title id="included-title" className="t-display text-[clamp(2.8rem,5.4vw,5rem)]">
            {pg.includedIn}
          </Title>
          <TLink to="/training#plans" className="t-label inline-flex items-center gap-3">
            <span className="border-b border-current pb-1">{pg.plansCta}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </TLink>
        </div>
        <ul className={`mt-10 grid gap-2 md:mt-14 ${including.length > 2 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {including.map((plan) => (
            <li
              key={plan.id}
              className={`flex min-h-[20rem] flex-col justify-between gap-10 rounded-[2px] p-6 transition-transform duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 md:min-h-[26rem] md:p-8 ${
                plan.featured ? 'bg-[#baff00] text-[#0a0a0b]' : 'bg-sand'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <h3 className="t-display text-[clamp(2.6rem,4vw,3.6rem)] leading-none">{plan.name}</h3>
                  {plan.featured && !mine && (
                    <span className="t-label rounded-[2px] bg-[#0a0a0b] px-2.5 py-1.5 text-white">{pg.popular}</span>
                  )}
                  <YourPlanBadge plan={plan} className={plan.featured ? '!bg-[#0a0a0b] !text-[#baff00]' : ''} />
                </div>
                <p className={`mt-5 max-w-[34ch] ${plan.featured ? 'text-[#0a0a0b]/75' : 'text-ivory/70'}`}>{L(plan.tagline)}</p>
              </div>
              <div>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="t-display tabular text-[clamp(2.4rem,3.4vw,3rem)] leading-none">
                    <Price value={plan.price} />
                  </span>
                  <span className={`text-sm ${plan.featured ? 'text-[#0a0a0b]/60' : 'text-stone'}`}>{t.plans.perMonth}</span>
                </p>
                <PlanAction plan={plan} label={pg.choose(plan.name)} variant={plan.featured ? 'ink' : 'gold'} size="lg" className="mt-6" arrow onCurrent={plan.featured ? 'volt' : 'light'} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Others programs={others} />

      <AnimatePresence>{playing && <Player program={program} onClose={() => setPlaying(false)} />}</AnimatePresence>
    </>
  )
}

/* Four facts as tiles, in the same colours as the numbers on Home. */
function Facts({ program, need }) {
  const t = useArea('training')
  const pg = t.program
  const tiles = [
    {
      label: pg.minutes,
      tone: 'bg-sand',
      body: (
        <span className="t-display tabular text-[clamp(4.2rem,7vw,7rem)] leading-[0.85]">
          {program.minutes}
          <span className="t-label ml-2 align-top">{pg.min}</span>
        </span>
      ),
    },
    {
      label: pg.level,
      tone: 'bg-[#baff00] text-[#0a0a0b]',
      body: (
        <span className="block">
          <span className="flex gap-1.5" aria-hidden="true">
            {[1, 2].map((n) => (
              <span key={n} className={`h-2 w-10 rounded-[1px] ${n <= program.level ? 'bg-[#0a0a0b]' : 'bg-[#0a0a0b]/20'}`} />
            ))}
          </span>
          <span className="t-h2 mt-4 block text-[clamp(1.7rem,2.6vw,2.4rem)] leading-tight">{t.programs.level[program.level]}</span>
        </span>
      ),
    },
    {
      label: pg.family,
      tone: 'bg-sand',
      body: <span className="t-h2 block text-[clamp(1.7rem,2.6vw,2.4rem)] leading-tight">{program.family}</span>,
    },
    {
      label: pg.need,
      tone: 'on-dark bg-[#0a0a0b] text-white',
      body: <span className="block max-w-[22ch] text-[1.1rem] leading-snug md:text-[1.25rem]">{need}</span>,
    },
  ]
  return (
    <section className="shell pt-10 md:pt-12" aria-label={program.name}>
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {tiles.map((f) => (
          <div key={f.label} className={`flex min-h-[11rem] flex-col justify-between gap-6 rounded-[2px] p-5 md:min-h-[15rem] md:p-7 ${f.tone}`}>
            <dt className="t-label opacity-60">{f.label}</dt>
            <dd>{f.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const clock = (m) => `${String(m).padStart(2, '0')}:00`

/*
  The session drawn to scale on black: one bar, each block as wide as its
  minutes. While the section scrolls past, the bar fills like a playhead
  and the matching block in the list below lights up.
*/
function Session({ program, names }) {
  const pg = useArea('training').program
  const ref = useRef(null)
  const longest = Math.max(...program.blocks)
  const main = program.blocks.indexOf(longest)
  const total = program.blocks.reduce((a, b) => a + b, 0)
  const starts = program.blocks.map((_, i) => program.blocks.slice(0, i).reduce((a, b) => a + b, 0))
  const [active, setActive] = useState(-1)

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const fills = [...root.querySelectorAll('.tl-fill')]
    const paint = (p) => {
      const at = p * total
      let now = -1
      program.blocks.forEach((m, i) => {
        const local = Math.min(1, Math.max(0, (at - starts[i]) / m))
        fills[i].style.transform = `scaleX(${local})`
        if (local > 0) now = i
      })
      setActive(now)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paint(1)
      return
    }
    paint(0)
    const st = ScrollTrigger.create({
      trigger: root.querySelector('.tl-track'),
      start: 'top 75%',
      endTrigger: root.querySelector('.tl-list'),
      end: 'bottom 70%',
      scrub: true,
      onUpdate: (self) => paint(self.progress),
    })
    return () => st.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program.slug])

  return (
    <section ref={ref} className="on-dark bg-[#0a0a0b] py-20 text-white md:py-28" aria-labelledby="session-title">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="t-label mb-6 text-white/50">
              {pg.timeline}
            </p>
            <Title id="session-title" className="t-display text-[clamp(2.8rem,6vw,5.5rem)]">
              {pg.sessionTitle(program.minutes)}
            </Title>
          </div>
          <p className="text-white/65 lg:col-span-4 lg:col-start-9">{pg.sessionLead}</p>
        </div>

        <div className="tl-track mt-14 flex gap-1.5 md:mt-20" aria-hidden="true">
          {program.blocks.map((m, i) => (
            <span key={i} className="relative h-14 min-w-0 overflow-hidden rounded-[2px] bg-white/10 md:h-24" style={{ flexGrow: m, flexBasis: 0 }}>
              <span
                className={`tl-fill absolute inset-0 origin-left ${i === main ? 'bg-[#baff00]' : 'bg-white'}`}
                style={{ transform: 'scaleX(0)' }}
              />
            </span>
          ))}
        </div>
        <p className="t-label mt-3 flex justify-between text-white/40" aria-hidden="true">
          <span>00:00</span>
          <span>{clock(total)}</span>
        </p>

        <ol className="tl-list mt-10 md:mt-14">
          {program.blocks.map((m, i) => (
            <li
              key={i}
              className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 border-t border-white/12 py-5 transition-opacity duration-500 last:border-b md:grid-cols-[10rem_1fr_auto] md:py-7 ${
                active === -1 || i <= active ? 'opacity-100' : 'opacity-35'
              }`}
            >
              <span className="t-label tabular col-span-2 text-white/50 md:col-span-1">
                {clock(starts[i])} {pg.to} {clock(starts[i] + m)}
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[clamp(1.4rem,2.4vw,2.2rem)] leading-tight">
                {names[i]}
                {i === main && (
                  <span className="t-label shrink-0 whitespace-nowrap rounded-[2px] bg-[#baff00] px-2 py-1 text-[#0a0a0b]">{pg.main}</span>
                )}
              </span>
              <span className="t-display tabular text-[clamp(2rem,3.4vw,3rem)] leading-none">
                {m}
                <span className="t-label ml-1.5 align-top text-white/50">{pg.min}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Others({ programs: list }) {
  const pg = useArea('training').program
  return (
    <section className="pb-16 md:pb-24" aria-labelledby="others-title">
      <div className="shell flex items-end justify-between gap-6">
        <Title id="others-title" className="t-display text-[clamp(2.6rem,5vw,4.2rem)]">
          {pg.others}
        </Title>
        <TLink to="/training#programs" className="t-label hidden items-center gap-3 sm:inline-flex">
          <span className="border-b border-current pb-1">{pg.back}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </TLink>
      </div>
      <ul className="rail mt-12 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 md:scroll-px-8 md:px-8 xl:mx-auto xl:max-w-[1440px] xl:px-12">
        {list.map((p, i) => (
          <li key={p.slug} className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-[calc((100%-3rem)/4)]">
            <TLink to={`/training/${p.slug}`} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-sand">
                {p.video ? (
                  <ProgramMedia program={p} className="transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]" />
                ) : (
                  <Img
                    image={p.image}
                    alt=""
                    width={900}
                    sizes="(min-width: 1024px) 25vw, 60vw"
                    className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                    style={{ objectPosition: p.focus }}
                  />
                )}
                <span className="t-label absolute left-3 top-3 rounded-[2px] bg-white/90 px-2 py-1 text-[#0a0a0b]">
                  {p.minutes} {pg.min}
                </span>
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-ivory/10 pt-4">
                <h3 className="t-h3 text-[1.7rem] transition-colors group-hover:text-ivory/70">{p.name}</h3>
                <span className="t-label tabular text-stone">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <p className="t-label mt-1 text-stone">{p.family}</p>
            </TLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
