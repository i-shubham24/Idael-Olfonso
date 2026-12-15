import { useParams } from 'react-router'
import { ArrowRight } from '@phosphor-icons/react'
import { plans, programBySlug, programs } from '../../content/catalog/training'
import { useArea, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TLink } from '../../lib/transition'
import PillarHero from '../../components/PillarHero'
import Button from '../../components/Button'
import Img from '../../components/Img'
import Title from '../../components/Title'
import Reveal from '../../components/Reveal'
import ProgramMedia from '../../components/training/ProgramMedia'
import { Price } from '../../components/shop/parts'
import NotFound from '../NotFound'

/*
  One workout style: the film, three big facts, what it is and who it suits,
  the session drawn to scale as a time bar, the plans that include it, and
  the other styles to keep exploring.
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
        <Button to="/training#plans" size="lg">
          {pg.start}
        </Button>
        <Button to="/training#programs" variant="ghost" size="lg">
          {pg.back}
        </Button>
      </PillarHero>

      {/* Three facts, set large. */}
      <section className="shell pt-20 md:pt-28" aria-label={program.name}>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-ivory/10 pb-14 md:grid-cols-3">
          <div>
            <dt className="t-label text-stone">{pg.minutes}</dt>
            <dd className="t-display tabular mt-3 text-[clamp(4rem,8vw,7rem)] leading-none">{program.minutes}</dd>
          </div>
          <div>
            <dt className="t-label text-stone">{pg.level}</dt>
            <dd className="t-h2 mt-4 text-[clamp(1.8rem,3vw,2.6rem)]">{t.programs.level[program.level]}</dd>
          </div>
          <div className="col-span-2 md:col-span-1">
            <dt className="t-label text-stone">{pg.family}</dt>
            <dd className="t-h2 mt-4 text-[clamp(1.8rem,3vw,2.6rem)]">{program.family}</dd>
          </div>
        </dl>
      </section>

      {/* What it is, who it suits, what you need. */}
      <section className="shell grid gap-14 py-20 md:py-28 lg:grid-cols-12 lg:gap-10">
        <Reveal className="lg:col-span-7">
          <p className="font-serif text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.25]">{d.text}</p>
        </Reveal>
        <div className="grid content-start gap-10 lg:col-span-4 lg:col-start-9">
          <div>
            <h2 className="t-label text-stone">{pg.suits}</h2>
            <ul className="mt-5 grid gap-3">
              {d.suits.map((s) => (
                <li key={s} className="flex gap-4 border-t border-ivory/10 pt-3 text-[1.05rem]">
                  <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-[1px] bg-gold" aria-hidden="true" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="t-label text-stone">{pg.need}</h2>
            <p className="mt-4 text-ivory/80">{d.need}</p>
          </div>
        </div>
      </section>

      <Session program={program} names={d.blocks} />

      {/* The plans that include this program. */}
      <section className="shell py-16 md:py-24" aria-labelledby="included-title">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Title id="included-title" className="t-display text-[clamp(2.8rem,5vw,4.5rem)]">
              {pg.includedIn}
            </Title>
            <TLink to="/training#plans" className="t-label mt-8 inline-flex items-center gap-3">
              <span className="border-b border-current pb-1">{pg.plansCta}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </TLink>
          </div>
          <ul className="lg:col-span-7 lg:col-start-6">
            {including.map((plan) => (
              <li key={plan.id} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-4 border-t border-ivory/10 py-7 last:border-b sm:grid-cols-[10rem_1fr_auto]">
                <p className="t-h2 text-[2.2rem]">{plan.name}</p>
                <p className="col-span-2 row-start-2 text-ivory/70 sm:col-span-1 sm:row-start-auto">
                  {L(plan.tagline)}
                  <span className="mt-1 block text-sm text-stone">
                    <Price value={plan.price} /> {t.plans.perMonth}
                  </span>
                </p>
                <Button to={`/checkout/plan/${plan.id}`} variant={plan.featured ? 'gold' : 'ghost'} aria-label={`${pg.start}: ${plan.name}`}>
                  {pg.start}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Others programs={others} />
    </>
  )
}

/*
  The session drawn to scale: one bar, each block as wide as its minutes,
  the longest block (the main work) in volt.
*/
function Session({ program, names }) {
  const pg = useArea('training').program
  const longest = Math.max(...program.blocks)
  const main = program.blocks.indexOf(longest)
  return (
    <section className="bg-sand py-16 md:py-24" aria-labelledby="session-title">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Title id="session-title" className="t-display text-[clamp(2.8rem,6vw,5.5rem)]">
              {pg.sessionTitle(program.minutes)}
            </Title>
          </div>
          <p className="text-ivory/70 lg:col-span-4 lg:col-start-9">{pg.sessionLead}</p>
        </div>

        <Reveal>
          <ol className="mt-16 flex flex-col gap-6 md:mt-14 md:flex-row md:gap-1.5">
            {program.blocks.map((minutes, i) => (
              <li key={i} className="md:min-w-0 md:basis-0 md:[flex-grow:var(--g)]" style={{ '--g': minutes }}>
                <span
                  className={`block h-3 rounded-[2px] md:h-24 ${i === main ? 'bg-gold' : 'bg-ivory/80'}`}
                  aria-hidden="true"
                />
                <p className="mt-4 flex items-baseline gap-3 md:block">
                  <span className="t-display tabular text-[2.6rem] leading-none">
                    {minutes}
                    <span className="t-label ml-1.5 align-top text-stone">{pg.min}</span>
                  </span>
                  <span className="mt-2 block text-[0.95rem] text-ivory/75">{names[i]}</span>
                </p>
              </li>
            ))}
          </ol>
        </Reveal>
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
        {list.map((p) => (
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
              </div>
              <p className="t-label mt-4 text-stone">
                {p.family} · {p.minutes} min
              </p>
              <h3 className="t-h3 mt-2 text-[1.7rem]">{p.name}</h3>
            </TLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
