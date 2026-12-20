import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from '@phosphor-icons/react'
import { programs, trialDays } from '../../content/catalog/training'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TLink } from '../../lib/transition'
import PillarHero from '../../components/PillarHero'
import Button from '../../components/Button'
import { TrialButton, TrialNote } from '../../components/training/PlanButtons'
import { usePlan } from '../../lib/member'
import Img from '../../components/Img'
import Title from '../../components/Title'
import Reveal from '../../components/Reveal'
import PlanTable from '../../components/training/PlanTable'
import ProgramMedia from '../../components/training/ProgramMedia'
import Faq from '../../components/training/Faq'

/*
  OKYFIT TRAINING: the plans first (that is what people come to choose),
  then the five workout styles, how the system works, and questions.
*/
export default function Training() {
  const t = useArea('training')
  const { media } = useContent()
  useDocumentTitle(t.title)
  const { plan } = usePlan()

  return (
    <>
      <PillarHero pillar="training" title={t.hero.title} lead={plan ? t.hero.leadMember(plan.name) : t.hero.lead} image={media.classStretch} focus="50% 20%">
        <TrialButton label={t.hero.cta} />
        <Button to="/training#programs" variant="ghost" size="lg">
          {t.hero.programs}
        </Button>
      </PillarHero>

      <Plans />
      <Programs />
      <How />
      <Faq title={t.faq.title} items={t.faq.items} />
    </>
  )
}

function Plans() {
  const p = useArea('training').plans
  return (
    <section id="plans" className="shell scroll-mt-24 py-16 md:py-24" aria-labelledby="plans-title">
      {/* Phones and tablets: title above the plan cards. From lg it sits in the table's empty first column. */}
      <div className="mb-10 md:mb-14 lg:hidden">
        <Title className="t-display text-[clamp(3rem,8vw,5rem)]">{p.title}</Title>
        <p className="t-lead mt-5 max-w-[32ch] text-ivory/75">{p.lead}</p>
        <TrialNote>
          <p className="mt-3 text-sm text-stone">{p.trial(trialDays)}</p>
        </TrialNote>
      </div>
      <Reveal>
        <PlanTable
          intro={
            <>
              <Title id="plans-title" className="t-display text-[clamp(3rem,4.4vw,4.6rem)]">
                {p.title}
              </Title>
              <p className="t-lead mt-6 max-w-[22ch] text-ivory/75">{p.lead}</p>
              <TrialNote>
                <p className="mt-4 max-w-[30ch] text-sm text-stone">{p.trial(trialDays)}</p>
              </TrialNote>
            </>
          }
        />
      </Reveal>
    </section>
  )
}

/*
  The five styles as an editorial index: a huge pale numeral, then the
  film or photo and the words, the sides swapping row by row and the
  text set lower than the picture, like a magazine spread.
*/
/*
  The five workouts as a scroll scene. On a desktop the picture frame holds
  still on the left while the five workouts pass on the right; the one in
  the middle of the screen is lit, and the frame changes to its picture with
  a running count. Phones show each workout with its own picture.
*/
function Programs() {
  const t = useArea('training')
  const L = useL()
  const pr = t.programs
  const root = useRef(null)
  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.wk-block').forEach((el, i) => {
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setActive(i) })
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} id="programs" className="scroll-mt-24 bg-sand py-16 md:py-24" aria-labelledby="programs-title">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Title id="programs-title" className="t-display text-[clamp(3.2rem,7vw,6.5rem)]">
              {pr.title}
            </Title>
          </div>
          <p className="t-lead text-ivory/75 lg:col-span-4 lg:col-start-9">{pr.lead}</p>
        </div>

        <div className="mt-12 grid gap-16 md:mt-16 lg:grid-cols-12 lg:gap-12">
          {/* The frame that holds still (desktop). */}
          <div className="hidden lg:col-span-6 lg:block">
            <div className="sticky top-[max(6rem,calc(50svh-18rem))]">
              <TLink to={`/training/${programs[active].slug}`} className="group relative block aspect-[4/5] max-h-[min(36rem,calc(100svh-8rem))] w-full overflow-hidden rounded-[2px] bg-sand-2" tabIndex={-1} aria-hidden="true">
                {programs.map((program, i) => (
                  <div
                    key={program.slug}
                    className={`absolute inset-0 transition-[opacity,transform] duration-[1200ms] ease-[var(--ease-out-expo)] ${active === i ? 'scale-100 opacity-100' : 'scale-[1.06] opacity-0'}`}
                  >
                    <ProgramMedia program={program} sizes="45vw" />
                  </div>
                ))}
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 bg-[linear-gradient(to_top,rgb(10_10_11/0.7),transparent)] p-5 pt-16 text-white">
                  <span className="t-label tabular">
                    {String(active + 1).padStart(2, '0')} / {String(programs.length).padStart(2, '0')}
                  </span>
                  <span className="relative h-[3px] flex-1 overflow-hidden rounded-[2px] bg-white/25">
                    <span className="absolute inset-y-0 left-0 bg-[#baff00] transition-[width] duration-700 ease-[var(--ease-out-expo)]" style={{ width: `${((active + 1) / programs.length) * 100}%` }} />
                  </span>
                </div>
              </TLink>
            </div>
          </div>

          {/* The five workouts, one per screen height on a desktop. */}
          <ol className="grid gap-16 lg:col-span-5 lg:col-start-8 lg:gap-0">
            {programs.map((program, i) => (
              <li
                key={program.slug}
                className={`wk-block flex flex-col justify-center transition-opacity duration-700 lg:min-h-[64svh] ${active === i ? 'lg:opacity-100' : 'lg:opacity-25'}`}
              >
                <TLink to={`/training/${program.slug}`} className="group block">
                  <div className="relative mb-7 aspect-[4/3] overflow-hidden rounded-[2px] bg-sand-2 lg:hidden">
                    <ProgramMedia program={program} sizes="100vw" />
                  </div>
                  <span className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 transition-colors duration-500 ${active === i ? 'bg-[#baff00]' : 'bg-ivory/20'}`} aria-hidden="true" />
                    <span className="t-display tabular text-[clamp(3.6rem,6vw,5.5rem)] leading-[0.8]">{String(i + 1).padStart(2, '0')}</span>
                  </span>
                  <p className="t-label mt-6 text-stone">
                    {program.family} · {program.minutes} min · {pr.level[program.level]}
                  </p>
                  <h3 className="t-h2 mt-3 text-[clamp(2.4rem,4vw,3.6rem)]">{program.name}</h3>
                  <p className="mt-4 max-w-[38ch] text-ivory/75">{L(program.summary)}</p>
                  <span className="t-label mt-7 inline-flex items-center gap-3">
                    <span className="border-b border-current pb-1">{pr.more}</span>
                    <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1.5" aria-hidden="true" />
                  </span>
                </TLink>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

/* How it works: a dark band, the founder's photo and note on one side, six numbered steps on the other. */
function How() {
  const h = useArea('training').how
  const { media } = useContent()
  return (
    <section className="on-dark bg-[#0a0a0b] py-16 text-white md:py-24" aria-labelledby="how-title">
      <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <Title id="how-title" className="t-display text-[clamp(3.2rem,6.5vw,6rem)]">
            {h.title}
          </Title>
          <Reveal className="mt-12">
            <div className="relative aspect-[4/5] max-w-[440px] overflow-hidden rounded-[2px]">
              <Img image={media.idaelGymPortrait} alt="" width={1280} sizes="(min-width: 1024px) 34vw, 90vw" className="h-full w-full object-cover object-[50%_0%]" />
            </div>
            <figure className="mt-7 max-w-[440px]">
              <blockquote className="font-serif text-[1.35rem] leading-snug text-white/90">{h.founder}</blockquote>
              <figcaption className="t-label mt-4 text-white/55">
                {h.founderName} · {h.founderRole}
              </figcaption>
            </figure>
          </Reveal>
        </div>
        <ol className="grid content-start gap-x-10 gap-y-12 sm:grid-cols-2 lg:col-span-6 lg:col-start-7 lg:pt-40">
          {h.steps.map((step, i) => (
            <Reveal as="li" key={step.title} delay={(i % 2) * 0.08} className="border-t border-white/15 pt-6">
              <span className="t-display tabular block text-[3.2rem] leading-none text-[#baff00]">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="t-h3 mt-5 text-[1.7rem]">{step.title}</h3>
              <p className="mt-2 max-w-[32ch] text-white/70">{step.text}</p>
              {step.to && (
                <TLink to={step.to} className="t-label mt-4 inline-flex items-center gap-2 text-[#baff00] hover:text-white">
                  {h.liveLink} <ArrowRight size={13} aria-hidden="true" />
                </TLink>
              )}
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
