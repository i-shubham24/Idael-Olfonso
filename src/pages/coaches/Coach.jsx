import { useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, InstagramLogo } from '@phosphor-icons/react'
import { coachBySlug } from '../../content/catalog/community'
import { programBySlug } from '../../content/catalog/training'
import { useArea, useContent, useL } from '../../lib/i18n'
import { TLink } from '../../lib/transition'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import Button from '../../components/Button'
import { TrialButton } from '../../components/training/PlanButtons'
import Img from '../../components/Img'
import Reveal from '../../components/Reveal'
import Title from '../../components/Title'
import NotFound from '../NotFound'

// What each coach leads, as program pages. Only Idael for now.
const COACHES_PROGRAMS = {
  'idael-alfonso': ['latin-dance', 'hiit-full-body'],
}

/*
  A coach, laid out like a magazine profile:
  1. The name set very large with the portrait tucked under it, facts in a ruled row.
  2. The bio as one large paragraph, training and experience as ruled lines.
  3. Photos set off the grid.
  4. What they coach, as two large program tiles.
  5. A quiet close with the call, the trial and Instagram.
*/
export default function Coach() {
  const { slug } = useParams()
  const coach = coachBySlug(slug)
  if (!coach) return <NotFound />
  return <Profile coach={coach} />
}

function Profile({ coach }) {
  const c = useArea('coaches')
  const p = c.profile
  const { contact, t } = useContent()
  const L = useL()
  useDocumentTitle(coach.name)
  const [first, ...rest] = coach.name.split(' ')
  const programs = (COACHES_PROGRAMS[coach.slug] ?? []).map(programBySlug).filter(Boolean)
  const isFounder = coach.slug === 'idael-alfonso'

  return (
    <>
      {/* 1. Name and portrait */}
      <section className="shell relative min-h-[max(100svh,560px)] pb-16 pt-24 md:pb-24 md:pt-28" aria-labelledby="coach-title">
        <TLink to="/coaches" className="t-label inline-flex items-center gap-2 text-stone transition-colors hover:text-ivory">
          <ArrowLeft size={13} aria-hidden="true" /> {p.back}
        </TLink>

        <div className="relative mt-10 grid grid-cols-1 lg:grid-cols-12">
          <div className="relative z-10 lg:col-span-12">
            <p className="t-label text-stone">{L(coach.role)}</p>
            <h1 id="coach-title" className="t-display mt-5 text-[clamp(4rem,12.5vw,13rem)] leading-[0.86]">
              <span className="block">{first}</span>
              <span className="block lg:pl-[16%]">{rest.join(' ')}</span>
            </h1>
          </div>

          <figure className="relative mt-10 lg:absolute lg:right-0 lg:top-[-1rem] lg:mt-0 lg:w-[34%]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-graphite">
              <Img
                image={coach.portrait}
                alt={coach.name}
                eager
                width={1100}
                sizes="(min-width: 1024px) 34vw, 92vw"
                className="absolute inset-0 h-full w-full object-cover object-[50%_18%]"
              />
            </div>
          </figure>
        </div>

        <p className="t-lead mt-12 max-w-[40ch] text-ivory/80 lg:mt-24 lg:max-w-[34ch]">{p.story}</p>

        <dl className="mt-14 grid grid-cols-2 border-t border-line md:grid-cols-4 lg:mt-20">
          <Fact label={p.city} value={coach.city} />
          <Fact label={p.languages} value={L(coach.languages)} />
          {isFounder && <Fact label={p.followers} value={contact.followers} big />}
          <div className="border-l border-line py-6 pl-5 max-md:col-span-2 max-md:border-l-0 max-md:pl-0 md:pl-6">
            <dt className="t-label text-stone">{p.specialities}</dt>
            <dd className="mt-3 flex flex-wrap gap-1.5">
              {coach.specialities.map((s) => (
                <span key={s} className="rounded-[2px] border border-line px-2.5 py-1 text-[0.85rem]">
                  {s}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </section>

      {/* 2. Bio and credentials */}
      <section className="shell grid gap-14 py-16 md:py-24 lg:grid-cols-12 lg:gap-10" aria-labelledby="credentials-title">
        <Reveal as="p" className="t-h2 text-[clamp(1.9rem,3.2vw,3rem)] leading-[1.15] lg:col-span-6">
          {L(coach.bio)}
        </Reveal>
        <div className="lg:col-span-5 lg:col-start-8">
          <h2 id="credentials-title" className="t-label text-stone">
            {p.credentialsTitle}
          </h2>
          {isFounder && (
            <ol className="mt-6 border-b border-line">
              {p.credentials.map((line, i) => (
                <Reveal as="li" key={line} delay={i * 0.06} className="grid grid-cols-[3rem_1fr] gap-x-3 border-t border-line py-6">
                  <span className="t-label tabular text-gold">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t-h3 text-[1.45rem] leading-snug">{line}</span>
                </Reveal>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* 3. Photos, off the grid */}
      {coach.images.length >= 3 && (
        <section className="shell py-16 md:py-24" aria-label={p.gallery}>
          <div className="grid grid-cols-12 gap-3 md:gap-5">
            <Reveal className="col-span-7 md:col-span-5">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-graphite">
                <Img parallax={5} image={coach.images[0]} alt="" width={900} sizes="(min-width: 768px) 40vw, 58vw" className="absolute inset-0 h-full w-full object-cover object-[50%_20%]" />
              </div>
            </Reveal>
            <Reveal delay={0.08} className="col-span-5 mt-24 md:col-span-4 md:mt-40">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-graphite">
                <Img parallax={9} image={coach.images[2]} alt="" width={700} sizes="(min-width: 768px) 32vw, 40vw" className="absolute inset-0 h-full w-full object-cover object-[50%_35%]" />
              </div>
              <p className="t-label mt-3 text-stone">{p.gallery}</p>
            </Reveal>
            <Reveal delay={0.14} className="col-span-8 col-start-3 -mt-10 md:col-span-3 md:col-start-auto md:mt-10">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-graphite">
                <Img parallax={7} image={coach.images[3] ?? coach.images[1]} alt="" width={600} sizes="(min-width: 768px) 24vw, 64vw" className="absolute inset-0 h-full w-full object-cover object-[50%_15%]" />
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 4. What they coach */}
      {programs.length > 0 && (
        <section className="bg-sand py-16 md:py-24" aria-labelledby="programs-title">
          <div className="shell">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <Title id="programs-title" className="t-display text-[clamp(2.8rem,5.5vw,5.5rem)]">
                  {p.coachesTitle}
                </Title>
              </div>
              <p className="max-w-[36ch] text-ink/65 lg:col-span-4 lg:col-start-9">{p.coachesText}</p>
            </div>
            <ul className="mt-14 grid gap-5 md:grid-cols-2 md:gap-6">
              {programs.map((prog, i) => (
                <Reveal as="li" key={prog.slug} delay={i * 0.08}>
                  <TLink to={`/training/${prog.slug}`} className="group block">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-sand-2">
                      <Img
                        image={prog.image}
                        alt=""
                        width={1200}
                        sizes="(min-width: 768px) 48vw, 92vw"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                        style={{ objectPosition: prog.focus }}
                      />
                      <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-[2px] bg-gold opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                        <ArrowUpRight size={18} aria-hidden="true" />
                      </span>
                    </div>
                    <div className="mt-5 flex items-baseline justify-between gap-4">
                      <h3 className="t-h3 text-[clamp(1.8rem,2.6vw,2.4rem)]">{prog.name}</h3>
                      <span className="t-label tabular text-ink/55">
                        {prog.minutes} {t.common.min}
                      </span>
                    </div>
                    <p className="mt-2 max-w-[44ch] text-ink/65">{L(prog.summary)}</p>
                  </TLink>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 5. Close */}
      <section className="shell py-16 md:py-24" aria-labelledby="coach-close">
        <div className="grid gap-10 border-t border-line pt-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <Title id="coach-close" className="t-display text-[clamp(2.8rem,5.5vw,5.5rem)]">
              {isFounder ? p.closing : coach.name}
            </Title>
            {isFounder && <p className="t-lead mt-5 max-w-[40ch] text-ivory/75">{p.closingText}</p>}
          </div>
          <div className="flex flex-col items-start gap-5 lg:col-span-5 lg:col-start-8 lg:items-end">
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <TrialButton label={p.trial} />
              <Button to="/contact" variant="ghost" size="lg">
                {p.book}
              </Button>
            </div>
            {coach.instagram && (
              <a
                href={coach.instagram}
                target="_blank"
                rel="noreferrer"
                className="t-label inline-flex items-center gap-2.5 border-b border-line pb-2 transition-colors hover:border-ivory"
              >
                <InstagramLogo size={16} aria-hidden="true" /> {p.instagram}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

function Fact({ label, value, big = false }) {
  return (
    <div className="border-l border-line py-6 pl-5 first:border-l-0 first:pl-0 md:pl-6 max-md:[&:nth-child(3)]:border-l-0 max-md:[&:nth-child(3)]:pl-0">
      <dt className="t-label text-stone">{label}</dt>
      <dd className={big ? 't-display tabular mt-3 text-[2.75rem] leading-none' : 'mt-3 text-[1.05rem]'}>{value}</dd>
    </div>
  )
}
