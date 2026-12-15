import { ArrowRight } from '@phosphor-icons/react'
import { programs, trialDays } from '../../content/catalog/training'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TLink } from '../../lib/transition'
import PillarHero from '../../components/PillarHero'
import Button from '../../components/Button'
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

  return (
    <>
      <PillarHero pillar="training" title={t.hero.title} lead={t.hero.lead} image={media.classStretch} focus="50% 45%">
        <Button to="/training#plans" size="lg">
          {t.hero.cta}
        </Button>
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
      <div className="mb-14 grid gap-6 md:mb-20 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-6">
          <Title id="plans-title" className="t-display text-[clamp(3.2rem,7vw,6.5rem)]">
            {p.title}
          </Title>
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <p className="t-lead text-ivory/75">{p.lead}</p>
        </div>
      </div>
      <Reveal>
        <PlanTable />
      </Reveal>
      <p className="mt-8 text-sm text-stone lg:pl-[28%]">{p.trial(trialDays)}</p>
    </section>
  )
}

/*
  The five styles as an editorial index: a huge pale numeral, then the
  film or photo and the words, the sides swapping row by row and the
  text set lower than the picture, like a magazine spread.
*/
function Programs() {
  const t = useArea('training')
  const L = useL()
  const pr = t.programs
  return (
    <section id="programs" className="scroll-mt-24 bg-sand py-16 md:py-24" aria-labelledby="programs-title">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Title id="programs-title" className="t-display text-[clamp(3.2rem,7vw,6.5rem)]">
              {pr.title}
            </Title>
          </div>
          <p className="t-lead text-ivory/75 lg:col-span-4 lg:col-start-9">{pr.lead}</p>
        </div>

        <ol className="mt-20 grid gap-24 md:mt-16 md:gap-32">
          {programs.map((program, i) => {
            const flip = i % 2 === 1
            return (
              <li key={program.slug}>
                <TLink to={`/training/${program.slug}`} className="group grid gap-8 lg:grid-cols-12 lg:gap-10">
                  <Reveal className={`relative lg:col-span-7 ${flip ? 'lg:order-2 lg:col-start-6' : ''}`}>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-sand-2">
                      <ProgramMedia
                        program={program}
                        sizes="(min-width: 1024px) 58vw, 100vw"
                        className="transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                      />
                    </div>
                  </Reveal>
                  <div className={`flex flex-col lg:col-span-4 lg:pt-24 ${flip ? 'lg:order-1 lg:col-start-1' : 'lg:col-start-9'}`}>
                    <span className="t-display tabular text-[clamp(5rem,9vw,8.5rem)] leading-[0.8] text-ivory/12" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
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
                  </div>
                </TLink>
              </li>
            )
          })}
        </ol>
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
              <Img image={media.idaelKettlebell} alt="" width={1280} sizes="(min-width: 1024px) 34vw, 90vw" className="h-full w-full object-cover object-[50%_40%]" />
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
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
